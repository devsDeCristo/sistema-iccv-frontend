import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  keyframes,
  Stack,
  Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import { BotaoDoGoogle } from '../../../components/botaoDoGoogle';
import { SimboloCarregando } from '../../../components/loading';
import { ResponsiveModal } from '../../../components/responsiveModal';
import {
  mensagemDoErro,
  useConfirmarVinculoGoogle,
  useVincularGoogle,
} from '../api';
import { CampoDeSenha } from './campoDeSenha';
import { ChaveDeitada } from './chaves';
import { Couro } from './couro';

const DIGITOS = 8;

const cai = keyframes({ from: { translate: '0 -8px', opacity: 0 } });
const nega = keyframes({
  '20%': { translate: '-8px' },
  '40%': { translate: '7px' },
  '60%': { translate: '-5px' },
  '80%': { translate: '3px' },
});

interface BancadaProps {
  codigo: string;
  /** Sem ela o código ainda não foi pedido, e as casas ficam apagadas */
  onDigitar?: (codigo: string) => void;
  onEnter?: () => void;
  recusado: boolean;
}

/** Cada dígito do código corta um dente da chave do Google */
function Bancada({ codigo, onDigitar, onEnter, recusado }: BancadaProps) {
  return (
    <Couro
      sx={{
        p: { xs: 1.5, sm: 2 },
        '@media (prefers-reduced-motion: reduce)': {
          '& *': { animation: 'none !important' },
        },
      }}
    >
      <ChaveDeitada
        de="google"
        cortes={[...codigo].map((digito) => 5 + Number(digito) * 1.7)}
        pronta={codigo.length === DIGITOS}
        sx={{ ...(recusado && { animation: `${nega} .45s` }) }}
      />
      <Box
        sx={{
          position: 'relative',
          width: '55%',
          mt: 0.5,
          ml: '36.9%',
          opacity: onDigitar ? 1 : 0.5,
          transition: 'opacity .3s',
          '&:focus-within .da-vez': { boxShadow: '0 0 0 2px #E9B949' },
        }}
      >
        <Box
          aria-hidden
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${DIGITOS}, 1fr)`,
            gap: '2px',
          }}
        >
          {Array.from({ length: DIGITOS }, (_, i) => {
            const cheia = i < codigo.length;

            return (
              <Box
                key={i}
                className={onDigitar && i === codigo.length ? 'da-vez' : ''}
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  height: 36,
                  borderRadius: '6px',
                  fontSize: { xs: 16, sm: 18 },
                  fontWeight: 700,
                  borderBottom: '2px solid rgba(249, 237, 233, .4)',
                  backgroundColor: 'rgba(255, 255, 255, .12)',
                  '&.da-vez': { borderColor: '#E9B949' },
                  ...(cheia && {
                    color: '#4A1626',
                    borderColor: '#E9B949',
                    backgroundColor: '#F9EDE9',
                    animation: `${cai} .25s cubic-bezier(.3,1.5,.5,1)`,
                  }),
                }}
              >
                {codigo[i]}
              </Box>
            );
          })}
        </Box>
        {onDigitar && (
          // um campo só, invisível por cima das casas: colar e o código que o
          // celular sugere funcionam como em qualquer campo
          <Box
            component="input"
            autoFocus
            aria-label="Código"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={codigo}
            onChange={(evento: React.ChangeEvent<HTMLInputElement>) =>
              onDigitar(
                evento.target.value.replace(/\D/g, '').slice(0, DIGITOS)
              )
            }
            onKeyDown={(evento: React.KeyboardEvent) => {
              if (evento.key === 'Enter') onEnter?.();
            }}
            sx={{
              position: 'absolute',
              inset: '-4px 0',
              width: '100%',
              minHeight: 44,
              p: 0,
              border: 0,
              opacity: 0,
              fontSize: 16,
              cursor: 'text',
            }}
          />
        )}
      </Box>
    </Couro>
  );
}

/**
 * Vincular a conta Google em dois passos: a senha atual e a conta; depois, o
 * código que o servidor manda para o e-mail do cadastro.
 */
function JanelaDoVinculo({ onFechar }: { onFechar: () => void }) {
  const { mutate: vincular, isLoading: pedindoCodigo } = useVincularGoogle();
  const { mutate: confirmar, isLoading: confirmando } =
    useConfirmarVinculoGoogle();
  const [senha, setSenha] = useState('');
  /** O e-mail (mascarado) para onde o código foi; preenchido = passo 2 */
  const [codigoPara, setCodigoPara] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const ocupada = pedindoCodigo || confirmando;

  const aoCredencial = (credential: string) =>
    vincular(
      { credential, currentPassword: senha },
      {
        onSuccess: ({ email }) => {
          setErro('');
          setCodigoPara(email);
        },
        onError: (falha) =>
          setErro(mensagemDoErro(falha, 'Não foi possível vincular.')),
      }
    );

  const confirmarCodigo = () => {
    if (codigo.length !== DIGITOS || confirmando) return;
    confirmar(codigo, {
      onSuccess: (conta) => {
        onFechar();
        toast.success(
          `Conta Google ${conta.email} vinculada. Enviamos um aviso para o seu e-mail.`
        );
      },
      onError: (falha) => {
        setCodigo('');
        setErro(mensagemDoErro(falha, 'Não foi possível confirmar o código.'));
      },
    });
  };

  // não chegou ou venceu: recomeça (o servidor espera 1 minuto entre um código
  // e outro)
  const recomecar = () => {
    setSenha('');
    setCodigo('');
    setCodigoPara('');
    setErro('');
  };

  return (
    <ResponsiveModal
      open
      onClose={onFechar}
      disableClose={ocupada}
      maxWidth="xs"
      title="Vincular conta Google"
      actions={
        <Stack
          direction="row"
          justifyContent="flex-end"
          gap={1}
          sx={{
            width: '100%',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            '& > *': { flex: { xs: 1, sm: 'none' } },
          }}
        >
          {codigoPara && (
            <Button
              onClick={recomecar}
              disabled={ocupada}
              sx={{ flex: { xs: '1 0 100%', sm: 'none' }, mr: { sm: 'auto' } }}
            >
              Pedir outro código
            </Button>
          )}
          <Button onClick={onFechar} disabled={ocupada}>
            Cancelar
          </Button>
          {codigoPara && (
            <Button
              variant="contained"
              onClick={confirmarCodigo}
              disabled={codigo.length !== DIGITOS || confirmando}
            >
              {confirmando ? 'Confirmando…' : 'Confirmar'}
            </Button>
          )}
        </Stack>
      }
    >
      <Stack gap={2}>
        <Bancada
          codigo={codigo}
          recusado={!!codigoPara && !!erro}
          {...(codigoPara && {
            onDigitar: (digitado) => {
              setCodigo(digitado);
              setErro('');
            },
            onEnter: confirmarCodigo,
          })}
        />
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          {codigoPara ? (
            <>
              Enviamos um código de 8 dígitos para{' '}
              <Box component="strong" sx={{ color: 'text.primary' }}>
                {codigoPara}
              </Box>
              , o e-mail do seu cadastro. Digite-o para confirmar o vínculo. Ele
              vale 15 minutos.
            </>
          ) : (
            'A conta Google vai entrar no seu cadastro sem CPF e senha. Para vincular, confirme a sua senha atual e escolha a conta. Depois, enviamos um código para o e-mail do cadastro.'
          )}
        </Typography>
        {!codigoPara && (
          <CampoDeSenha
            autoFocus
            label="Senha atual"
            autoComplete="current-password"
            value={senha}
            onChange={(valor) => {
              setSenha(valor);
              setErro('');
            }}
          />
        )}
        {erro && <Alert severity="error">{erro}</Alert>}
        {/* o botão só aparece com a senha digitada: o token do Google vale uma
            tentativa e não deve sair antes da senha */}
        {pedindoCodigo ? (
          <Stack
            role="status"
            aria-label="Enviando o código"
            alignItems="center"
            justifyContent="center"
            sx={{ minHeight: 44 }}
          >
            <SimboloCarregando tamanho={32} />
          </Stack>
        ) : (
          !codigoPara &&
          senha && (
            <BotaoDoGoogle texto="continue_with" onCredencial={aoCredencial} />
          )
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { JanelaDoVinculo };
