import { MutationOptions, useMutation, useQuery } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';
import { GET_PAYMENTS_EVENT } from '../constants';

const GET_MANUAL_REFUNDS = 'GET_MANUAL_REFUNDS';

/**
 * Inscrição só com pagamento: pagou, mas a vaga ou o estoque acabou, e o
 * gateway não devolveu sozinho (Pix estático, InfinitePay, recusa). A
 * tesouraria devolve à mão e marca como estornado.
 */
export interface EstornoManual {
  id: string;
  amount: number;
  method: string;
  updatedAt: string;
  intentRole: { description: string; group: { name: string } | null } | null;
  productItems: {
    quantity: number;
    unitPrice: number;
    variant: { name: string; product: { name: string } };
  }[];
  user: {
    id: string;
    fullName: string;
    email: string;
    cpf: string | null;
  } | null;
}

export const useGetManualRefunds = (eventId: string) =>
  useQuery([GET_MANUAL_REFUNDS, eventId], () =>
    apiClient
      .get<EstornoManual[]>(`/events/${eventId}/payments/manual-refunds`)
      .then((response) => response.data)
  );

const atualizar = () => {
  queryClient.invalidateQueries(GET_MANUAL_REFUNDS);
  queryClient.invalidateQueries(GET_PAYMENTS_EVENT);
};

/** Estorno feito à mão: o pagamento vira estornado e sai da fila */
export const useMarcarEstornado = (
  options: MutationOptions<unknown, unknown, string> = {}
) =>
  useMutation({
    mutationFn: (paymentId: string) =>
      apiClient
        .patch(`/payments/${paymentId}/refund`)
        .then((response) => {
          handleResponseSuccess(response.data, 'Marcado como estornado')();
          return response.data;
        })
        .catch(handleResponseThrowError()),
    onSuccess: atualizar,
    ...options,
  });

/**
 * O comprovante do Pix estático conferido. Recusar desfaz a inscrição paga
 * por ele e libera a vaga.
 */
export const useRevisarComprovante = (
  options: MutationOptions<
    unknown,
    unknown,
    { paymentId: string; approved: boolean }
  > = {}
) =>
  useMutation({
    mutationFn: ({ paymentId, approved }) =>
      apiClient
        .patch<{ message: string }>(`/payments/${paymentId}/review`, {
          approved,
        })
        .then((response) => {
          handleResponseSuccess(response.data, response.data.message)();
          return response.data;
        })
        .catch(handleResponseThrowError()),
    onSuccess: atualizar,
    ...options,
  });
