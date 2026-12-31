import { ReactElement } from 'react';
import { alpha, Box, Paper, Skeleton, Theme, Typography } from '@mui/material';

/** Certo (verde), sugerido (azul), atenção (laranja), erro (vermelho) e neutro */
export type TomDoResumo = 'certo' | 'sugerido' | 'atencao' | 'erro' | 'neutro';

export interface ItemDoResumo {
  rotulo: string;
  valor: string;
  /** A linha de baixo: o que o número quer dizer */
  apoio: string;
  icone: ReactElement;
  tom: TomDoResumo;
}

const corDoTom = ({ palette }: Theme, tom: TomDoResumo) =>
  ({
    certo: palette.chips.success,
    sugerido: palette.chips.info,
    atencao: palette.chips.alert,
    erro: palette.chips.canceled,
    neutro: palette.text.secondary,
  })[tom];

const sx = {
  faixa: {
    display: 'grid',
    borderRadius: 3,
    overflow: 'hidden',
    mb: { xs: 1.5, sm: 2 },
  },
  item: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '32px minmax(0, 1fr)' },
    gap: { lg: '0 8px' },
    alignItems: { xs: 'start', lg: 'center' },
    minWidth: 0,
    py: { xs: 1, sm: 1.5 },
    pl: { xs: 2, sm: 1.5, lg: 2 },
    pr: { xs: 1, sm: 0.5, lg: 1 },
    // a linha que separa os números não encosta nas bordas
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 14,
      bottom: 14,
      borderLeft: '1px solid',
      borderColor: 'divider',
    },
    '&:first-of-type::before': { display: 'none' },
    // no celular, dois por linha; o último sozinho ocupa a linha dele
    '&:nth-of-type(odd)::before': { display: { xs: 'none', sm: 'block' } },
    '&:first-of-type:nth-of-type(odd)::before': { display: 'none' },
    '&:nth-of-type(n+3)': {
      borderTop: { xs: '1px solid', sm: 0 },
      borderColor: { xs: 'divider' },
    },
    '&:last-of-type:nth-of-type(odd)': {
      gridColumn: { xs: '1 / -1', sm: 'auto' },
    },
  },
  icone: {
    display: { xs: 'none', lg: 'grid' },
    placeItems: 'center',
    width: 32,
    height: 32,
    borderRadius: '9px',
    '& svg': { fontSize: 18 },
  },
  rotulo: { fontSize: 13, lineHeight: 1.35, color: 'text.secondary' },
  valor: {
    fontSize: 18,
    fontWeight: 700,
    lineHeight: 1.3,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  apoio: {
    fontSize: 12,
    lineHeight: 1.35,
    color: 'text.secondary',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: { lg: 'nowrap' },
  },
} as const;

interface ResumoEmFaixaProps {
  itens: ItemDoResumo[];
  /** Os rótulos já aparecem; os números, quando chegarem */
  carregando?: boolean;
}

/** Os números da tesouraria, lado a lado numa faixa só */
function ResumoEmFaixa({ itens, carregando = false }: ResumoEmFaixaProps) {
  return (
    <Paper
      aria-busy={carregando}
      sx={{
        ...sx.faixa,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          sm: `repeat(${itens.length}, minmax(0, 1fr))`,
        },
      }}
    >
      {itens.map(({ rotulo, valor, apoio, icone, tom }) => (
        <Box key={rotulo} sx={sx.item}>
          {carregando ? (
            <Skeleton
              variant="rounded"
              width={32}
              height={32}
              sx={{ borderRadius: '9px', display: { xs: 'none', lg: 'block' } }}
            />
          ) : (
            <Box
              aria-hidden
              sx={[
                sx.icone,
                (theme) => ({
                  color: corDoTom(theme, tom),
                  backgroundColor: alpha(corDoTom(theme, tom), 0.14),
                }),
              ]}
            >
              {icone}
            </Box>
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={sx.rotulo} noWrap>
              {rotulo}
            </Typography>
            <Typography sx={sx.valor}>
              {carregando ? <Skeleton width={72} /> : valor}
            </Typography>
            <Typography sx={sx.apoio} title={carregando ? undefined : apoio}>
              {carregando ? <Skeleton width="70%" /> : apoio}
            </Typography>
          </Box>
        </Box>
      ))}
    </Paper>
  );
}

export { ResumoEmFaixa };
