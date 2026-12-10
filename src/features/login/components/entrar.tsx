import {
  Alert,
  Button,
  CircularProgress,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { LOGIN_SCHEMA } from '../constants';
import { FormLogin } from './form';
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
function Entrar() {
  const navigate = useNavigate();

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
        navigate('/usuario/cadastrar');
        Swal.fire({
          title: 'Atenção',
          text: 'Você ainda não tem cadastro. Complete os seus dados para se inscrever no(s) evento(s).',
          icon: 'info',
          confirmButtonText: 'Ok',
        });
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
        navigate('/usuario/cadastrar');
        Swal.fire({
          title: 'Atenção',
          text: 'Você não possui cadastro ainda, se cadastre para se inscrever no(s) evento(s)',
          icon: 'info',
          confirmButtonText: 'Ok',
        });
      }
    },
  });

  const styles = {
    entrar: {
      height: 46,
      mt: { xs: 2.5, md: 3 },
      fontSize: '0.9375rem',
      fontWeight: 600,
      letterSpacing: '0.2px',
    },
    ou: {
      my: 2,
      fontSize: '0.8125rem',
      color: 'text.secondary',
    },
    // discreto de propósito: é saída de exceção, não caminho principal
    esqueciSenha: {
      mt: 1,
      fontWeight: 500,
      fontSize: '0.875rem',
      color: 'text.secondary',
      textTransform: 'none',
    },
    rodapeForm: {
      mt: { xs: 1.5, md: 2.5 },
      justifyContent: 'center',
      alignItems: 'center',
    },
    avisoDosTermos: {
      mt: 1.5,
      fontSize: '0.8rem',
      lineHeight: 1.5,
      textAlign: 'center',
      color: 'text.secondary',
    },
  };

  const handleButton = () => {
    navigate('/usuario/cadastrar');
  };

  return (
    <>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmitForm)}>
          <FormLogin />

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
              sx={{ mt: 2 }}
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
            <Alert severity="warning" sx={{ mt: 2 }}>
              {bloqueio.mensagem} Se esqueceu a senha, use &quot;Esqueci minha
              senha&quot; abaixo.
            </Alert>
          )}

          <Button
            variant="contained"
            fullWidth
            sx={styles.entrar}
            type="submit"
            // clique duplo seria uma 2ª tentativa em paralelo (409)
            disabled={!!bloqueio || isLoading}
          >
            {isLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              'Entrar'
            )}
          </Button>
        </form>
      </FormProvider>

      {GOOGLE_CLIENT_ID && (
        <>
          <Divider sx={styles.ou}>ou</Divider>
          {entrandoComGoogle ? (
            <Stack
              alignItems="center"
              justifyContent="center"
              sx={{ minHeight: 46 }}
            >
              <CircularProgress size={24} />
            </Stack>
          ) : (
            <BotaoDoGoogle onCredencial={entrarComGoogle} />
          )}
        </>
      )}

      <Button
        variant="text"
        fullWidth
        sx={styles.esqueciSenha}
        onClick={() => navigate('/esqueci-senha')}
      >
        Esqueci minha senha
      </Button>

      <Stack direction="row" spacing={0.5} sx={styles.rodapeForm}>
        <Typography variant="body2" color="text.secondary">
          Primeira vez aqui?
        </Typography>
        <Button
          variant="text"
          onClick={handleButton}
          sx={{
            fontWeight: 600,
            minWidth: 'auto',
            px: 0.75,
            // o tema capitaliza todo botão; aqui o texto continua a frase
            textTransform: 'none',
          }}
        >
          Criar cadastro
        </Button>
      </Stack>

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
