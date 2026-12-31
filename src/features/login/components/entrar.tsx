import { Alert, Box, Button, Divider, Link, Typography } from '@mui/material';
import { ErrorOutline } from '@mui/icons-material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { LOGIN_SCHEMA } from '../constants';
import { CampoDoLogin, FormLogin } from './form';
import { PrimeiraVez } from './convite';
import { BotaoDaEntrada } from './pecas';
import { SimboloCarregando } from '../../../components/loading/simbolo';
import { LoginFormType } from '../types';
import { usePostLogin } from '../api/postLogin';
import { usePostGoogleLogin } from '../api/postGoogleLogin';
import {
  iniciarSessao,
  isAdminPath,
  takeRememberedRoute,
} from '../../../auth/session';
import { ADMIN_AREA_ROLES } from '../../../constants/roles';
import { Captcha, CAPTCHA_SITE_KEY } from '../../../components/captcha';
import {
  BotaoDoGoogle,
  GOOGLE_CLIENT_ID,
} from '../../../components/botaoDoGoogle';

/** O que a pessoa está fazendo no formulário */
export type SituacaoDoLogin =
  | 'livre'
  | 'cpf'
  | 'senha'
  | 'senhaVisivel'
  | 'bloqueado'
  | 'entrando'
  | 'entrou';

interface EntrarProps {
  /** O que o botão diz; na página do evento, já fala da inscrição */
  rotulo?: string;
  /** O convite do cadastro já está em cima, na tela larga: embaixo, só na outra */
  cadastroNoTopo?: boolean;
  /** O que a pessoa está fazendo aqui, para a cena da tela de login */
  aoMudar?: (situacao: SituacaoDoLogin) => void;
  /** Tentou enviar com campo errado */
  aoRecusar?: () => void;
}

/**
 * O formulário de entrada: CPF e senha, Google, esqueci a senha e criar
 * cadastro. Serve à tela de login e ao modal da página pública do evento —
 * um só, porque é aqui que mora a proteção contra senha errada (bloqueio,
 * captcha, redefinição obrigatória), e uma cópia esquecida dela seria uma
 * porta lateral.
 *
 * Depois de entrar, leva à rota guardada (`rememberRoute`), ou à área
 * inicial do perfil.
 */
function Entrar({
  rotulo = 'Entrar',
  cadastroNoTopo = false,
  aoMudar,
  aoRecusar,
}: EntrarProps) {
  const navigate = useNavigate();
  const [campo, setCampo] = useState<CampoDoLogin | null>(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [entrou, setEntrou] = useState(false);

  // ao passar de um campo ao outro há um instante sem nenhum: sem a espera, a
  // cena voltaria ao rodízio no meio do caminho
  const saida = useRef<ReturnType<typeof setTimeout>>();
  const aoFocar = (qual: CampoDoLogin | null) => {
    clearTimeout(saida.current);
    if (qual) setCampo(qual);
    else saida.current = setTimeout(() => setCampo(null), 160);
  };
  useEffect(() => () => clearTimeout(saida.current), []);

  const methods = useForm<LoginFormType>({
    resolver: zodResolver(LOGIN_SCHEMA),
  });

  /**
   * Freio de senha errada (regra no servidor, `protecao-de-login.ts`): depois
   * de 3 erros bloqueia 30 s e passa a pedir captcha; com 6, 5 min; com 9, só
   * redefinindo a senha.
   * `versao` remonta o captcha — cada token vale uma tentativa só.
   */
  const [captcha, setCaptcha] = useState({
    pedido: false,
    token: null as string | null,
    versao: 0,
    /** o widget falhou no aparelho: o servidor dispensa e o bloqueio segura */
    falhou: false,
  });
  const [bloqueio, setBloqueio] = useState<{
    ate: Date;
    mensagem: string;
  } | null>(null);

  /** 9ª senha errada: o servidor só deixa entrar depois de redefinir */
  const [redefinir, setRedefinir] = useState<string | null>(null);

  // o botão volta sozinho quando o bloqueio acaba
  useEffect(() => {
    if (!bloqueio) return;
    const timer = setTimeout(
      () => setBloqueio(null),
      bloqueio.ate.getTime() - Date.now()
    );
    return () => clearTimeout(timer);
  }, [bloqueio]);

  function onSubmitForm(data: LoginFormType) {
    if (bloqueio) return;

    if (
      captcha.pedido &&
      CAPTCHA_SITE_KEY &&
      !captcha.token &&
      !captcha.falhou
    ) {
      toast.warning('Conclua a verificação de segurança para continuar.');
      return;
    }

    const { cpf, password } = data;
    const cleanedCpf = cpf.replace(/[.\-\s]/g, '');

    setRedefinir(null);
    mutatePostLogin({
      document: cleanedCpf,
      password,
      captchaToken: captcha.token ?? undefined,
      captchaFalhou: captcha.falhou || undefined,
    });
  }

  /** A sessão que a API devolveu, pelo CPF e senha ou pelo Google */
  const abrirSessao = (response: { access_token: string; user: any }) => {
    iniciarSessao(response.access_token, response.user);
    setEntrou(true);

    // o tesoureiro(a) e o admin de evento entram no painel sem perfil de igreja
    const porEvento =
      !!response.user.eventTreasurers?.length ||
      !!response.user.eventAdmins?.length;
    const canAccessAdminArea =
      ADMIN_AREA_ROLES.includes(response.user.role) || porEvento;
    const areaInicial = canAccessAdminArea ? '/admin/inicio' : '/home';

    /**
     * Sessão vencida no meio do caminho: volta para a tela onde a pessoa
     * estava. A rota guardada só vale se o perfil de agora alcança ela —
     * senão quem entrasse como usuário comum cairia numa rota de painel e
     * levaria outro redirect na cara.
     */
    const rotaGuardada = takeRememberedRoute();
    const podeVoltar =
      rotaGuardada && (canAccessAdminArea || !isAdminPath(rotaGuardada));

    navigate(podeVoltar ? (rotaGuardada as string) : areaInicial);
  };

  // as recusas do Google (sem cadastro vinculado, token inválido) já saem
  // em toast com a mensagem da API
  const { mutate: entrarComGoogle, isLoading: entrandoComGoogle } =
    usePostGoogleLogin({
      onSuccess: abrirSessao,
      // nenhum cadastro com o e-mail da conta Google: vai para o cadastro,
      // como no CPF não cadastrado, já com o e-mail e o nome do Google
      onError: (error: any) => {
        const resposta = error.response?.data;
        if (!resposta?.semCadastro) return;

        sessionStorage.setItem('cadastro:email', resposta.email ?? '');
        sessionStorage.setItem('cadastro:nome', resposta.nome ?? '');
        navigate('/usuario/cadastrar', { state: { semCadastro: true } });
      },
    });

  const { mutate: mutatePostLogin, isLoading } = usePostLogin({
    onSuccess: abrirSessao,
    onError: (error: any) => {
      const resposta = error.response?.data;

      if (resposta?.code === 'REDEFINIR_SENHA') {
        setRedefinir(resposta.message);
        return;
      }

      if (error.response?.status === 429) {
        setBloqueio({
          ate: new Date(resposta?.bloqueadoAte ?? Date.now() + 15 * 60000),
          mensagem: resposta?.message,
        });
      }

      // o token já foi gasto nesta tentativa: se o captcha segue pedido,
      // vem um desafio novo
      if (resposta?.captchaRequired || captcha.pedido) {
        setCaptcha((atual) => ({
          pedido: true,
          token: null,
          versao: atual.versao + 1,
          falhou: false,
        }));
      }

      if (error.response?.status === 404) {
        // só para pré-preencher o cadastro, nesta aba: no localStorage o CPF
        // ficava no aparelho para sempre
        sessionStorage.setItem(
          'cadastro:cpf',
          JSON.parse(error.config.data).document
        );
        navigate('/usuario/cadastrar', { state: { semCadastro: true } });
      }
    },
  });

  const conferindo = isLoading || entrandoComGoogle;
  let situacao: SituacaoDoLogin = 'livre';
  if (entrou) situacao = 'entrou';
  else if (conferindo) situacao = 'entrando';
  else if (bloqueio || redefinir) situacao = 'bloqueado';
  else if (campo === 'cpf') situacao = 'cpf';
  else if (campo) situacao = mostrarSenha ? 'senhaVisivel' : 'senha';

  useEffect(() => aoMudar?.(situacao), [situacao, aoMudar]);

  const styles = {
    ou: {
      my: 2.5,
      fontSize: 13,
      fontWeight: 500,
      color: 'text.secondary',
      '&::before, &::after': { borderTopStyle: 'dashed' },
    },
    aviso: { mt: 2, lineHeight: 1.45 },
    avisoDosTermos: {
      mt: { xs: 1, md: cadastroNoTopo ? 2.5 : 1 },
      fontSize: 13,
      lineHeight: 1.45,
      textAlign: 'center',
      textWrap: 'balance',
      color: 'text.secondary',
    },
  };

  return (
    <>
      <FormProvider {...methods}>
        <form
          onSubmit={methods.handleSubmit(onSubmitForm, () => aoRecusar?.())}
          // quem avisa é o próprio campo, e não o balão do navegador
          noValidate
        >
          <FormLogin
            mostrarSenha={mostrarSenha}
            aoAlternarSenha={() => setMostrarSenha((mostra) => !mostra)}
            aoFocar={aoFocar}
          />

          {captcha.pedido && !bloqueio && (
            <Captcha
              key={captcha.versao}
              onToken={(token) => setCaptcha((atual) => ({ ...atual, token }))}
              onFalha={() =>
                setCaptcha((atual) => ({ ...atual, falhou: true }))
              }
            />
          )}

          {redefinir && (
            <Alert
              severity="error"
              sx={styles.aviso}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => navigate('/esqueci-senha')}
                >
                  Redefinir
                </Button>
              }
            >
              {redefinir}
            </Alert>
          )}

          {bloqueio && (
            <Alert severity="warning" icon={<ErrorOutline />} sx={styles.aviso}>
              {bloqueio.mensagem} Se esqueceu a senha, use &quot;Esqueci minha
              senha&quot;.
            </Alert>
          )}

          <BotaoDaEntrada
            ocupado={isLoading && 'Entrando'}
            // clique duplo seria uma 2ª tentativa em paralelo (409)
            disabled={!!bloqueio || conferindo || entrou}
            apagado={!!bloqueio}
          >
            {rotulo}
          </BotaoDaEntrada>
        </form>
      </FormProvider>

      {GOOGLE_CLIENT_ID && (
        <>
          <Divider sx={styles.ou}>ou</Divider>
          {entrandoComGoogle ? (
            <Box
              role="status"
              aria-label="Entrando com o Google"
              sx={{
                display: 'grid',
                placeItems: 'center',
                height: { xs: 48, lg: 44 },
              }}
            >
              <SimboloCarregando tamanho={36} />
            </Box>
          ) : (
            <BotaoDoGoogle onCredencial={entrarComGoogle} />
          )}
        </>
      )}

      <PrimeiraVez
        sx={{
          justifyContent: 'center',
          mt: 1.5,
          ...(cadastroNoTopo && { display: { xs: 'flex', md: 'none' } }),
        }}
      />

      <Typography sx={styles.avisoDosTermos}>
        Ao entrar ou criar cadastro, você concorda com os{' '}
        <Link component={RouterLink} to="/termos" sx={{ fontWeight: 600 }}>
          Termos de Uso
        </Link>
        .
      </Typography>
    </>
  );
}

export { Entrar };
