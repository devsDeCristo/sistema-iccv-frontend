import { Theme } from '@mui/material';

const SEM_MOVIMENTO = '@media (prefers-reduced-motion: reduce)';

/**
 * O estilo das equipes, que são HTML puro (ver `equipe.tsx`). As cores chegam
 * por variáveis: `--p` a da equipe, `--q` o texto sobre ela (`tom`).
 */
export const folhaDoQuadrante = (theme: Theme) => ({
  '--papel': theme.palette.background.paper,
  '--fundoDaPagina': theme.palette.background.default,
  '--texto': theme.palette.text.primary,
  '--textoSuave': theme.palette.text.secondary,
  '--zap': theme.palette.success.main,

  '& .q-so-impressao': { display: 'none' },
  '& .q-equipe': {
    // embaixo da barra do topo e da busca
    scrollMarginTop: { xs: 180, sm: 140, lg: 152 },
    '& > header': {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'baseline',
      gap: 1.5,
      maxWidth: 'calc(100% - 16px)',
      px: 2,
      pt: { xs: 1, sm: 1.25 },
      pb: 1,
      borderRadius: '16px 16px 0 0',
      backgroundColor: 'var(--p)',
      color: 'var(--q)',
      // a curva que liga a aba à pasta
      '&::after': {
        content: '""',
        position: 'absolute',
        left: '100%',
        bottom: 0,
        width: 16,
        height: 16,
        backgroundImage:
          'radial-gradient(circle at 100% 0, transparent 15.5px, var(--p) 16px)',
      },
      '& span': { flexShrink: 0, fontSize: 14, fontWeight: 500 },
    },
    '& h2': {
      m: 0,
      minWidth: 0,
      fontSize: { xs: 18, sm: 20 },
      fontWeight: 600,
      lineHeight: 1.2,
      overflowWrap: 'anywhere',
    },
  },
  '& .q-pasta': {
    p: { xs: '12px 8px 8px', sm: 2 },
    borderRadius: '0 18px 18px 18px',
    backgroundImage:
      'linear-gradient(var(--p) 4px, color-mix(in srgb, var(--p) 12%, var(--fundoDaPagina)) 4px)',
    '& > p': { m: 0, px: 1.5, py: 2, color: 'var(--textoSuave)' },
  },
  '& .q-grade': {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
    gap: { xs: 1, sm: 1.5 },
  },
  '& .q-cartao': {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: {
      xs: '78px minmax(0, 1fr)',
      sm: '84px minmax(0, 1fr)',
    },
    gridTemplateRows: 'auto 1fr',
    columnGap: 1.5,
    p: { xs: 1.25, sm: 1.5 },
    borderRadius: '14px',
    backgroundColor: 'var(--papel)',
    color: 'var(--texto)',
    boxShadow:
      '0 1px 2px rgba(50, 26, 70, .09), 0 7px 16px -12px rgba(50, 26, 70, .34)',
    transition: 'translate .2s, box-shadow .2s',
    '@keyframes virar': {
      from: {
        opacity: 0,
        transform: 'perspective(700px) rotateY(-24deg) translateX(-10px)',
      },
    },
    animation: 'virar .45s cubic-bezier(.2, .8, .3, 1) backwards',
    '&:hover': {
      translate: '0 -3px',
      boxShadow:
        '0 1px 2px rgba(50, 26, 70, .09), 0 16px 26px -14px color-mix(in srgb, var(--p) 75%, #2A1540)',
    },
    [SEM_MOVIMENTO]: { animation: 'none', transition: 'none' },
  },
  // o líder se destaca pela moldura na cor da equipe
  '& .q-lider, & .q-lider:hover': {
    boxShadow: '0 0 0 2px var(--p), 0 7px 16px -12px rgba(50, 26, 70, .34)',
  },
  '& .q-foto': {
    position: 'relative',
    gridRow: '1 / 3',
    alignSelf: 'start',
    display: 'grid',
    placeItems: 'center',
    height: { xs: 92, sm: 84 },
    borderRadius: '12px',
    backgroundColor: 'color-mix(in srgb, var(--p) 30%, var(--papel))',
    fontSize: 24,
    fontWeight: 600,
    '& img': {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      borderRadius: 'inherit',
    },
    '& b': {
      position: 'absolute',
      left: '50%',
      bottom: -6,
      translate: '-50% 0',
      display: 'flex',
      alignItems: 'center',
      gap: '3px',
      height: 22,
      pl: 0.75,
      pr: 1,
      borderRadius: 99,
      backgroundColor: 'var(--p)',
      boxShadow: '0 0 0 2px var(--papel)',
      color: 'var(--q)',
      fontSize: 12,
      fontWeight: 600,
      '& svg': { width: 13, height: 13 },
    },
  },
  '& .q-nome': {
    alignSelf: 'end',
    minHeight: 32,
    pt: '3px',
    pr: 5.25,
    pb: 0,
    pl: 0,
    border: 0,
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    fontSize: 16,
    fontWeight: 600,
    lineHeight: 1.22,
    textAlign: 'left',
    overflowWrap: 'anywhere',
    cursor: 'pointer',
    '&::after': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderRadius: '14px',
    },
    '&:focus-visible': { outline: 'none' },
    '&:focus-visible::after': { outline: '2px solid var(--texto)' },
  },
  '& .q-contatos': {
    display: 'grid',
    alignContent: 'start',
    gap: '1px',
    mt: 0.5,
    fontSize: 14,
    lineHeight: '22px',
    '& > *': {
      display: 'flex',
      alignItems: 'center',
      gap: 0.75,
      minWidth: 0,
      color: 'inherit',
      textDecoration: 'none',
    },
    '& a': {
      position: 'relative',
      zIndex: 1,
      width: 'fit-content',
      maxWidth: '100%',
      borderRadius: '5px',
      // o dedo acerta a linha inteira, e não só a letra
      minHeight: { xs: 30, lg: 'auto' },
    },
    '& a:hover span': { textDecoration: 'underline' },
    '& span': {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    '& svg': {
      flexShrink: 0,
      width: 17,
      height: 17,
      color: 'var(--textoSuave)',
    },
    '& .q-no-evento': {
      fontWeight: 600,
      '& svg': { color: 'var(--c)' },
    },
  },
  '& .q-whatsapp': {
    position: 'absolute',
    zIndex: 2,
    top: 7,
    right: 7,
    display: 'grid',
    placeItems: 'center',
    width: { xs: 44, lg: 36 },
    height: { xs: 44, lg: 36 },
    borderRadius: '50%',
    backgroundColor: 'color-mix(in srgb, var(--zap) 13%, var(--papel))',
    color: 'var(--zap)',
    transition: 'background-color .2s, color .2s',
    '& svg': { width: 20, height: 20 },
    '&:hover': { backgroundColor: 'var(--zap)', color: 'var(--papel)' },
  },
  '& .q-contatos a:focus-visible, & .q-whatsapp:focus-visible': {
    outline: '2px solid var(--texto)',
    outlineOffset: 2,
  },
});

/**
 * Impressão: sai o quadrante, não a tela. Esconder tudo e revelar só o bloco
 * imprimível é o que funciona com o menu e a barra do sistema em volta. No
 * papel o modo escuro não faz sentido: tudo volta para fundo branco.
 */
export const ESTILOS_DE_IMPRESSAO = {
  '@media print': {
    'body *': { visibility: 'hidden' },
    '#quadrante-impressao, #quadrante-impressao *': { visibility: 'visible' },
    '#quadrante-impressao .q-sem-impressao': { display: 'none !important' },
    '#quadrante-impressao .q-so-impressao': {
      display: 'block !important',
      marginBottom: '16px',
      '& h1': { margin: 0, fontSize: '22px' },
      '& p': { margin: '2px 0 0', color: '#555' },
    },
    '#quadrante-impressao': {
      position: 'absolute',
      left: 0,
      top: 0,
      width: '100%',
      printColorAdjust: 'exact',
      WebkitPrintColorAdjust: 'exact',
      '--papel': '#fff',
      '--fundoDaPagina': '#fff',
      '--texto': '#000',
      '--textoSuave': '#333',
    },
    '#quadrante-impressao .q-grade': {
      gridTemplateColumns: 'repeat(4, 1fr) !important',
      gap: '8px !important',
    },
    '#quadrante-impressao .q-cartao': {
      breakInside: 'avoid',
      animation: 'none',
    },
    '#quadrante-impressao .q-equipe > header': { breakAfter: 'avoid' },
    '@page': { size: 'A4 landscape', margin: '10mm' },
  },
} as const;
