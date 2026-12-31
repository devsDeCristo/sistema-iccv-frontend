import { alpha, Theme } from '@mui/material';

/** O marcador de cada seção, no texto e no índice, em rodízio */
export const CORES_DAS_SECOES = ['#7e5638', '#17766d', '#6a4a86'];

/** Quanto o texto fica longe da borda da folha: é onde entra o marcador */
const MARGEM = { xs: 44, sm: 64 };

/** O papel onde os termos aparecem, com as folhas de baixo à mostra */
export const folhaDosTermos = ({ palette }: Theme) => {
  const [papel, borda, outra] =
    palette.mode === 'dark'
      ? ['#241f30', '#433b52', '#1d1927']
      : ['#fffdf7', '#e3d9c8', '#f6efe2'];

  return {
    position: 'relative',
    border: `1px solid ${borda}`,
    borderRadius: '10px',
    backgroundColor: papel,
    boxShadow: `0 7px 0 -3px ${outra}, 0 7px 0 -2px ${borda}, 0 14px 0 -6px ${outra}, 0 14px 0 -5px ${borda}, 0 26px 34px -22px rgb(40 25 20 / .5)`,
    '--borda': borda,
    '--outra': outra,
    '--margem': { xs: `${MARGEM.xs}px`, sm: `${MARGEM.sm}px` },
  } as const;
};

/**
 * A tipografia do texto dos termos, a mesma na página pública e no editor. Os
 * títulos são numerados por contador de CSS, na mesma ordem do índice — quem
 * escreve não numera —, num marcador que sai da borda da folha.
 */
export const textoDosTermos = ({ palette }: Theme) => ({
  counterReset: 'secao',
  fontSize: 14,
  lineHeight: 1.7,
  overflowWrap: 'anywhere',
  '& h2': {
    position: 'relative',
    counterIncrement: 'secao',
    m: '26px 0 8px',
    fontSize: 18,
    lineHeight: 1.4,
    fontWeight: 600,
    scrollMarginTop: 88,
    '&::before': {
      content: 'counter(secao)',
      position: 'absolute',
      left: 'calc(-1 * var(--margem) - 7px)',
      top: 0,
      display: 'grid',
      placeItems: 'center',
      width: { xs: 36, sm: 46 },
      height: 26,
      pr: '10px',
      boxSizing: 'border-box',
      fontSize: 13,
      fontWeight: 600,
      color: '#fff',
      backgroundColor: CORES_DAS_SECOES[0],
      backgroundImage:
        'linear-gradient(90deg, rgb(0 0 0 / .24) 6px, transparent 7px)',
      clipPath:
        'polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%)',
    },
    '&:nth-of-type(3n + 2)::before': { backgroundColor: CORES_DAS_SECOES[1] },
    '&:nth-of-type(3n)::before': { backgroundColor: CORES_DAS_SECOES[2] },
  },
  '& h3': { m: '16px 0 6px', fontSize: 16, lineHeight: 1.4, fontWeight: 600 },
  '& p': { m: '0 0 12px' },
  '& ul, & ol': { m: '0 0 12px', pl: 3 },
  '& li': { mb: 0.5 },
  '& a': { color: 'primary.main', fontWeight: 600 },
  '& strong, & b': { fontWeight: 600 },
  '& ::selection': { backgroundColor: alpha(palette.primary.main, 0.25) },
});
