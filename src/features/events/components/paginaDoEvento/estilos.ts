import { Theme } from '@mui/material';
import { APARELHO_FRACO } from '../../../../utils/movimento';
import { sorteador } from '../../../../utils/sorteador';

/** A letra dos títulos da página do evento: alta e estreita, de cartaz */
export const LETRA_DE_CARTAZ = '"Big Shoulders Display", Impact, sans-serif';

/** Onde o papel foi rasgado: a faixa da capa */
const RASGO = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='720' height='26'><path d='M0 2h34l4 22H-3zM52 0h22l-3 26H50zM92 3h58l-6 20H95zM170 0h16l5 25h-24zM210 2h44l3 23h-50zM276 0h30l-6 26h-20zM326 3h66l-4 22h-60zM412 0h20l4 24h-28zM456 2h40l-5 24h-38zM514 0h26l3 26h-32zM560 3h50l-7 21h-40zM630 0h18l3 25h-24zM668 2h40l-4 22h-38z'/></svg>"
)}")`;

/**
 * O grão de papel do fundo da página, bem leve: pontinhos da cor do texto do
 * tema. É um azulejo só, que se repete sem emenda.
 */
export const graoDePapel = (escuro: boolean) => {
  const cor = escuro ? '1' : '.09';
  return `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='g' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${cor} 0 0 0 0 ${cor} 0 0 0 0 ${cor} .16 0 0 0 -.06'/></filter><rect width='240' height='240' filter='url(#g)'/></svg>`
  )}")`;
};

/** Recorta o elemento no formato do rasgo, em pé ou de cabeça para baixo */
const rasgado = (largura: number, altura: number, topo = 0) => {
  const mascara = `${RASGO} 0 ${topo}px / ${largura}px ${altura}px repeat-x`;
  return { WebkitMask: mascara, mask: mascara };
};

/** A altura do rasgo de papel, em cima da foto do fim da página */
export const ALTURA_DO_RASGO = 40;

/**
 * Um rasgo de papel à mão: a borda irregular da foto e, por cima dela, a fibra
 * clara que o papel mostra onde rasga, ora fina, ora grossa. São duas máscaras
 * que se encaixam, num azulejo largo que se repete sem emenda.
 */
export const RASGO_DE_PAPEL = (() => {
  const largura = 1440;
  const sortear = sorteador(11);
  /** Um vaivém suave de -1 a 1, com tantas ondas na largura toda */
  const onda = (quantas: number) => {
    const alturas = Array.from({ length: quantas }, () => sortear() * 2 - 1);
    return (x: number) => {
      const lugar = (x / largura) * quantas;
      const i = Math.floor(lugar);
      const t = (1 - Math.cos(Math.PI * (lugar - i))) / 2;
      return alturas[i % quantas] * (1 - t) + alturas[(i + 1) % quantas] * t;
    };
  };
  // do balanço largo do rasgo ao serrilhado das fibras
  const [balanco, dente, lasca, fio] = [7, 31, 120, 440].map(onda);
  const [grossura, franja] = [26, 300].map(onda);

  const foto: string[] = [];
  const fibra: string[] = [];
  for (let x = 0; x <= largura; x += 3) {
    const y =
      23 + balanco(x) * 8 + dente(x) * 4.5 + lasca(x) * 2.2 + fio(x) * 1.1;
    const papel = Math.max(0.8, 4 + grossura(x) * 4 + franja(x) * 1.6);
    foto.push(`${x} ${y.toFixed(1)}`);
    fibra.push(`${x} ${(y - papel).toFixed(1)}`);
  }
  const mascara = (d: string) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${largura}' height='${ALTURA_DO_RASGO}'><path d='${d}'/></svg>`
    )}") 0 0 / ${largura}px ${ALTURA_DO_RASGO}px repeat-x`;

  return {
    foto: mascara(
      `M0 ${ALTURA_DO_RASGO}L${foto.join('L')}L${largura} ${ALTURA_DO_RASGO}z`
    ),
    // passa um pouco por baixo da foto, para não abrir fresta entre as duas
    fibra: mascara(
      `M${fibra.join('L')}L${[...foto]
        .reverse()
        .map((ponto) => {
          const [x, y] = ponto.split(' ').map(Number);
          return `${x} ${(y + 0.6).toFixed(1)}`;
        })
        .join('L')}z`
    ),
  };
})();

/** Quem pediu menos movimento no aparelho não vê animação nenhuma */
const COM_MOVIMENTO = '@media (prefers-reduced-motion: no-preference)';
/** O navegador que liga a animação à rolagem; nos outros, a página já vem pronta */
const COM_ROLAGEM = '@supports (animation-timeline: view())';

/** Uma animação que respeita quem pediu menos movimento */
export const anima = (animacao: string) => ({
  [COM_MOVIMENTO]: { animation: animacao },
});

/** A que não para nunca: em aparelho fraco fica quieta, como no `anima` */
export const semParar = (animacao: string) =>
  APARELHO_FRACO ? {} : anima(animacao);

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
