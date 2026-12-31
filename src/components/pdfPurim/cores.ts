import {
  ateLer,
  mistura,
  textoSobre,
} from '../../features/events/coresDaPagina';
import { ehCorHex } from '../../features/admin/events/eventColors';
import { CARVAO } from '../../themes/cores';
import { getLuminance, hexToRgb } from '@mui/material/styles';

export type CoresDoCadastro = {
  primary?: string | null;
  secondary?: string | null;
  tertiary?: string | null;
} | null;

/** Os tons de uma equipe, de um grupo ou da peça inteira no papel */
export type Tons = {
  /** cheia, para fundos, e o texto sobre ela */
  cheia: string;
  sobre: string;
  /** a cor escrita no branco */
  forte: string;
  fundo: string;
  linha: string;
  foto: string;
};

/** O cinza dos textos de apoio e o das linhas, os mesmos dos PDFs do servidor */
export const CINZA = '#564e60';
export const CINZA_DA_LINHA = '#ddd6e0';
export const NOITE = '#1f1530';

const BRANCO = '#FFFFFF';
/** Sem cores no evento, as do Purim */
const CORES_DO_PURIM = ['#eeaa3e', '#6b3a8c', '#e8674f'];

export const TONS_DE_OPORTUNIDADES: Tons = {
  cheia: '#d9650b',
  sobre: CARVAO,
  forte: '#ad4a00',
  fundo: '#fdf1e7',
  linha: '#f0b98a',
  foto: '#f9dcc4',
};

/**
 * As três cores do evento, uma por equipe ou grupo em rodízio, como no
 * quadrante impresso. A clara demais escurece até aparecer no papel, e mais um
 * tanto até dar para ler nela.
 */
export function tonsDoPdf(cores?: CoresDoCadastro): Tons[] {
  const primaria = cores?.primary;
  const tres = ehCorHex(primaria)
    ? [primaria, cores?.secondary, cores?.tertiary].map((cor) =>
        ehCorHex(cor) ? cor : primaria
      )
    : CORES_DO_PURIM;

  return tres.map((cor) => {
    const cheia = ateLer(cor, BRANCO, '#000000', 1.7);
    return {
      cheia,
      sobre: textoSobre(cheia),
      forte: ateLer(cheia, BRANCO, '#000000', 4.5),
      fundo: mistura(cheia, BRANCO, getLuminance(cheia) < 0.06 ? 0.09 : 0.13),
      linha: mistura(cheia, BRANCO, 0.5),
      foto: mistura(cheia, BRANCO, 0.28),
    };
  });
}

/** CIE L*a*b*: nele, distância entre cores é diferença para o olho */
function lab(cor: string) {
  const [r, g, b] = hexToRgb(cor)
    .match(/\d+/g)!
    .map((canal) => {
      const s = Number(canal) / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
  const curva = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = curva((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = curva(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = curva((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/**
 * A cor da fita da frente e a da de trás, pela mesma regra do crachá e do
 * quadrante (`coresDasFitas`, em `src/pdf/fitas.ts` do servidor): a principal e
 * a mais diferente dela, com a mais clara na frente. A clara demais some no
 * papel e a preta some na capa: ficam de fora.
 */
export function coresDasFitas(cores?: CoresDoCadastro): [string, string] {
  const claridade = (cor: string) => lab(cor)[0];
  const [principal, ...outras] = [
    cores?.primary,
    cores?.secondary,
    cores?.tertiary,
  ]
    .filter(ehCorHex)
    .filter((cor) => claridade(cor) > 9 && claridade(cor) < 87);
  if (!principal) return ['#eeaa3e', '#582a7c'];

  const diferenca = (cor: string) => {
    const [a, b] = [lab(principal), lab(cor)];
    return Math.hypot(...a.map((v, i) => v - b[i]));
  };
  const outra =
    outras
      .filter((cor) => diferenca(cor) >= 18)
      .sort((a, b) => diferenca(b) - diferenca(a))[0] ??
    mistura(principal, claridade(principal) > 50 ? '#140c1e' : BRANCO, 0.55);

  return claridade(principal) >= claridade(outra)
    ? [principal, outra]
    : [outra, principal];
}
