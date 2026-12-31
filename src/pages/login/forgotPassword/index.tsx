import { useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { ErrorOutline } from '@mui/icons-material';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';

import { CodeInput } from '../../../components/codeInput';
import { formatCPF, removeMask } from '../../../utils';
import {
  FORGOT_PASSWORD_SCHEMA,
  NEW_PASSWORD_SCHEMA,
  RESET_CODE_SCHEMA,
} from '../../../features/login/constants';
import {
  ForgotPasswordFormType,
  NewPasswordFormType,
  ResetCodeFormType,
} from '../../../features/login/types';
import { usePostForgotPassword } from '../../../features/login/api/postForgotPassword';
import { usePostVerifyResetCode } from '../../../features/login/api/postVerifyResetCode';
import { usePostResetPassword } from '../../../features/login/api/postResetPassword';
import { MolduraDaEntrada } from '../../../features/login/components/molduraDaEntrada';
import { Convite } from '../../../features/login/components/convite';
import {
  BotaoDaEntrada,
  CampoDaEntrada,
  OlhoDaSenha,
  RegrasDaSenha,
  TituloDoPasso,
  TrilhaDePassos,
} from '../../../features/login/components/pecas';
import { sobe } from '../../../features/login/components/estilos';
import { senhaValida } from '../../../features/login/utils';
import { useAbertura } from '../../../features/login/useAbertura';
import type { Figura } from '../../../components/coroa/figuras';
import type { Frase } from '../../../features/login/components/cenaDaCoroa/frases';

/** Espelha o cooldown do backend: novo código só depois de 60s. */
const RESEND_COOLDOWN_SECONDS = 60;
const DIGITOS_DO_CODIGO = 8;

enum Etapa {
  CPF,
  CODIGO,
  SENHA,
  PRONTA,
}

const NOMES_DAS_ETAPAS = ['CPF', 'Código', 'Nova senha'];

const SENHA_SO_SUA: Frase = {
  antes: 'Uma senha nova, só',
  forte: 'sua.',
  cor: 'dourado',
};

/** Só o fim do CPF: dá para conferir sem deixar o número na tela */
const cpfOculto = (cpf: string) => `•••.•••.${formatCPF(cpf)?.slice(8) ?? ''}`;

const mensagemDoServidor = (error: any): string | undefined =>
  error?.response?.data?.message;

function ForgotPassword() {
  const navigate = useNavigate();
  const { abrindo, encerrar } = useAbertura();

  const [etapa, setEtapa] = useState<Etapa>(Etapa.CPF);
  /** CPF sem máscara, guardado para as etapas seguintes. */
  const [documento, setDocumento] = useState('');
  /** Credencial de uso único devolvida quando o código confere. */
  const [ticket, setTicket] = useState('');
  const [segundosParaReenviar, setSegundosParaReenviar] = useState(0);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  /** Por que a pessoa voltou para a primeira etapa */
  const [aviso, setAviso] = useState('');
  const [recusas, setRecusas] = useState(0);
  const recusa = () => setRecusas((quantas) => quantas + 1);

  const formCpf = useForm<ForgotPasswordFormType>({
    resolver: zodResolver(FORGOT_PASSWORD_SCHEMA),
    defaultValues: { cpf: '' },
  });
  const formCodigo = useForm<ResetCodeFormType>({
    resolver: zodResolver(RESET_CODE_SCHEMA),
    defaultValues: { code: '' },
  });
  const formSenha = useForm<NewPasswordFormType>({
    resolver: zodResolver(NEW_PASSWORD_SCHEMA),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const [senha, repetida] = formSenha.watch(['password', 'confirmPassword']);
  const codigo = formCodigo.watch('code');

  useEffect(() => {
    if (segundosParaReenviar <= 0) return;

    const id = setTimeout(
      () => setSegundosParaReenviar(segundosParaReenviar - 1),
      1000
    );

    return () => clearTimeout(id);
  }, [segundosParaReenviar]);

  const { mutate: solicitarCodigo, isLoading: enviando } =
    usePostForgotPassword({
      onSuccess: () => {
        setAviso('');
        // o código anterior deixa de valer quando sai um novo
        formCodigo.reset();
        setEtapa(Etapa.CODIGO);
        setSegundosParaReenviar(RESEND_COOLDOWN_SECONDS);
      },
    });

  const { mutate: validarCodigo, isLoading: validando } =
    usePostVerifyResetCode({
      onSuccess: (response) => {
        setTicket(response.ticket);
        setEtapa(Etapa.SENHA);
      },
      onError: (error: any) => {
        if (error?.response?.status !== 400) return;
        recusa();
        formCodigo.setError('code', {
          type: 'servidor',
          message: mensagemDoServidor(error),
        });
      },
    });

  const { mutate: redefinirSenha, isLoading: salvando } = usePostResetPassword({
    onSuccess: () => setEtapa(Etapa.PRONTA),
    onError: (error: any) => {
      // 401 aqui é ticket vencido ou já usado: não adianta tentar de novo com a
      // mesma credencial, o caminho é pedir um código novo.
      if (error?.response?.status === 401) {
        setTicket('');
        formCodigo.reset();
        formSenha.reset();
        setAviso(
          mensagemDoServidor(error) ??
            'Sessão de redefinição expirada. Comece o processo de novo.'
        );
        setEtapa(Etapa.CPF);
      }
    },
  });

  function onSubmitCpf(data: ForgotPasswordFormType) {
    const cpfLimpo = removeMask(data.cpf);

    encerrar();
    setDocumento(cpfLimpo);
    solicitarCodigo({ document: cpfLimpo });
  }

  function onSubmitCodigo(data: ResetCodeFormType) {
    validarCodigo({ document: documento, code: data.code });
  }

  function onSubmitSenha(data: NewPasswordFormType) {
    redefinirSenha({ ticket, password: data.password });
  }

  function voltar() {
    if (etapa === Etapa.CPF) {
      navigate('/login');
      return;
    }

    // Da tela de senha para trás o ticket não serve mais: o usuário refaz a
    // validação do código.
    setTicket('');
    formSenha.reset();
    formCodigo.reset();
    setEtapa(etapa === Etapa.SENHA ? Etapa.CODIGO : Etapa.CPF);
  }

  const carregando = enviando || validando || salvando;

  const figuraDaEtapa: Record<Etapa, Figura> = {
    [Etapa.CPF]: abrindo ? 'purim' : 'chave',
    [Etapa.CODIGO]:
      codigo.length === DIGITOS_DO_CODIGO ? 'cartaAberta' : 'carta',
    [Etapa.SENHA]: senhaValida(senha, repetida) ? 'fechado' : 'aberto',
    [Etapa.PRONTA]: 'purim',
  };
  const figura = carregando ? 'giro' : figuraDaEtapa[etapa];

  const lembrou = (
    <Convite
      pergunta="Lembrou a senha?"
      acao="Entrar"
      para="/login"
      sx={{ justifyContent: 'center', mt: 1.5, ...sobe(3) }}
    />
  );
  const campoDeSenha = {
    type: mostrarSenha ? 'text' : 'password',
    autoComplete: 'new-password',
  };

  return (
    <MolduraDaEntrada
      passo={etapa}
      cena={{
        figura,
        frase: figura === 'aberto' ? SENHA_SO_SUA : undefined,
        recusas,
      }}
    >
      {etapa !== Etapa.PRONTA && (
        <TrilhaDePassos
          passo={etapa}
          total={3}
          situacao={`Etapa ${etapa + 1} de 3`}
          nomes={NOMES_DAS_ETAPAS}
          aoVoltar={voltar}
          ocupada={carregando}
        />
      )}

      {etapa === Etapa.CPF && (
        <>
          <TituloDoPasso titulo="Esqueceu sua senha?">
            Informe o CPF do seu cadastro. Enviaremos um código de 8 dígitos
            para o e-mail cadastrado.
          </TituloDoPasso>

          <Box
            component="form"
            noValidate
            onSubmit={formCpf.handleSubmit(onSubmitCpf, recusa)}
            sx={sobe(2)}
          >
            {aviso && (
              <Alert
                severity="warning"
                icon={<ErrorOutline />}
                sx={{ mb: 2.5, lineHeight: 1.45 }}
              >
                {aviso}
              </Alert>
            )}
            <Controller
              name="cpf"
              control={formCpf.control}
              render={({ field: { onChange, value, ref } }) => (
                <CampoDaEntrada
                  autoFocus
                  label="CPF"
                  placeholder="000.000.000-00"
                  autoComplete="username"
                  inputProps={{ inputMode: 'numeric' }}
                  inputRef={ref}
                  value={value}
                  error={!!formCpf.formState.errors.cpf}
                  errorMessage={formCpf.formState.errors.cpf?.message}
                  onChange={(event) => {
                    encerrar();
                    onChange(formatCPF(event.target.value));
                  }}
                />
              )}
            />

            <BotaoDaEntrada ocupado={enviando && 'Enviando'}>
              Enviar código
            </BotaoDaEntrada>
          </Box>
          {lembrou}
        </>
      )}

      {etapa === Etapa.CODIGO && (
        <>
          <TituloDoPasso titulo="Digite o código">
            Se o CPF{' '}
            <Box
              component="strong"
              sx={{
                fontWeight: 600,
                color: 'text.primary',
                whiteSpace: 'nowrap',
              }}
            >
              {cpfOculto(documento)}
            </Box>{' '}
            estiver cadastrado, o código chegou no e-mail do cadastro. Confira
            também o spam. Ele vale por 1 hora.
          </TituloDoPasso>

          <Box
            component="form"
            noValidate
            onSubmit={formCodigo.handleSubmit(onSubmitCodigo, recusa)}
            sx={sobe(2)}
          >
            <Typography sx={{ mb: 1, fontSize: 14, fontWeight: 500 }}>
              Código de 8 dígitos
            </Typography>
            <Controller
              name="code"
              control={formCodigo.control}
              render={({ field: { onChange, value } }) => (
                <CodeInput
                  autoFocus
                  value={value}
                  onChange={(novo) => {
                    formCodigo.clearErrors('code');
                    onChange(novo);
                  }}
                  length={DIGITOS_DO_CODIGO}
                  disabled={carregando}
                  error={!!formCodigo.formState.errors.code}
                  errorMessage={formCodigo.formState.errors.code?.message}
                />
              )}
            />

            <BotaoDaEntrada
              ocupado={validando && 'Validando'}
              disabled={enviando}
            >
              Validar código
            </BotaoDaEntrada>
          </Box>

          <Stack
            direction="row"
            sx={{
              justifyContent: 'center',
              alignItems: 'center',
              gap: 0.5,
              mt: 1.5,
              minHeight: { xs: 44, lg: 32 },
              fontSize: 14,
              color: 'text.secondary',
              ...sobe(3),
            }}
          >
            Não recebeu?
            {segundosParaReenviar > 0 ? (
              <Box
                component="span"
                sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              >
                Reenviar em {segundosParaReenviar}s
              </Box>
            ) : (
              <Button
                variant="text"
                disabled={carregando}
                onClick={() => solicitarCodigo({ document: documento })}
                sx={{
                  px: 0.5,
                  minWidth: 'auto',
                  minHeight: { xs: 44, lg: 32 },
                  fontSize: 14,
                }}
              >
                Reenviar código
              </Button>
            )}
          </Stack>
        </>
      )}

      {etapa === Etapa.SENHA && (
        <>
          <TituloDoPasso titulo="Crie a nova senha">
            Use pelo menos 8 caracteres. Guarde-a em um lugar seguro.
          </TituloDoPasso>

          <Box
            component="form"
            noValidate
            onSubmit={formSenha.handleSubmit(onSubmitSenha, recusa)}
            sx={sobe(2)}
          >
            {/* o gerenciador de senhas precisa saber de quem é a senha nova */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={documento}
              readOnly
              hidden
            />
            <Controller
              name="password"
              control={formSenha.control}
              render={({ field: { onChange, value, ref } }) => (
                <CampoDaEntrada
                  {...campoDeSenha}
                  autoFocus
                  label="Nova senha"
                  inputRef={ref}
                  value={value}
                  error={!!formSenha.formState.errors.password}
                  errorMessage={formSenha.formState.errors.password?.message}
                  onChange={onChange}
                  InputProps={{
                    endAdornment: (
                      <OlhoDaSenha
                        aberta={mostrarSenha}
                        aoAlternar={() => setMostrarSenha((atual) => !atual)}
                      />
                    ),
                  }}
                />
              )}
            />
            <Controller
              name="confirmPassword"
              control={formSenha.control}
              render={({ field: { onChange, value, ref } }) => (
                <CampoDaEntrada
                  {...campoDeSenha}
                  label="Digite a senha novamente"
                  inputRef={ref}
                  value={value}
                  error={!!formSenha.formState.errors.confirmPassword}
                  errorMessage={
                    formSenha.formState.errors.confirmPassword?.message
                  }
                  onChange={onChange}
                  sx={{ mt: 2.5 }}
                />
              )}
            />
            <Box sx={{ mt: 2 }}>
              <RegrasDaSenha senha={senha} repetida={repetida} />
            </Box>

            <BotaoDaEntrada ocupado={salvando && 'Salvando'}>
              Redefinir senha
            </BotaoDaEntrada>
          </Box>
          {lembrou}
        </>
      )}

      {etapa === Etapa.PRONTA && (
        <Box role="status">
          <TituloDoPasso titulo="Senha redefinida">
            Tudo certo. Entre com sua nova senha.
          </TituloDoPasso>
          <BotaoDaEntrada
            type="button"
            autoFocus
            onClick={() => navigate('/login')}
            sx={{ mt: 0 }}
          >
            Ir para o login
          </BotaoDaEntrada>
        </Box>
      )}
    </MolduraDaEntrada>
  );
}

export { ForgotPassword };
