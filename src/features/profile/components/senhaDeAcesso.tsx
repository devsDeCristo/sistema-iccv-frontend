import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  keyframes,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import {
  LockOutlined,
  MailOutline,
  PersonOutline,
  VpnKeyOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { NEW_PASSWORD_SCHEMA } from '../../login/constants';
import { mensagemDoErro, useChangePassword } from '../api';
import { CampoDeSenha } from './campoDeSenha';
import { CartaoDeSeguranca } from './cartaoDeSeguranca';
import { ChaveDeitada } from './chaves';
import { Couro } from './couro';

const TROCA_DE_SENHA = z
  .object({ currentPassword: z.string().min(1, 'Informe a senha atual') })
  .and(NEW_PASSWORD_SCHEMA);
type TrocaDeSenha = z.infer<typeof TROCA_DE_SENHA>;

const REGRAS = [
  {
    Icone: PersonOutline,
    regra: 'Pedimos a senha atual para confirmar que é você.',
  },
  {
    Icone: MailOutline,
    regra: 'Você recebe um aviso por e-mail sempre que a senha muda.',
  },
  {
    Icone: LockOutlined,
    regra:
      'Depois de 5 tentativas com a senha atual errada, a troca fica bloqueada por 15 minutos.',
  },
];

/** A fundura dos dentes: um desenho fixo, que não conta nada da senha */
const DENTES = [14, 7, 18, 10, 20, 6, 16, 11];

const tranca = keyframes({ from: { scale: '.4', opacity: 0 } });

interface ChaveDaSenhaProps {
  nova: string;
  repetida: string;
  trocada: boolean;
  bloqueada: boolean;
}

/** A chave que vai sendo cortada enquanto a senha nova é digitada */
function ChaveDaSenha({
  nova,
  repetida,
  trocada,
  bloqueada,
}: ChaveDaSenhaProps) {
  const prontos = trocada
    ? DENTES.length
    : Math.min(DENTES.length, nova.length);
  const faltam = DENTES.length - prontos;
  const iguais = !faltam && nova === repetida;

  const estado = bloqueada
    ? 'Troca bloqueada por 15 minutos'
    : trocada
      ? 'Senha trocada'
      : !prontos
        ? 'A chave muda junto com a senha'
        : faltam === 1
          ? 'Falta 1 caractere'
          : faltam
            ? `Faltam ${faltam} caracteres`
            : iguais
              ? 'As duas senhas são iguais'
              : 'Tamanho certo. Agora repita a senha';

  const apagada = { opacity: bloqueada ? 0.35 : 1 };

  return (
    <Couro sx={{ display: 'grid', gap: 0.5, p: '16px 16px 12px' }}>
      <ChaveDeitada
        de="purim"
        cortes={DENTES.slice(0, prontos)}
        pronta={!bloqueada && (trocada || iguais)}
        sx={apagada}
      />
      <Box
        aria-hidden
        sx={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          justifyItems: 'center',
          // embaixo dos dentes
          width: '55%',
          ml: '36.9%',
          ...apagada,
        }}
      >
        {DENTES.map((dente, i) => (
          <Box
            key={dente}
            sx={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              transition: 'background-color .25s, scale .25s',
              backgroundColor: 'rgba(249, 237, 233, .34)',
              ...(i < prontos && { backgroundColor: '#E9B949', scale: '1.5' }),
            }}
          />
        ))}
      </Box>
      <Typography
        role="status"
        sx={{
          position: 'relative',
          fontSize: 13,
          textAlign: 'center',
          color: 'inherit',
        }}
      >
        {estado}
      </Typography>
      {bloqueada && (
        <Box
          sx={{
            position: 'absolute',
            left: 'calc(50% - 28px)',
            top: 'calc(50% - 42px)',
            display: 'grid',
            placeItems: 'center',
            width: 56,
            height: 56,
            borderRadius: '50%',
            color: '#6E2437',
            backgroundColor: '#F9EDE9',
            boxShadow: '0 6px 18px rgba(0, 0, 0, .4)',
            animation: `${tranca} .5s cubic-bezier(.3,1.6,.5,1)`,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            '& svg': { fontSize: 32 },
          }}
        >
          <LockOutlined />
        </Box>
      )}
    </Couro>
  );
}

/** Troca de senha: a atual confere no servidor antes de qualquer mudança */
function SenhaDeAcesso() {
  const { control, handleSubmit, reset, setError, watch } =
    useForm<TrocaDeSenha>({
      resolver: zodResolver(TROCA_DE_SENHA),
      defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
    });
  const {
    mutate: trocar,
    isLoading: trocando,
    isSuccess,
  } = useChangePassword();
  /** O aviso do servidor depois de cinco erros seguidos */
  const [bloqueio, setBloqueio] = useState('');
  const [password, confirmPassword] = watch(['password', 'confirmPassword']);

  const aoEnviar = ({ currentPassword, password }: TrocaDeSenha) =>
    trocar(
      { currentPassword, password },
      {
        onSuccess: () => {
          reset();
          setBloqueio('');
          toast.success('Senha alterada. Enviamos um aviso para o seu e-mail.');
        },
        onError: (erro: any) => {
          const mensagem = mensagemDoErro(
            erro,
            'Não foi possível trocar a senha.'
          );
          const travou = erro?.response?.status === 429;
          setBloqueio(travou ? mensagem : '');
          if (!travou && /senha atual/i.test(mensagem)) {
            setError(
              'currentPassword',
              { message: mensagem },
              { shouldFocus: true }
            );
          }
          toast.error(mensagem);
        },
      }
    );

  const campo = (
    name: keyof TrocaDeSenha,
    label: string,
    autoComplete: 'current-password' | 'new-password'
  ) => (
    <Controller
      name={name}
      control={control}
      render={({ field: { value, onChange, ref }, fieldState: { error } }) => (
        <CampoDeSenha
          label={label}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          inputRef={ref}
          erro={error?.message}
        />
      )}
    />
  );

  return (
    <CartaoDeSeguranca
      icone={<VpnKeyOutlined />}
      titulo="Senha de acesso"
      apoio="Você entra com o seu CPF e esta senha"
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: '280px minmax(0, 1fr)',
              md: 'minmax(0, 1fr)',
            },
            alignItems: 'center',
            gap: { xs: 2, sm: 2.5, md: 2 },
          }}
        >
          <ChaveDaSenha
            nova={password}
            repetida={confirmPassword}
            trocada={isSuccess && !password}
            bloqueada={!!bloqueio}
          />
          <Stack
            component="ul"
            gap={1.5}
            sx={{ m: 0, p: 0, listStyle: 'none' }}
          >
            {REGRAS.map(({ Icone, regra }) => (
              <Stack
                key={regra}
                component="li"
                direction="row"
                gap={1.5}
                sx={{ fontSize: 14, lineHeight: 1.45, color: 'text.secondary' }}
              >
                <Icone sx={{ fontSize: 20, color: 'primary.main' }} />
                {regra}
              </Stack>
            ))}
          </Stack>
        </Box>

        <Stack
          component="form"
          noValidate
          gap={2}
          onSubmit={handleSubmit(aoEnviar)}
        >
          {bloqueio && <Alert severity="error">{bloqueio}</Alert>}
          {campo('currentPassword', 'Senha atual', 'current-password')}
          {campo('password', 'Nova senha', 'new-password')}
          {campo(
            'confirmPassword',
            'Digite a nova senha novamente',
            'new-password'
          )}
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Use pelo menos 8 caracteres. Não lembra a senha atual?{' '}
            <Link component={RouterLink} to="/esqueci-senha" fontWeight={600}>
              Redefina por e-mail
            </Link>
          </Typography>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={trocando}
            sx={{ alignSelf: { sm: 'flex-start' }, minWidth: 160 }}
          >
            {trocando ? 'Trocando…' : 'Trocar senha'}
          </Button>
        </Stack>
      </Box>
    </CartaoDeSeguranca>
  );
}

export { SenhaDeAcesso };
