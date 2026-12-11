import { useQuery } from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';

/**
 * Inscrição só com pagamento: em que pé está o pagamento feito em outra aba.
 * `NOT_INCLUDED` é pago sem vaga (estornado, ou a organização devolve);
 * `DECLINED` ainda pode virar pago, com outro cartão na aba do pagamento.
 */
export interface SituacaoDoPagamento {
  state: 'WAITING' | 'DECLINED' | 'CONFIRMED' | 'NOT_INCLUDED' | 'CANCELED';
  refunded: boolean;
}

/**
 * Consulta de 10 em 10 segundos enquanto `paymentId` vier, e cada consulta
 * pergunta ao gateway (o servidor segura a mais de uma pergunta a cada 9 s).
 * Sem toast: falha de rede viraria uma pilha de avisos, e a próxima consulta
 * tenta de novo.
 */
export const useAcompanharPagamento = (
  eventId?: string,
  userId?: string,
  paymentId?: string | null
) =>
  useQuery(
    ['ACOMPANHAR_PAGAMENTO', eventId, userId, paymentId],
    async () =>
      (
        await apiClient.post<SituacaoDoPagamento>(
          `/events/${eventId}/users/${userId}/payments/${paymentId}/follow`
        )
      ).data,
    {
      enabled: !!eventId && !!userId && !!paymentId,
      refetchInterval: 10000,
      refetchIntervalInBackground: true,
      retry: false,
    }
  );
