import {
  ChaveDoModulo,
  CORES_DO_MODULO,
} from '../../constants/coresDosModulos';
import { COR_DA_MARCA, CORES } from '../../themes/cores';
import type { CoresDoTema } from '../../themes';

/** Os módulos e o que mais tem ícone no mesmo desenho */
export type ChaveDoIcone = ChaveDoModulo | 'igreja' | 'ingresso';

const daMarca = (modo: 'claro' | 'escuro'): CoresDoTema => ({
  primaria: CORES.claro.destaque,
  secundaria: modo === 'claro' ? CORES.claro.destaqueVivo : COR_DA_MARCA.lilas,
  terciaria: COR_DA_MARCA.dourado,
});

const CORES_DO_ICONE: Record<
  ChaveDoIcone,
  { claro: CoresDoTema; escuro: CoresDoTema }
> = {
  ...CORES_DO_MODULO,
  igreja: { claro: daMarca('claro'), escuro: daMarca('escuro') },
  ingresso: CORES_DO_MODULO.eventos,
};

type Peca = 'fundo' | 'a' | 'b' | 'c' | 'ab' | 'ac' | 'bc' | 'abc';
type Tons = Record<Peca, { fill: string; fillOpacity?: number }>;

/** Mistura duas cores `#rrggbb`: `parte` é quanto fica da primeira, de 0 a 1 */
export const misturar = (cor: string, outra: string, parte: number) => {
  const canal = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(canal(cor, i) * parte + canal(outra, i) * (1 - parte))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
};

const calcular = (modulo: ChaveDoIcone, modo: 'claro' | 'escuro'): Tons => {
  const { primaria, secundaria, terciaria } = CORES_DO_ICONE[modulo][modo];
  const fundo = modo === 'escuro' ? CORES.escuro.fundo : '#ffffff';
  const cores: Record<Peca, string> =
    modo === 'escuro'
      ? {
          fundo,
          a: misturar(secundaria, fundo, 0.58),
          b: secundaria,
          c: misturar(terciaria, '#ffffff', 0.8),
          ab: misturar(primaria, '#ffffff', 0.55),
          ac: misturar(terciaria, fundo, 0.6),
          bc: misturar(primaria, '#ffffff', 0.78),
          abc: '#ffffff',
        }
      : {
          fundo,
          a: misturar(secundaria, fundo, 0.5),
          b: secundaria,
          c: terciaria,
          ab: primaria,
          ac: misturar(terciaria, fundo, 0.3),
          bc: misturar(terciaria, primaria, 0.48),
          abc: misturar(primaria, '#000000', 0.72),
        };
  return Object.fromEntries(
    Object.entries(cores).map(([peca, fill]) => [peca, { fill }])
  ) as Tons;
};

/** Uma cor só: as peças se distinguem pela força da cor do texto */
const UMA_COR: Tons = {
  fundo: { fill: 'none' },
  a: { fill: 'currentColor', fillOpacity: 0.52 },
  b: { fill: 'currentColor', fillOpacity: 0.72 },
  c: { fill: 'currentColor', fillOpacity: 0.88 },
  ab: { fill: 'currentColor' },
  ac: { fill: 'currentColor' },
  bc: { fill: 'currentColor' },
  abc: { fill: 'currentColor' },
};

const guardados = new Map<string, Tons>();

/** Os tons das peças, calculados uma vez por módulo e tema */
export const tonsDoIcone = (
  modulo: ChaveDoIcone,
  modo: 'light' | 'dark',
  umaCor = false
): Tons => {
  if (umaCor) return UMA_COR;
  const chave = `${modulo}:${modo}`;
  let tons = guardados.get(chave);
  if (!tons) {
    tons = calcular(modulo, modo === 'dark' ? 'escuro' : 'claro');
    guardados.set(chave, tons);
  }
  return tons;
};
