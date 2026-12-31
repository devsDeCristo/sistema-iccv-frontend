import { VOLTA } from './figuras';

/**
 * O vento que leva a coroa de uma figura a outra. Uma rajada é um relógio de 0 a 1: `sopro` é a
 * força naquele instante e `empurrado`, o quanto ele já levou (a soma da
 * força). A figura, o enquadramento e a frase andam por `empurrado`, então
 * aceleram e param junto com o vento.
 */
export const limitar = (v: number) => Math.max(0, Math.min(1, v));

export const sopro = (q: number) => Math.sin(Math.PI * limitar(q)) ** 2;

export const empurrado = (q: number) => {
  const v = limitar(q);
  return v - Math.sin(VOLTA * v) / VOLTA;
};

/** Em que momento da rajada o vento já empurrou `parte` */
export const momentoDe = (parte: number) => {
  let a = 0;
  let b = 1;
  for (let i = 0; i < 16; i++) {
    const meio = (a + b) / 2;
    if (empurrado(meio) < parte) a = meio;
    else b = meio;
  }
  return a;
};

/** Um grão: a cabeça e três comprimentos de cauda, para ela afinar e sumir */
type Tracos = {
  cabeca: Path2D;
  longa: Path2D;
  media: Path2D;
  curta: Path2D;
};
/** Os grãos por distância: os de trás, os do meio e os da frente */
export type Graos = [Tracos, Tracos, Tracos];

const tracos = (): Tracos => ({
  cabeca: new Path2D(),
  longa: new Path2D(),
  media: new Path2D(),
  curta: new Path2D(),
});
export const novosGraos = (): Graos => [tracos(), tracos(), tracos()];

/** Junta um grão ao desenho: parado é um círculo; na rajada ganha cauda */
export function poeGrao(
  { cabeca, longa, media, curta }: Tracos,
  x: number,
  y: number,
  raio: number,
  cauda: number,
  /** A inclinação do vento aqui e no fim da cauda, que acompanha a curva */
  inclinacao: number,
  noFim: number
) {
  cabeca.moveTo(x + raio, y);
  cabeca.arc(x, y, raio, 0, VOLTA);
  if (cauda < raio * 1.5) return;

  const n = Math.hypot(1, inclinacao);
  const nx = (-inclinacao / n) * raio * 0.8;
  const ny = (raio * 0.8) / n;
  (
    [
      [longa, 1],
      [media, 0.55],
      [curta, 0.25],
    ] as const
  ).forEach(([traco, parte]) => {
    const d = cauda * parte;
    const mx = x - d * 0.5;
    const my = y - d * 0.5 * inclinacao;
    const fim = inclinacao + (noFim - inclinacao) * parte;
    traco.moveTo(x + nx, y + ny);
    traco.quadraticCurveTo(mx + nx * 0.6, my + ny * 0.6, x - d, y - d * fim);
    traco.quadraticCurveTo(mx - nx * 0.6, my - ny * 0.6, x - nx, y - ny);
    traco.closePath();
  });
}

export function pintaGraos(
  ctx: CanvasRenderingContext2D,
  graos: Graos,
  cor: string,
  forca: number
) {
  const antes = ctx.globalAlpha;
  ctx.fillStyle = cor;
  graos.forEach(({ cabeca, longa, media, curta }, i) => {
    const a = antes * [0.32, 0.42, 0.52][i] * forca;
    const pinta = (traco: Path2D, alfa: number) => {
      ctx.globalAlpha = Math.min(1, alfa);
      ctx.fill(traco);
    };
    pinta(longa, a * 0.18);
    pinta(media, a * 0.2);
    pinta(curta, a * 0.22);
    pinta(cabeca, a);
  });
  ctx.globalAlpha = antes;
}
