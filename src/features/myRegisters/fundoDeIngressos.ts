import { Theme } from '@mui/material';

/** O contorno do ingresso e o picote dele */
const INGRESSO =
  "<path d='M-24 -14h29a4 4 0 0 0 8 0h11a4 4 0 0 1 4 4v20a4 4 0 0 1 -4 4h-11a4 4 0 0 0 -8 0h-29a4 4 0 0 1 -4 -4v-20a4 4 0 0 1 4 -4z'/><path d='M9 -7v15' stroke-dasharray='2 3'/>";
const ESTRELA =
  "<path d='M-10 -7l2 4.3 4.7.6-3.4 3.2.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.4-3.2 4.7-.6z'/>";
const LINHAS = "<path d='M-19 -4h20M-19 3h13'/>";

/** Cada ingresso do ladrilho: x, y, giro, tamanho e o que vai nele */
const INGRESSOS: [number, number, number, number, string][] = [
  [58, 46, -18, 1.05, ESTRELA],
  [206, 40, 14, 0.8, LINHAS],
  [300, 92, -32, 0.95, ESTRELA],
  [132, 122, 24, 0.9, LINHAS],
  [44, 186, 8, 0.78, LINHAS],
  [222, 190, -12, 1.1, ESTRELA],
  [326, 226, 30, 0.75, LINHAS],
  [120, 250, -26, 0.92, ESTRELA],
];

/**
 * O fundo das inscrições: ingressos soltos, só no traço, como marca-d'água.
 * É um ladrilho que se repete — uma imagem pequena, seja qual for a altura da
 * página.
 */
export function fundoDeIngressos(theme: Theme) {
  const [cor, opacidade] =
    theme.palette.mode === 'dark' ? ['#3fd0c4', 0.09] : ['#0b7a75', 0.115];
  const desenho = INGRESSOS.map(
    ([x, y, giro, tamanho, detalhe]) =>
      `<g transform='translate(${x} ${y}) rotate(${giro}) scale(${tamanho})'>${INGRESSO}${detalhe}</g>`
  ).join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='370' height='290'><g fill='none' stroke='${cor}' stroke-opacity='${opacidade}' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'>${desenho}</g></svg>`;

  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  };
}
