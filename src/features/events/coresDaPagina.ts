import { getContrastRatio, hexToRgb } from '@mui/material/styles';
import {
  CARVAO,
  CORES,
  COR_DA_MARCA,
  ROXO_VIVO,
  VIOLETA_VIVO,
} from '../../themes/cores';
import { CoresDoEvento, ehCorHex, paraHex } from '../admin/events/eventColors';

/**
 * A página do evento veste as três cores do cadastro. A organização escolhe
 * qualquer cor, então cada uma é ajustada até ler bem onde é usada, e a página
 * recebe a paleta pronta em variáveis de CSS:
 *
 * - `--primaria`, `--secundaria`, `--terciaria`: os fundos (botões, fitas,
 *   ingressos, bolinhas das fichas);
 * - `--sobrePrimaria`, `--sobreSecundaria`, `--sobreTerciaria`: o texto em
 *   cima de cada fundo;
 * - `--titulo`: a cor primária escrita na página.
 *
 * O que fica no escuro nos dois temas (a capa, o convite do fim, a barra de baixo) usa
 * outra versão, a de `coresNaCapa`.
 */

const BRANCO = '#FFFFFF';
const PRETO = '#000000';
/** O papel claro, mais escuro que o da página: o contraste é medido no pior caso */
const PAPEL_CLARO = '#F6F1E8';

const partes = (hex: string) =>
  hexToRgb(hex).match(/\d+/g)!.slice(0, 3).map(Number);

/** `parte` (0 a 1) da primeira cor na segunda */
export function mistura(uma: string, outra: string, parte: number) {
  const [a, b] = [partes(uma), partes(outra)];
  const [r, g, azul] = a.map((v, i) => v * parte + b[i] * (1 - parte));
  return paraHex(r, g, azul);
}

/** Leva a cor em direção a `para` até ter o contraste pedido com o fundo */
export function ateLer(
  cor: string,
  fundo: string,
  para: string,
  minimo: number
) {
  let atual = cor;
  for (
    let parte = 1;
    getContrastRatio(atual, fundo) < minimo && parte > 0;
    parte -= 0.04
  ) {
    atual = mistura(cor, para, parte);
  }
  return atual;
}

/** Clareia sem desbotar: sobe a luz e mantém o tom, em vez de misturar branco */
function avivar(cor: string, fundo: string, minimo: number) {
  const [r, g, b] = partes(cor).map((v) => v / 255);
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  const distancia = maior - menor;
  let luz = (maior + menor) / 2;
  const saturacao = distancia ? distancia / (1 - Math.abs(2 * luz - 1)) : 0;
  let tom = 0;
  if (distancia) {
    if (maior === r) tom = ((g - b) / distancia + 6) % 6;
    else if (maior === g) tom = (b - r) / distancia + 2;
    else tom = (r - g) / distancia + 4;
  }

  let atual = cor;
  while (getContrastRatio(atual, fundo) < minimo && luz < 0.95) {
    luz += 0.02;
    const forca = (1 - Math.abs(2 * luz - 1)) * saturacao;
    const meio = forca * (1 - Math.abs((tom % 2) - 1));
    const base = luz - forca / 2;
    const [r1, g1, b1] = [
      [forca, meio, 0],
      [meio, forca, 0],
      [0, forca, meio],
      [0, meio, forca],
      [meio, 0, forca],
      [forca, 0, meio],
    ][Math.floor(tom) % 6].map((v) => (v + base) * 255);
    atual = paraHex(r1, g1, b1);
  }
  return atual;
}

export const textoSobre = (fundo: string) =>
  getContrastRatio(CARVAO, fundo) >= getContrastRatio(BRANCO, fundo)
    ? CARVAO
    : BRANCO;

type Paleta = Partial<Record<keyof CoresDoEvento, string | null>>;

/** Sem cor nenhuma no cadastro, as do Purim; faltando alguma, sai das outras */
function asTresCores(paleta?: Paleta) {
  const primaria = ehCorHex(paleta?.primary) ? paleta.primary : null;
  const secundaria = ehCorHex(paleta?.secondary) ? paleta.secondary : null;
  const terciaria = ehCorHex(paleta?.tertiary) ? paleta.tertiary : null;

  if (!primaria && !secundaria && !terciaria) {
    return {
      primaria: VIOLETA_VIVO,
      secundaria: ROXO_VIVO,
      terciaria: COR_DA_MARCA.dourado,
    };
  }
  // o branco no lugar da primária que falta, e não uma das outras duas: elas já
  // aparecem na página, e o botão ficaria igual ao resto
  const base = primaria ?? BRANCO;
  return {
    primaria: base,
    secundaria: secundaria ?? mistura(base, CARVAO, 0.4),
    terciaria: terciaria ?? base,
  };
}

const variaveis = (cores: {
  primaria: string;
  secundaria: string;
  terciaria: string;
  titulo: string;
}) => ({
  '--primaria': cores.primaria,
  '--secundaria': cores.secundaria,
  '--terciaria': cores.terciaria,
  '--sobrePrimaria': textoSobre(cores.primaria),
  '--sobreSecundaria': textoSobre(cores.secundaria),
  '--sobreTerciaria': textoSobre(cores.terciaria),
  '--titulo': cores.titulo,
});

/** A paleta em cima do escuro: as faixas escuras dos dois temas e a página no escuro */
export function coresNaCapa(paleta?: Paleta) {
  const cadastro = asTresCores(paleta);
  const primaria = avivar(cadastro.primaria, CARVAO, 4.6);
  return {
    ...variaveis({
      primaria,
      secundaria: mistura(cadastro.secundaria, BRANCO, 0.36),
      terciaria: avivar(cadastro.terciaria, CARVAO, 2.7),
      titulo: ateLer(primaria, CARVAO, BRANCO, 5),
    }),
    /** o fundo do evento sem capa */
    '--fundo': ateLer(cadastro.secundaria, BRANCO, PRETO, 7),
  };
}

/** A paleta no corpo da página, no tema aberto */
export function coresDaPagina(paleta: Paleta | undefined, escuro: boolean) {
  const naCapa = coresNaCapa(paleta);
  if (escuro) return naCapa;

  const cadastro = asTresCores(paleta);
  // branco no papel claro não aparece: a primária que falta vira o escuro
  const semPrimaria = cadastro.primaria === BRANCO;
  const titulo = semPrimaria
    ? CARVAO
    : ateLer(cadastro.primaria, PAPEL_CLARO, PRETO, 4.8);
  return {
    ...naCapa,
    /** a mesma, para os papéis brancos da contagem */
    '--tituloNoPapel': titulo,
    ...variaveis({
      primaria: semPrimaria
        ? CARVAO
        : ateLer(cadastro.primaria, PAPEL_CLARO, PRETO, 1.4),
      secundaria: ateLer(
        mistura(cadastro.secundaria, BRANCO, 0.36),
        BRANCO,
        PRETO,
        1.32
      ),
      terciaria: ateLer(cadastro.terciaria, PAPEL_CLARO, PRETO, 1.24),
      titulo,
    }),
  };
}

/** Grupos e produtos se revezam nestes tons */
const QUANTOS_TONS = 4;

/**
 * A paleta da inscrição, do pagamento e da loja, que ficam nos papéis do
 * sistema. São as três cores do evento e a mistura das duas primeiras, cada
 * uma em quatro usos: `--p` cheia (fundos), `--q` o texto sobre ela, `--c`
 * contornos e `--t` textos. Cada grupo ou produto escolhe o dele com `tom`.
 */
export function coresDaInscricao(paleta: Paleta | undefined, escuro: boolean) {
  const { primaria, secundaria, terciaria } = asTresCores(paleta);
  const papel = escuro ? CORES.escuro.papel : BRANCO;
  const para = escuro ? BRANCO : PRETO;
  const naCapa = coresNaCapa(paleta);

  const tons: Record<string, string> = {};
  [primaria, secundaria, terciaria, mistura(primaria, secundaria, 0.5)].forEach(
    (cor, i) => {
      const cheia = escuro ? ateLer(cor, papel, BRANCO, 1.9) : cor;
      tons[`--p${i}`] = cheia;
      tons[`--q${i}`] = textoSobre(cheia);
      tons[`--c${i}`] = ateLer(cor, papel, para, 3.1);
      tons[`--t${i}`] = ateLer(cor, papel, para, 5.4);
    }
  );

  return {
    ...tons,
    '--fundo': naCapa['--fundo'],
    '--tituloNaCapa': naCapa['--titulo'],
  };
}

/** O tom do grupo ou do produto nessa posição, para `coresDaInscricao` */
export const tom = (posicao: number) => {
  const i = posicao % QUANTOS_TONS;
  return {
    '--p': `var(--p${i})`,
    '--q': `var(--q${i})`,
    '--c': `var(--c${i})`,
    '--t': `var(--t${i})`,
  };
};
