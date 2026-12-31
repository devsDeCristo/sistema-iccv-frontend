import type { Figura } from '../../../../components/coroa/figuras';

export type Cor = [number, number, number];

export type Frase = {
  antes: string;
  /** A palavra em destaque, na letra itálica */
  forte: string;
  depois?: string;
  cor: 'dourado' | 'coral' | 'lilas';
};

// a mesma nas duas figuras: assim ela não se reescreve quando uma vira a outra
const CODIGO_POR_EMAIL: Frase = {
  antes: 'Seu',
  forte: 'código',
  depois: 'chega por e-mail.',
  cor: 'coral',
};
const LUGAR_PARA_TODOS: Frase = {
  antes: 'Perto ou longe, tem',
  forte: 'lugar',
  depois: 'aqui.',
  cor: 'dourado',
};

/**
 * A frase de cada figura; a página pode trocar a de uma (`frase`, na cena). Sem
 * frase própria, a figura fica com a que já está na tela.
 */
export const FRASES: Partial<Record<Figura, Frase>> = {
  purim: {
    antes: 'Para um',
    forte: 'tempo',
    depois: 'como este.',
    cor: 'dourado',
  },
  igreja: {
    antes: 'A vida da',
    forte: 'igreja',
    depois: 'em um só lugar.',
    cor: 'dourado',
  },
  eventos: {
    antes: 'Os próximos',
    forte: 'encontros,',
    depois: 'sempre à mão.',
    cor: 'coral',
  },
  ingresso: {
    antes: 'Sua inscrição e seu',
    forte: 'ingresso,',
    depois: 'juntos.',
    cor: 'lilas',
  },
  financeiro: {
    antes: 'Entradas e saídas, sempre',
    forte: 'em dia.',
    cor: 'dourado',
  },
  comunidade: { antes: 'Gente que caminha', forte: 'junto.', cor: 'coral' },
  pessoa: {
    antes: 'Que bom ter',
    forte: 'você',
    depois: 'aqui.',
    cor: 'dourado',
  },
  fechado: { antes: 'Seu acesso', forte: 'protegido.', cor: 'lilas' },
  chave: {
    antes: 'Acontece. Vamos',
    forte: 'resolver',
    depois: 'juntos.',
    cor: 'dourado',
  },
  carta: CODIGO_POR_EMAIL,
  cartaAberta: CODIGO_POR_EMAIL,
  cracha: {
    antes: 'Queremos',
    forte: 'conhecer',
    depois: 'você.',
    cor: 'dourado',
  },
  celular: {
    antes: 'Para o recado',
    forte: 'chegar',
    depois: 'até você.',
    cor: 'coral',
  },
  pino: LUGAR_PARA_TODOS,
  casa: LUGAR_PARA_TODOS,
  saude: { antes: 'Cuidar também é', forte: 'amar.', cor: 'coral' },
};

/** A cor das três peças menores no tema escuro */
export const PAPEL_RGB: Cor = [245, 240, 231];
const AMEIXA: Cor = [75, 31, 92];

/** No tema claro o papel sumiria no fundo: fora das outras peças, a cor muda */
export const DETALHES_NO_CLARO: Partial<Record<Figura, [Cor, Cor, Cor]>> = {
  igreja: [PAPEL_RGB, AMEIXA, AMEIXA],
  eventos: [AMEIXA, AMEIXA, PAPEL_RGB],
  financeiro: [
    [222, 146, 32],
    [237, 170, 59],
    [222, 146, 32],
  ],
  comunidade: [
    [158, 124, 214],
    [222, 146, 32],
    [214, 84, 52],
  ],
};
