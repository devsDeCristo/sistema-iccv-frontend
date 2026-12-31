import { DadosDoEvento, paymentsWithRoles, RegisteredRole } from './types';

/**
 * Status que não esperam mais nada de quem se inscreveu: pago, em análise (já
 * pagou, falta a confirmação) e estornado. É a mesma régua que o modal de
 * pagamentos usa para decidir o que ainda dá para levar ao checkout.
 *
 * Cancelado fica de fora: é o Pix ou o boleto que venceu sem pagar, e a API
 * aceita cobrar de novo. Contado como resolvido, o ingresso dizia "Tudo pago"
 * e escondia o botão Pagar de quem nunca pagou.
 */
export const STATUS_RESOLVIDOS = ['PAID', 'IN_ANALYSIS', 'REFUNDED'];

/**
 * Quantos pagamentos do evento ainda esperam a pessoa.
 *
 * Conta inscrição confirmada e compra de produto. Lista de espera fica de fora:
 * enquanto a vaga não sai não há o que pagar.
 *
 * A conta não olha o módulo de pagamento da igreja: a dívida existe do mesmo
 * jeito onde a cobrança é feita fora do sistema, e o cartão precisa dizer isso.
 * Quem olha o módulo é quem oferece o caminho de pagar — o botão de checkout.
 */
export function pagamentosEmAberto(evento?: paymentsWithRoles | null): number {
  return [
    ...(evento?.registeredRoles ?? []).map((papel) => papel.paymentStatus),
    ...(evento?.productPurchases ?? []).map((compra) => compra.status),
  ].filter((status) => !STATUS_RESOLVIDOS.includes(status ?? '')).length;
}

/**
 * Quanto falta pagar no evento, somando os mesmos pagamentos que
 * `pagamentosEmAberto` conta. A inscrição vale o que foi cobrado (`amount`,
 * com produtos e desconto); sem pagamento ainda, o preço do ingresso.
 */
export function valorEmAberto(evento?: paymentsWithRoles | null): number {
  const emAberto = (status?: string | null) =>
    !STATUS_RESOLVIDOS.includes(status ?? '');
  return [
    ...(evento?.registeredRoles ?? [])
      .filter((papel) => emAberto(papel.paymentStatus))
      .map((papel) => papel.amount ?? papel.price),
    ...(evento?.productPurchases ?? [])
      .filter((compra) => emAberto(compra.status))
      .map((compra) => compra.amount),
  ].reduce((soma, valor) => soma + (Number(valor) || 0), 0);
}

/** Onde o evento acontece: o nome do lugar ou, sem ele, a cidade */
export const localDoEvento = (dados: DadosDoEvento = {}) =>
  dados.localName || [dados.city, dados.state].filter(Boolean).join(' · ');

/**
 * Os itens do modal de pagamento, a partir do evento como está agora: o modal
 * os recalcula a cada recarga, e o voucher aplicado ali (que muda o valor, ou
 * quita o ingresso) aparece na hora.
 */
export function itensDoPagamento(inscricao: paymentsWithRoles) {
  const ingresso =
    (tipo: 'REGISTERED' | 'WAITLIST') => (papel: RegisteredRole) => ({
      key: `inscricao:${papel.roleId}`,
      method: papel.paymentMethod || '',
      roleId: papel.roleId,
      tipo,
      status: papel.paymentStatus || 'WAITING',
      name: papel.description,
      groupName: papel.group,
      products: papel.products ?? [],
      // o cobrado de fato (com produtos e desconto); sem pagamento, o preço
      amount: papel.amount ?? papel.price,
      // o preço do ingresso sozinho, para a linha dele no detalhe
      price: papel.price,
    });

  return [
    ...inscricao.registeredRoles.map(ingresso('REGISTERED')),
    ...inscricao.waitlistRoles.map(ingresso('WAITLIST')),
    // compras de produto feitas depois da inscrição: cada uma é um pagamento
    // próprio, e vai para o checkout pelo id dele
    ...(inscricao.productPurchases ?? []).map((compra) => ({
      key: `compra:${compra.id}`,
      paymentId: compra.id,
      method: compra.method || '',
      tipo: 'REGISTERED' as const,
      status: compra.status || 'WAITING',
      name: compra.difference
        ? `Diferença da troca — ${compra.difference.description}`
        : 'Compra de produtos',
      groupName: compra.difference?.group ?? '',
      diferenca: !!compra.difference,
      products: compra.productItems,
      amount: compra.amount,
    })),
  ];
}
