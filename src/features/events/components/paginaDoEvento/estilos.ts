import { Theme } from '@mui/material';

/** A letra dos títulos da página do evento: alta e estreita, de cartaz */
export const LETRA_DE_CARTAZ = '"Big Shoulders Display", Impact, sans-serif';

/** Onde o papel foi rasgado: as faixas da capa e da chamada do fim */
const RASGO = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='720' height='26'><path d='M0 2h34l4 22H-3zM52 0h22l-3 26H50zM92 3h58l-6 20H95zM170 0h16l5 25h-24zM210 2h44l3 23h-50zM276 0h30l-6 26h-20zM326 3h66l-4 22h-60zM412 0h20l4 24h-28zM456 2h40l-5 24h-38zM514 0h26l3 26h-32zM560 3h50l-7 21h-40zM630 0h18l3 25h-24zM668 2h40l-4 22h-38z'/></svg>"
)}")`;

/** Recorta o elemento no formato do rasgo, em pé ou de cabeça para baixo */
export const rasgado = (largura: number, altura: number, topo = 0) => {
  const mascara = `${RASGO} 0 ${topo}px / ${largura}px ${altura}px repeat-x`;
  return { WebkitMask: mascara, mask: mascara };
};

/** Quem pediu menos movimento no aparelho não vê animação nenhuma */
const COM_MOVIMENTO = '@media (prefers-reduced-motion: no-preference)';
/** O navegador que liga a animação à rolagem; nos outros, a página já vem pronta */
const COM_ROLAGEM = '@supports (animation-timeline: view())';

/** Uma animação que respeita quem pediu menos movimento */
export const anima = (animacao: string) => ({
  [COM_MOVIMENTO]: { animation: animacao },
});

/**
 * A faixa rasgada que corre para o lado. Ela desliza inteira, com uma volta de
 * sobra à esquerda: mover a máscara redesenhava a página a cada quadro.
 */
export const rasgoQueCorre = (
  altura: number,
  topo: number,
  cor = 'var(--primaria)'
) => ({
  overflow: 'hidden',
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: '0 0 0 -600px',
    backgroundColor: cor,
    ...rasgado(600, altura, topo),
    ...anima('correrORasgo 30s linear infinite'),
  },
  '@keyframes correrORasgo': { to: { transform: 'translateX(600px)' } },
});

/**
 * Uma animação que acompanha a rolagem, sem JavaScript: o navegador liga o
 * andamento dela à posição do elemento na tela.
 */
export const comARolagem = (
  nome: string,
  trecho = 'entry 0% entry 90%',
  linha = 'view()'
) => ({
  [COM_ROLAGEM]: {
    [COM_MOVIMENTO]: {
      animation: `${nome} linear both`,
      animationTimeline: linha,
      animationRange: trecho,
      // no teclado o foco pode chegar antes da rolagem: aparece inteiro
      '&:focus-within': { animation: 'none' },
    },
  },
});

/** As entradas de cada parte da página, usadas com `comARolagem` */
export const ENTRADAS = {
  '@keyframes subir': { from: { opacity: 0, translate: '0 56px' } },
  '@keyframes revelar': {
    from: { clipPath: 'inset(-10% -4% 110% -4%)', translate: '0 60%' },
    to: { clipPath: 'inset(-10% -4% -14% -4%)', translate: '0 0' },
  },
  '@keyframes chegarDoLado': {
    from: { opacity: 0, translate: '54px 0', rotate: '2.5deg' },
  },
  '@keyframes girarNaChegada': {
    from: { opacity: 0, translate: '0 90px', rotate: '-5deg', scale: '.92' },
  },
  '@keyframes estender': { from: { rotate: '0deg' } },
  '@keyframes fincar': {
    '0%': { opacity: 0, translate: '0 -60px' },
    '70%': { opacity: 1, translate: '0 0' },
    '85%': { translate: '0 -8px' },
  },
  '@keyframes descerDevagar': { to: { translate: '0 24%' } },
  '@keyframes assentar': { from: { scale: '1.3' } },
  '@keyframes avancar': { to: { scale: '1 1' } },
  '@keyframes encher': { from: { width: 0 } },
  '@keyframes trancar': {
    '20%, 60%': { rotate: '-13deg' },
    '40%, 80%': { rotate: '13deg' },
  },
};

/** O título de cada parte da página */
export const tituloDaParte = {
  m: 0,
  fontFamily: LETRA_DE_CARTAZ,
  fontSize: { xs: 24, md: 30 },
  fontWeight: 900,
  lineHeight: 1,
  letterSpacing: '-.015em',
  textTransform: 'uppercase',
  color: 'var(--titulo)',
  ...comARolagem('revelar'),
};

/** O cartão branco (ou grafite) em que cada parte fica */
export const cartao = (theme: Theme) => ({
  borderRadius: '18px',
  border: '1px solid',
  ...(theme.palette.mode === 'dark'
    ? {
        borderColor: 'rgba(255, 255, 255, .17)',
        backgroundColor: '#272232',
      }
    : {
        borderColor: 'rgba(22, 19, 30, .09)',
        backgroundColor: theme.palette.background.paper,
        boxShadow:
          '0 1px 2px rgba(66, 40, 88, .05), 0 18px 40px -26px rgba(66, 40, 88, .38)',
      }),
});

/** Até onde o conteúdo se abre, igual em todas as partes (ver `RaizDaPagina`) */
export const naRegua = { px: 'var(--margem)' };

/** A borda rasgada em pé, entre a capa e o formulário da janela de entrar */
export const RASGO_EM_PE =
  'polygon(100% 0, 30% 0, 60% 5%, 15% 9%, 50% 14%, 25% 21%, 70% 26%, 20% 33%, 55% 38%, 30% 45%, 65% 51%, 10% 57%, 50% 63%, 25% 69%, 60% 75%, 15% 82%, 55% 88%, 30% 94%, 60% 100%, 100% 100%)';
