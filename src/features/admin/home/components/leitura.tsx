import { Box, useTheme } from '@mui/material';
import { DashboardEvent } from '../types';
import { coresDosDados } from '../coresDosDados';
import { percentual } from '../utils';

interface LeituraProps {
  /** Aparece em cima só no celular, onde a lista não tem cabeçalho */
  rotulo: string;
  valor: string;
  legenda: string;
  /** Sem barra quando não há o todo (evento sem capacidade, sem cobrança) */
  pct: number | null;
  cor: string;
}

/** Um número e, embaixo, a barra do quanto ele é do todo */
export function Leitura({ rotulo, valor, legenda, pct, cor }: LeituraProps) {
  return (
    <Box
      component="span"
      sx={{
        display: 'block',
        fontSize: 14,
        color: 'text.secondary',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <Box
        component="span"
        sx={{ display: { xs: 'block', md: 'none' }, fontSize: 13 }}
      >
        {rotulo}
      </Box>
      <Box component="b" sx={{ fontWeight: 600, color: 'text.primary' }}>
        {valor}
      </Box>{' '}
      {legenda}
      {pct !== null && (
        <Box
          sx={{
            height: 5,
            mt: 0.5,
            borderRadius: 99,
            overflow: 'hidden',
            backgroundColor: `color-mix(in srgb, ${cor} 20%, transparent)`,
          }}
        >
          <Box sx={{ width: `${pct}%`, height: 1, backgroundColor: cor }} />
        </Box>
      )}
    </Box>
  );
}

/** As vagas ocupadas do evento, ou só os inscritos quando ele não tem teto */
export function LeituraDasVagas({ seats }: Pick<DashboardEvent, 'seats'>) {
  const { palette } = useTheme();
  const { taken, total } = seats;
  const lotado = total !== null && taken >= total;

  return (
    <Leitura
      rotulo="Vagas"
      valor={total === null ? `${taken}` : `${taken}/${total}`}
      legenda={lotado ? 'lotado' : total === null ? 'inscritos' : 'vagas'}
      pct={total === null ? null : percentual(taken, total)}
      cor={lotado ? palette.chips.alert : coresDosDados(palette.mode).verde}
    />
  );
}
