import { SituacaoDoPagamento } from '../api/acompanharPagamento';

/**
 * O pagamento em andamento, para a página do evento: o gateway devolve quem
 * pagou para lá, na aba do pagamento, e a confirmação tem de aparecer onde a
 * pessoa está. Só ids, de quem pagou, e vale por 2 horas (a aba fechada no
 * meio não deixa a página do evento esperando para sempre). Sai no "Sair"
 * (`SESSION_KEYS`).
 */
export const CHAVE_DO_PAGAMENTO = 'pagamentoEmAndamento';
const VALIDADE_DO_PAGAMENTO = 2 * 60 * 60 * 1000;

interface Anotacao {
  eventId: string;
  paymentId: string;
  userId: string;
  em: number;
}

const anotacao = (): Anotacao | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_DO_PAGAMENTO) ?? '');
  } catch {
    return null;
  }
};

export const lembrarPagamentoEmAndamento = (
  eventId: string,
  paymentId: string,
  userId: string
) =>
  localStorage.setItem(
    CHAVE_DO_PAGAMENTO,
    JSON.stringify({ eventId, paymentId, userId, em: Date.now() })
  );

/**
 * Só a anotação deste pagamento: a aba de uma tentativa antiga, que termina
 * cancelada, não apaga a da tentativa nova feita em outra aba
 */
export const esquecerPagamentoEmAndamento = (paymentId: string) => {
  if (anotacao()?.paymentId === paymentId) {
    localStorage.removeItem(CHAVE_DO_PAGAMENTO);
  }
};

/** o id da cobrança em andamento neste evento, desta pessoa, se houver */
export const pagamentoEmAndamento = (
  eventId: string,
  userId: string
): string | null => {
  const anotado = anotacao();
  return anotado?.eventId === eventId &&
    anotado.userId === userId &&
    Date.now() - anotado.em < VALIDADE_DO_PAGAMENTO
    ? anotado.paymentId
    : null;
};

/**
 * O resultado do pagamento, o mesmo na tela da inscrição e na página do
 * evento (para onde o gateway devolve quem pagou).
 */
export const avisarResultadoDoPagamento = async ({
  state,
  refunded,
}: SituacaoDoPagamento) => {
  const { default: Swal } = await import('sweetalert2');
  if (state === 'CONFIRMED') {
    return Swal.fire({
      title: 'Inscrição confirmada!',
      text: 'O pagamento foi aprovado e a sua vaga está garantida. Você também recebe a confirmação por e-mail.',
      icon: 'success',
      confirmButtonText: 'OK',
    });
  }
  if (state === 'NOT_INCLUDED') {
    return Swal.fire({
      title: 'Inscrição não concluída',
      text: refunded
        ? 'As vagas acabaram enquanto você pagava. O valor foi estornado e você recebe os detalhes por e-mail.'
        : // o estorno pode estar saindo neste instante: não afirmar quem devolve
          'As vagas acabaram enquanto você pagava. O valor será devolvido, e você recebe os detalhes por e-mail.',
      icon: 'error',
      confirmButtonText: 'OK',
    });
  }
  return Swal.fire({
    title: 'Pagamento não concluído',
    text: 'Este pagamento não vale mais, e a inscrição não foi feita. Você pode se inscrever de novo quando quiser.',
    icon: 'error',
    confirmButtonText: 'OK',
  });
};
