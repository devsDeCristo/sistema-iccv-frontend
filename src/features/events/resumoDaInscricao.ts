import { VoucherConferido } from '../admin/events/api/vouchers';

/** Uma linha do resumo: o grupo escolhido e, quando já houver, o ingresso. */
export interface ItemDoResumo {
  grupoId: string;
  grupo: string;
  ingresso?: string;
  preco?: number;
}

/** Uma linha da sacola */
export interface ProdutoDoResumo {
  variantId: string;
  produto: string;
  variante: string;
  quantidade: number;
  /** preço unitário */
  preco: number;
}

/** O voucher vai no primeiro ingresso pago, o mesmo que a tela gasta depois */
export const ingressoDoVoucher = (itens: ItemDoResumo[]) =>
  itens.find((item) => (item.preco ?? 0) > 0);

/**
 * O desconto do voucher em reais, pela conta do servidor: vale para o primeiro
 * ingresso pago; percentual arredondado no centavo, valor fixo até o preço do
 * ingresso. Produtos não levam desconto.
 */
export function descontoDoVoucher(
  itens: ItemDoResumo[],
  voucher?: VoucherConferido | null
) {
  const ingresso = ingressoDoVoucher(itens);
  if (!voucher || !ingresso) return 0;
  return voucher.discountPercent != null
    ? Math.round(ingresso.preco! * voucher.discountPercent) / 100
    : Math.min(voucher.discountAmount ?? 0, ingresso.preco!);
}

/** Ingressos e produtos somados, sem e com o voucher */
export function contaDaInscricao(
  itens: ItemDoResumo[],
  produtos: ProdutoDoResumo[],
  voucher?: VoucherConferido | null
) {
  const cheio =
    itens.reduce((soma, item) => soma + (item.preco ?? 0), 0) +
    produtos.reduce((soma, p) => soma + p.preco * p.quantidade, 0);
  const desconto = descontoDoVoucher(itens, voucher);
  return { cheio, desconto, total: Math.max(0, cheio - desconto) };
}
