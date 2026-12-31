import {
  QUANTIDADE_MAXIMA_POR_ITEM,
  temDisponivel,
} from '../admin/events/products';
import { EventProduct, EventProductVariant } from '../admin/events/types';

/** Quantas unidades da opção cabem num pedido: o limite do servidor ou o estoque */
export const maximoDaOpcao = ({ available }: EventProductVariant) =>
  Math.max(
    0,
    Math.min(
      QUANTIDADE_MAXIMA_POR_ITEM,
      available ?? QUANTIDADE_MAXIMA_POR_ITEM
    )
  );

export const estaEsgotado = ({ variants }: EventProduct) =>
  !variants.some(({ available }) => temDisponivel(available));

export const emUnidades = (quantas: number) =>
  `${quantas} ${quantas === 1 ? 'unidade' : 'unidades'}`;

export const emItens = (quantos: number) =>
  `${quantos} ${quantos === 1 ? 'item' : 'itens'} na sacola`;

/** Quantos restam somando as opções; sem limite de estoque, nulo */
export function quantosRestam({ variants }: EventProduct) {
  if (variants.some(({ available }) => available == null)) return null;
  return variants.reduce(
    (soma, { available }) => soma + Math.max(0, available ?? 0),
    0
  );
}
