/**
 * As cores do Purim, num lugar só. O tema (`myTheme`) é montado com elas; fora
 * dele, só usa daqui quem desenha algo que não segue o tema aberto (a faixa
 * escura, o degradê do menu).
 */

/** As peças da coroa, iguais nos dois temas */
export const COR_DA_MARCA = {
  lilas: '#BAA0E9',
  dourado: '#EDAA3B',
  laranja: '#F26B4A',
  ameixa: '#4B1F5C',
};

/** O fundo das faixas que são escuras nos dois temas */
export const CARVAO = '#15121E';
/** O texto claro, sobre o carvão */
export const PAPEL = '#F5F0E7';

/**
 * O botão principal: laranja da marca nos dois temas e em todo módulo. É a
 * única peça laranja de cada área, para a ação principal ser uma só.
 */
export const ACAO = {
  fundo: COR_DA_MARCA.laranja,
  fundoNoHover: '#F58467',
  texto: '#16141B',
};

/** O botão do que não volta atrás (excluir, tirar da igreja): igual nos dois temas */
export const PERIGO = {
  fundo: '#B3301F',
  fundoNoHover: '#962414',
  texto: '#FFFFFF',
};

type CoresDoModo = {
  fundo: string;
  papel: string;
  campo: string;
  hover: string;
  linha: string;
  borda: string;
  texto: string;
  textoSuave: string;
  textoApagado: string;
  destaque: string;
  destaqueVivo: string;
  neutro: string;
  certo: string;
  atencao: string;
  informacao: string;
  erro: string;
  /** O esqueleto de carregamento e as três cores da onda que passa por ele */
  esqueleto: string;
  onda: [string, string, string];
};

/** Contraste conferido contra `fundo` e `papel`: textos e avisos a 4,5:1 */
export const CORES: Record<'claro' | 'escuro', CoresDoModo> = {
  claro: {
    fundo: '#FBF9F6',
    papel: '#FFFFFF',
    campo: '#FFFFFF',
    hover: '#F3EEE8',
    linha: '#EBE4DE',
    borda: '#CBC0BD',
    texto: '#16131E',
    textoSuave: '#5C5563',
    textoApagado: '#756D7D',
    destaque: '#6B3A8C',
    destaqueVivo: '#8450B8',
    neutro: '#2B2438',
    certo: '#1F7460',
    atencao: '#8A4B00',
    informacao: '#1F5F9E',
    erro: '#B3301F',
    esqueleto: '#ECE5DD',
    onda: ['#D9CAF0 46%', '#F8E2B6 50%', '#FAD0C2 54%'],
  },
  escuro: {
    fundo: '#15121E',
    papel: '#211C2E',
    campo: '#1B1727',
    hover: '#2B253A',
    linha: '#3A3249',
    borda: '#4F4762',
    texto: '#F5F0E7',
    textoSuave: '#BAB3C1',
    textoApagado: '#968EA0',
    destaque: '#D3C0F4',
    destaqueVivo: '#BAA0E9',
    neutro: '#3A3249',
    certo: '#7FD8BD',
    atencao: '#F3C277',
    informacao: '#8CC4F5',
    erro: '#FFB0A0',
    esqueleto: '#2E273E',
    onda: ['#54478A 46%', '#7A6340 50%', '#7D4A3C 54%'],
  },
};

/**
 * O par roxo das faixas tingidas e dos botões em degradê (boas-vindas, próximo
 * evento): os dois tons leem texto branco por cima.
 */
export const ROXO_VIVO = CORES.claro.destaque;
export const VIOLETA_VIVO = CORES.claro.destaqueVivo;
