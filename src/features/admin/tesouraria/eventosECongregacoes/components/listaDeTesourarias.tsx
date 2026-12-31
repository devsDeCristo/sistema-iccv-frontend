import { ReactNode, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  Card,
  Divider,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  ArrowForward,
  Inbox,
  LockOutlined,
  LockOpenOutlined,
  TrendingDown,
  TrendingUp,
} from '@mui/icons-material';

import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { formatCurrency } from '../../../../../utils';
import { LinhaDeAbas } from '../../components/linhaDeAbas';
import { Fechamento, Resumo } from '../modelo';

/** Quantos cards couberem: quatro ao lado do menu, um no celular */
const gradeSx = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 248px), 1fr))',
};

export interface CardDeTesouraria {
  id: string;
  nome: string;
  /** O ícone do quadrado do topo */
  icone: ReactNode;
  /** As linhas embaixo do nome, cada uma com um ícone pequeno */
  detalhes: { icone: ReactNode; texto: string }[];
  fechamento: Fechamento | null;
  resumo: Resumo;
}

interface Props {
  /** Sem elas, ainda estão vindo */
  tesourarias?: CardDeTesouraria[];
  /** De onde vêm as tesourarias, ao lado das abas */
  texto?: ReactNode;
  /** O que dizer quando não há nenhuma */
  vazio: { titulo: string; texto: string };
  onAbrir: (id: string) => void;
}

/**
 * As tesourarias criadas (de evento ou de congregação), uma por card, com
 * entradas, saídas e o resultado.
 */
function ListaDeTesourarias({ tesourarias, texto, vazio, onAbrir }: Props) {
  const theme = useTheme();
  // a do dia a dia é a aberta: a fechada é consulta
  const [situacao, setSituacao] = useState<'ABERTAS' | 'FECHADAS' | 'TODAS'>(
    'ABERTAS'
  );

  if (!tesourarias) {
    return (
      <Box sx={gradeSx} aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={300} />
        ))}
      </Box>
    );
  }

  const abertas = tesourarias.filter((t) => !t.fechamento).length;
  const visiveis = tesourarias.filter((t) =>
    situacao === 'TODAS' ? true : !!t.fechamento === (situacao === 'FECHADAS')
  );

  if (!tesourarias.length) {
    return (
      <EstadoVazio modulo="tesouraria" titulo={vazio.titulo}>
        {vazio.texto}
      </EstadoVazio>
    );
  }

  const numero = (icone: ReactNode, rotulo: string, valor: number) => {
    const resultado = rotulo === 'Resultado';
    return (
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{
          minHeight: 32,
          px: 1,
          borderRadius: 2,
          backgroundColor: 'action.hover',
          color: 'text.secondary',
          '& svg': { fontSize: 16 },
        }}
      >
        {icone}
        <Typography component="dt" sx={{ flex: 1, fontSize: 13 }} noWrap>
          {rotulo}
        </Typography>
        <Typography
          component="dd"
          noWrap
          sx={{
            m: 0,
            fontSize: resultado ? 16 : 14,
            fontWeight: resultado ? 700 : 600,
            fontVariantNumeric: 'tabular-nums',
            // o vermelho é só no resultado negativo; o sinal "-" vai junto
            color: resultado && valor < 0 ? 'chips.canceled' : 'text.primary',
          }}
        >
          {formatCurrency(valor)}
        </Typography>
      </Stack>
    );
  };

  return (
    <>
      <LinhaDeAbas
        value={situacao}
        onChange={setSituacao}
        options={[
          {
            value: 'ABERTAS',
            label: `Abertas (${abertas})`,
            icon: <LockOpenOutlined />,
          },
          {
            value: 'FECHADAS',
            label: `Fechadas (${tesourarias.length - abertas})`,
            icon: <LockOutlined />,
          },
          {
            value: 'TODAS',
            label: `Todas (${tesourarias.length})`,
            icon: <Inbox />,
          },
        ]}
        texto={texto}
      />
      {!visiveis.length && (
        <EstadoVazio
          modulo="tesouraria"
          titulo={
            situacao === 'FECHADAS'
              ? 'Nenhuma tesouraria fechada.'
              : 'Nenhuma tesouraria aberta.'
          }
        />
      )}
      <Box sx={gradeSx}>
        {visiveis.map((t) => {
          const { resumo, fechamento } = t;
          // aberta em verde; fechada neutra: é consulta, não trabalho
          const cor = fechamento
            ? theme.palette.chips.default
            : theme.palette.chips.success;
          return (
            <Card
              key={t.id}
              elevation={0}
              sx={{
                borderRadius: '14px',
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid',
                borderColor: alpha(cor, 0.42),
                backgroundImage: `linear-gradient(160deg, ${alpha(cor, 0.12)}, transparent 55%)`,
                transition: 'transform .25s, border-color .25s',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  borderColor: cor,
                },
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                  '&:hover': { transform: 'none' },
                },
              }}
            >
              <Box
                sx={{
                  p: 2,
                  pb: 1.5,
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={1}
                >
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      flexShrink: 0,
                      borderRadius: 2.5,
                      '& svg': { fontSize: 20 },
                      display: 'grid',
                      placeItems: 'center',
                      color: cor,
                      backgroundColor: alpha(cor, 0.14),
                    }}
                  >
                    {t.icone}
                  </Box>
                  <CustomChip
                    label={fechamento ? 'Fechada' : 'Aberta'}
                    customColor={cor}
                    size="small"
                  />
                </Stack>

                <Typography
                  title={t.nome}
                  sx={{
                    mt: 1.5,
                    fontSize: 16,
                    fontWeight: 700,
                    lineHeight: 1.3,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {t.nome}
                </Typography>

                {t.detalhes.map((d) => (
                  <Stack
                    key={d.texto}
                    direction="row"
                    alignItems="center"
                    gap={0.5}
                    sx={{
                      mt: 0.5,
                      color: 'text.secondary',
                      minWidth: 0,
                      '& svg': { fontSize: 16, flexShrink: 0 },
                    }}
                  >
                    {d.icone}
                    <Typography sx={{ fontSize: 13 }} noWrap>
                      {d.texto}
                    </Typography>
                  </Stack>
                ))}

                {/* no pé (`mt: auto`): os cards da mesma linha têm a mesma
                  altura, então os números alinham com nome curto ou longo */}
                <Stack
                  component="dl"
                  gap={0.5}
                  sx={{ m: 0, mt: 'auto', pt: 1.5 }}
                >
                  {numero(<TrendingUp />, 'Entradas', resumo.entradas)}
                  {numero(<TrendingDown />, 'Saídas', resumo.saidas)}
                  {numero(
                    <AccountBalanceWalletOutlined />,
                    'Resultado',
                    resumo.saldo
                  )}
                </Stack>
              </Box>

              <Divider />

              <Box sx={{ px: 1, py: 0.5 }}>
                <Button
                  endIcon={<ArrowForward />}
                  aria-label={`Abrir tesouraria: ${t.nome}`}
                  onClick={() => onAbrir(t.id)}
                  sx={{ px: 1 }}
                >
                  Abrir tesouraria
                </Button>
              </Box>
            </Card>
          );
        })}
      </Box>
    </>
  );
}

export { ListaDeTesourarias };
