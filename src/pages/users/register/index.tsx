import { FormEvent, useEffect, useState } from 'react';
import { Alert, Box, useMediaQuery } from '@mui/material';
import { ErrorOutline } from '@mui/icons-material';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  iniciarSessao,
  isAdminPath,
  paginaDoEventoDeOrigem,
  takeRememberedRoute,
} from '../../../auth/session';
import { usePermission } from '../../../hooks/usePermission';
import { usePostCreateUser } from '../../../features/admin/users/api/postUser';
import { useGetIgrejasPublicas } from '../../../features/cadastro/api/getIgrejasPublicas';
import {
  CADASTRO_SCHEMA,
  CadastroFormType,
  Passo,
  PASSOS,
} from '../../../features/cadastro/constants';
import {
  cadastroParaEnvio,
  valoresIniciais,
} from '../../../features/cadastro/utils';
import { PassoVoce } from '../../../features/cadastro/components/passoVoce';
import { PassoContato } from '../../../features/cadastro/components/passoContato';
import { PassoEndereco } from '../../../features/cadastro/components/passoEndereco';
import { PassoIgreja } from '../../../features/cadastro/components/passoIgreja';
import { PassoCuidado } from '../../../features/cadastro/components/passoCuidado';
import { PassoAcesso } from '../../../features/cadastro/components/passoAcesso';
import { MolduraDaEntrada } from '../../../features/login/components/molduraDaEntrada';
import { Convite } from '../../../features/login/components/convite';
import {
  BotaoDaEntrada,
  TituloDoPasso,
  TrilhaDePassos,
} from '../../../features/login/components/pecas';
import { sobe } from '../../../features/login/components/estilos';
import { senhaValida } from '../../../features/login/utils';
import { useAbertura } from '../../../features/login/useAbertura';
import type { Figura } from '../../../components/coroa/figuras';
import type { Frase } from '../../../features/login/components/cenaDaCoroa/frases';

const TITULOS: Record<Passo, [titulo: string, texto: string]> = {
  [Passo.VOCE]: [
    'Faça seu cadastro',
    'Preencha seus dados uma única vez. Depois, a inscrição nos eventos leva poucos cliques.',
  ],
  [Passo.CONTATO]: [
    'Como falamos com você?',
    'É por aqui que chegam os avisos dos eventos e a recuperação da senha.',
  ],
  [Passo.ENDERECO]: [
    'Onde você mora?',
    'Comece pelo CEP. A gente preenche o resto.',
  ],
  [Passo.IGREJA]: [
    'De qual igreja você é?',
    'A igreja confirma o seu vínculo depois.',
  ],
  [Passo.CUIDADO]: [
    'Podemos cuidar de você?',
    'Esta parte é opcional. Se preferir, é só continuar.',
  ],
  [Passo.ACESSO]: [
    'Crie a sua senha',
    'Você vai entrar com o seu CPF e esta senha. Uma frase curta é fácil de lembrar e difícil de adivinhar.',
  ],
};

/** No cadastro, estas figuras dizem outra coisa */
const FRASES_DAQUI: Partial<Record<Figura, Frase>> = {
  igreja: { antes: 'Sua igreja, sua', forte: 'família.', cor: 'lilas' },
  aberto: { antes: 'Uma senha só', forte: 'sua.', cor: 'dourado' },
};

/** Os campos do passo, um embaixo do outro ou lado a lado em `.linha` */
const campos = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2.5,
  '& .linha': {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 1.5,
  },
  '& .linha.cep': { gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)' },
  '& .linha.cidade': {
    gridTemplateColumns: 'minmax(0, 2.2fr) minmax(0, 1fr)',
  },
};

/**
 * O cadastro público, em seis passos curtos. É um formulário só: voltar não
 * perde nada, e o servidor recebe tudo de uma vez, no fim.
 */
function RegisterUser() {
  const navigate = useNavigate();
  const semCadastro = !!useLocation().state?.semCadastro;
  const permission = usePermission();
  // o teclado do celular subiria sozinho e esconderia o passo
  const focaSozinho = useMediaQuery('(min-width: 900px)');
  const { abrindo, encerrar } = useAbertura();

  const [passo, setPasso] = useState<Passo>(Passo.VOCE);
  const [recusas, setRecusas] = useState(0);
  const [cpfJaExiste, setCpfJaExiste] = useState(false);
  /** Terminou: o primeiro nome, para a boa-vinda */
  const [boasVindas, setBoasVindas] = useState<string | null>(null);
  const { data: igrejas = [] } = useGetIgrejasPublicas();

  const methods = useForm<CadastroFormType>({
    resolver: zodResolver(CADASTRO_SCHEMA),
    defaultValues: valoresIniciais(),
  });
  const { watch, trigger, setFocus, setError, clearErrors } = methods;

  // cada passo é conferido no "Continuar"; ao corrigir o campo, o aviso sai
  useEffect(() => {
    const inscricao = watch((_, { name }) => {
      if (!name) return;
      clearErrors(name);
      encerrar();
      if (name === 'cpf') setCpfJaExiste(false);
    });
    return () => inscricao.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch, clearErrors]);

  /**
   * Veio da página pública de um evento: a seta volta para ela, e o "Entrar"
   * volta para ela com o modal de login aberto — e não para a tela de login,
   * que tirava a pessoa do evento.
   */
  const eventoDeOrigem = paginaDoEventoDeOrigem();
  const entrar = eventoDeOrigem
    ? { para: eventoDeOrigem, estado: { entrar: true } }
    : { para: '/login' };

  const vaiPara = (novo: Passo) => {
    setPasso(novo);
    const [primeiro] = PASSOS[novo].campos;
    // depois de o passo aparecer: antes disso o campo ainda não existe
    if (focaSozinho && novo !== Passo.CUIDADO) {
      setTimeout(() => setFocus(primeiro), 80);
    }
  };
  const recusa = () => setRecusas((quantas) => quantas + 1);

  const { mutate: criarCadastro, isLoading } = usePostCreateUser({
    onSuccess: (response: any) => {
      setBoasVindas(response.user.fullName?.trim().split(' ')[0] ?? '');
      iniciarSessao(response.access_token, response.user);
    },
    onError: (error: any) => {
      recusa();
      if (error?.response?.status !== 409) return;

      const mensagem: string = error.response.data?.message ?? '';
      if (/e-mail/i.test(mensagem)) {
        vaiPara(Passo.CONTATO);
        // o passo novo monta os campos antes de receber o aviso
        setTimeout(() => setError('email', { message: mensagem }), 100);
        return;
      }
      setCpfJaExiste(true);
    },
  });

  const enviar = methods.handleSubmit(
    (cadastro) => criarCadastro(cadastroParaEnvio(cadastro, igrejas)),
    (erros) => {
      recusa();
      const comErro = PASSOS.findIndex(({ campos: doPasso }) =>
        doPasso.some((campo) => campo in erros)
      );
      if (comErro >= 0 && comErro !== passo) setPasso(comErro);
    }
  );

  const continuar = async (event: FormEvent) => {
    event.preventDefault();
    if (isLoading) return;
    encerrar();
    if (passo === Passo.ACESSO) {
      enviar();
      return;
    }
    const certo = await trigger(PASSOS[passo].campos, { shouldFocus: true });
    if (certo) vaiPara(passo + 1);
    else recusa();
  };

  /**
   * No primeiro passo só há para onde voltar se a pessoa já estava autenticada
   * e abriu o cadastro de dentro, ou se veio da página de um evento. Quem chega
   * pelo login sai pelo "Já tem cadastro?".
   */
  const podeVoltar = passo > Passo.VOCE || !!permission || !!eventoDeOrigem;
  const voltar = () => {
    if (passo > Passo.VOCE) vaiPara(passo - 1);
    else if (!eventoDeOrigem) navigate(-1);
    else {
      // desistiu do cadastro: a inscrição não fica guardada para um login de
      // outra hora (o modal guarda de novo se abrir)
      takeRememberedRoute();
      navigate(eventoDeOrigem);
    }
  };

  const terminar = () => {
    // quem chegou pelo link de um evento volta para ele, como no login. Conta
    // nova não é de painel: rota de admin guardada não vale
    const rotaGuardada = takeRememberedRoute();
    navigate(
      rotaGuardada && !isAdminPath(rotaGuardada) ? rotaGuardada : '/home'
    );
  };

  const [nome, nomeDoCracha, rua, cidade, senha, repetida] = watch([
    'fullName',
    'badgeName',
    'street',
    'city',
    'password',
    'confirmPassword',
  ]);
  const figuraDoPasso: Record<Passo, Figura> = {
    [Passo.VOCE]: abrindo ? 'purim' : 'cracha',
    [Passo.CONTATO]: 'celular',
    [Passo.ENDERECO]: rua && cidade ? 'casa' : 'pino',
    [Passo.IGREJA]: 'igreja',
    [Passo.CUIDADO]: 'saude',
    [Passo.ACESSO]: senhaValida(senha, repetida) ? 'fechado' : 'aberto',
  };
  const pronto = boasVindas !== null;
  let figura = figuraDoPasso[passo];
  if (pronto) figura = 'purim';
  else if (isLoading) figura = 'giro';

  const [titulo, texto] = TITULOS[passo];
  const trouxemos = watch('cpf') ? 'o seu CPF' : 'o seu nome e o seu e-mail';

  return (
    <MolduraDaEntrada
      larga
      passo={pronto ? PASSOS.length : passo}
      cena={{
        figura,
        frase: FRASES_DAQUI[figura],
        nomeNoCracha: nomeDoCracha?.trim() || nome.trim().split(' ')[0],
        recusas,
      }}
    >
      {pronto ? (
        <Box role="status">
          <TituloDoPasso
            titulo={
              boasVindas
                ? `Que bom ter você, ${boasVindas}!`
                : 'Que bom ter você!'
            }
          >
            Seu cadastro está pronto. Agora você já pode se inscrever nos
            eventos.
          </TituloDoPasso>
          <BotaoDaEntrada
            type="button"
            autoFocus
            onClick={terminar}
            sx={{ mt: 0 }}
          >
            Continuar
          </BotaoDaEntrada>
        </Box>
      ) : (
        <FormProvider {...methods}>
          <TrilhaDePassos
            passo={passo}
            total={PASSOS.length}
            situacao={`${passo + 1} de ${PASSOS.length}: ${PASSOS[passo].nome}`}
            aoVoltar={podeVoltar ? voltar : undefined}
            ocupada={isLoading}
            inicio="Criar cadastro"
          />
          {/* a chave refaz o passo inteiro: cada um entra subindo */}
          <Box component="form" noValidate onSubmit={continuar} key={passo}>
            <TituloDoPasso titulo={titulo}>{texto}</TituloDoPasso>

            <Box sx={{ ...campos, ...sobe(2) }}>
              {passo === Passo.VOCE && semCadastro && (
                <Alert
                  severity="warning"
                  icon={<ErrorOutline />}
                  sx={{ lineHeight: 1.45 }}
                >
                  <strong>Você ainda não tem cadastro.</strong> Já trouxemos{' '}
                  {trouxemos}. É só completar o resto.
                </Alert>
              )}
              {passo === Passo.VOCE && <PassoVoce />}
              {passo === Passo.CONTATO && <PassoContato />}
              {passo === Passo.ENDERECO && <PassoEndereco />}
              {passo === Passo.IGREJA && <PassoIgreja />}
              {passo === Passo.CUIDADO && <PassoCuidado />}
              {passo === Passo.ACESSO && (
                <PassoAcesso cpfJaExiste={cpfJaExiste} entrar={entrar} />
              )}
            </Box>

            <BotaoDaEntrada ocupado={isLoading && 'Criando'} sx={sobe(3)}>
              {passo === Passo.ACESSO ? 'Criar cadastro' : 'Continuar'}
            </BotaoDaEntrada>
          </Box>

          {passo === Passo.VOCE && !permission && (
            <Convite
              pergunta="Já tem cadastro?"
              acao="Entrar"
              {...entrar}
              sx={{ justifyContent: 'center', mt: 1.5, ...sobe(4) }}
            />
          )}
        </FormProvider>
      )}
    </MolduraDaEntrada>
  );
}

export { RegisterUser };
