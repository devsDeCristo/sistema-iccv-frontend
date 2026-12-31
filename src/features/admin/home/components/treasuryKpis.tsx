import { Box, Paper, Typography, useTheme } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  PersonSearchOutlined,
  ReceiptLongOutlined,
  ScheduleOutlined,
} from '@mui/icons-material';
import { formatCurrency } from '../../../../utils';
import { coresDosDados } from '../coresDosDados';
import { DashboardEvent, DashboardTreasury } from '../types';
import { percentual } from '../utils';

interface TreasuryKpisProps {
  events: DashboardEvent[];
  treasury: DashboardTreasury;
}

/**
 * A régua da tesouraria: só dinheiro. O que entrou, o que falta entrar, o que
 * espera conferência e quantas pessoas devem.
 */
export function TreasuryKpis({ events, treasury }: TreasuryKpisProps) {
  const { palette } = useTheme();
  const cores = coresDosDados(palette.mode);

  /**
   * Soma todos os eventos ativos, encerrados ou não: cobrança em aberto não
   * deixa de existir porque o evento acabou — e é justamente a de evento
   * passado que costuma ficar esquecida.
   */
  const soma = (pegar: (event: DashboardEvent) => number) =>
    events.reduce((total, event) => total + pegar(event), 0);

  const recebido = soma((event) => event.finance.paid.amount);
  const previsto = soma((event) => event.finance.expected);
  const aConferir = soma((event) => event.finance.inAnalysis.count);
  const { people, charges, amount } = treasury.debtors;

  const cards = [
    {
      titulo: 'Recebido',
      valor: formatCurrency(recebido),
      legenda: `${percentual(recebido, previsto)}% de ${formatCurrency(previsto)} cobrados`,
      Icone: AccountBalanceWalletOutlined,
      cor: cores.verde,
    },
    {
      titulo: 'A receber',
      valor: formatCurrency(soma((event) => event.finance.waiting.amount)),
      legenda: 'Cobranças em aberto nos eventos',
      Icone: ScheduleOutlined,
      cor: cores.ocre,
    },
    {
      titulo: 'A conferir',
      valor: formatCurrency(soma((event) => event.finance.inAnalysis.amount)),
      legenda:
        aConferir === 0
          ? 'Nenhum comprovante na fila'
          : aConferir === 1
            ? '1 comprovante esperando você'
            : `${aConferir} comprovantes esperando você`,
      Icone: ReceiptLongOutlined,
      cor: cores.roxo,
    },
    {
      // pessoas, e não valor: é o tamanho da lista que alguém vai ter que cobrar
      titulo: 'Devendo',
      valor: people === 1 ? '1 pessoa' : `${people} pessoas`,
      legenda: people
        ? `${charges} ${charges === 1 ? 'cobrança' : 'cobranças'} · ${formatCurrency(amount)}`
        : 'Ninguém em aberto',
      Icone: PersonSearchOutlined,
      cor: cores.vermelho,
    },
  ];

  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 1.25, sm: 1.5 },
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          lg: 'repeat(4, minmax(0, 1fr))',
        },
      }}
    >
      {cards.map(({ titulo, valor, legenda, Icone, cor }) => (
        <Paper
          key={titulo}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: 3,
            border: `1px solid color-mix(in srgb, ${cor} 34%, transparent)`,
            backgroundImage: `linear-gradient(160deg, color-mix(in srgb, ${cor} 14%, transparent), transparent 72%)`,
          }}
        >
          <Typography
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              fontSize: 14,
              fontWeight: 500,
              color: 'text.secondary',
              '&::before': {
                content: '""',
                width: 8,
                height: 8,
                ml: 0.5,
                borderRadius: '50%',
                backgroundColor: cor,
                boxShadow: `0 0 0 4px color-mix(in srgb, ${cor} 24%, transparent)`,
              },
            }}
          >
            {titulo}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              mt: 1,
              mb: 0.5,
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: 16, sm: 24 },
                lineHeight: 1.2,
                fontWeight: 700,
                letterSpacing: '-.02em',
              }}
            >
              {valor}
            </Typography>
            <Box
              aria-hidden
              sx={{
                display: { xs: 'none', xm: 'grid' },
                placeItems: 'center',
                flexShrink: 0,
                width: { xs: 28, sm: 32 },
                height: { xs: 28, sm: 32 },
                borderRadius: '9px',
                backgroundColor: cor,
                color: 'background.paper',
                '& svg': { fontSize: 18 },
              }}
            >
              <Icone />
            </Box>
          </Box>
          <Typography
            sx={{
              fontSize: { xs: 13, sm: 14 },
              lineHeight: 1.35,
              color: 'text.secondary',
            }}
          >
            {legenda}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
}
