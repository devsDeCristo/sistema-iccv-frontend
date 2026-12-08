import {
  alpha,
  Box,
  LinearProgress,
  Paper,
  Typography,
  useTheme,
} from '@mui/material';
import { superficieSx } from '../../../../components/listPageStyles';
import { corDoStatusCheckin } from '../constants';
import { CheckinStats as CheckinStatsType } from '../types';

interface CheckinStatsProps {
  stats?: CheckinStatsType;
}

/**
 * Os números do check-in numa faixa: número grande, rótulo pequeno embaixo,
 * divisórias entre eles e a barra fina de progresso no rodapé. Baixa de
 * propósito: quem trabalha nesta tela é a lista, e cards altos empurravam ela
 * para baixo da dobra. As cores das etapas são as dos chips de situação da
 * tabela; o trilho da barra é neutro, e o verde é só o concluído.
 */
function CheckinStats({ stats }: CheckinStatsProps) {
  const theme = useTheme();
  const cores = corDoStatusCheckin(theme);
  const total = stats?.total || 0;
  const done = stats?.done || 0;
  const percentual = total > 0 ? Math.round((done / total) * 100) : 0;

  const itens = [
    { label: 'inscritos', value: total, cor: theme.palette.text.primary },
    {
      label: 'não chegaram',
      value: stats?.pending || 0,
      cor: theme.palette.text.secondary,
    },
    { label: 'na fila', value: stats?.queued || 0, cor: cores.QUEUED },
    {
      label: 'em atendimento',
      value: stats?.inProgress || 0,
      cor: cores.IN_PROGRESS,
    },
    { label: 'concluídos', value: done, cor: cores.DONE },
    { label: 'concluído', value: `${percentual}%`, cor: cores.DONE },
  ];

  return (
    <Paper sx={{ ...superficieSx, overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(3, minmax(0, 1fr))',
            md: 'repeat(6, minmax(0, 1fr))',
          },
          py: 1.25,
        }}
      >
        {itens.map((item, i) => (
          <Box
            key={item.label}
            sx={{
              textAlign: 'center',
              px: 1,
              py: { xs: 0.5, md: 0 },
              // divisória à esquerda, menos no começo de cada linha
              borderLeft: {
                xs: i % 3 ? `1px solid ${theme.palette.divider}` : 'none',
                md: i ? `1px solid ${theme.palette.divider}` : 'none',
              },
            }}
          >
            <Typography
              fontSize={24}
              fontWeight={700}
              lineHeight={1.2}
              color={item.cor}
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {item.value}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>

      <LinearProgress
        variant="determinate"
        value={percentual}
        aria-label="Progresso do check-in"
        sx={{
          height: 4,
          bgcolor: alpha(theme.palette.text.primary, 0.08),
          '& .MuiLinearProgress-bar': { bgcolor: cores.DONE },
        }}
      />
    </Paper>
  );
}

export { CheckinStats };
