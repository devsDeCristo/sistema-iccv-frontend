import { useMutation, useQuery } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';
import { formatCurrency } from '../../../../utils';
import { GET_PAYMENTS_USER } from '../../../myRegisters/constants';
import { GET_PAYMENTS_EVENT } from '../constants';

const GET_VOUCHERS = 'GET_VOUCHERS_DO_EVENTO';

export interface Voucher {
  id: string;
  code: string;
  /** um dos dois: percentual ou valor fixo em reais */
  discountPercent: number | null;
  discountAmount: number | null;
  status: 'AVAILABLE' | 'USED' | 'CANCELED';
  createdAt: string;
  createdBy: string | null;
  usedAt: string | null;
  usedBy: string | null;
  /** o ingresso que levou o desconto */
  ticket: string | null;
  canceledAt: string | null;
  /** tentativas de usar depois de usado ou cancelado */
  reuseAttempts: number;
  lastAttemptAt: string | null;
  lastAttemptBy: string | null;
}

const rota = (eventId: string) => `/events/${eventId}/vouchers`;

/** Os vouchers do evento — quem vê a aba Tesouraria */
export const useGetVouchers = (eventId: string, enabled: boolean) =>
  useQuery(
    [GET_VOUCHERS, eventId],
    () => apiClient.get<Voucher[]>(rota(eventId)).then((r) => r.data),
    { enabled: !!eventId && enabled }
  );

export const useGerarVouchers = (eventId: string) =>
  useMutation({
    mutationFn: (dados: {
      type: 'PERCENT' | 'AMOUNT';
      value: number;
      quantity: number;
    }) =>
      apiClient
        .post<string[]>(rota(eventId), dados)
        .then((r) =>
          handleResponseSuccess(
            r.data,
            r.data.length === 1
              ? 'Voucher gerado'
              : `${r.data.length} vouchers gerados`
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: () => queryClient.invalidateQueries(GET_VOUCHERS),
  });

export const useCancelarVoucher = (eventId: string) =>
  useMutation({
    mutationFn: (voucherId: string) =>
      apiClient
        .patch(`${rota(eventId)}/${voucherId}/cancel`)
        .then((r) => handleResponseSuccess(r.data, 'Voucher cancelado')())
        .catch(handleResponseThrowError()),
    onSuccess: () => queryClient.invalidateQueries(GET_VOUCHERS),
  });

export interface VoucherConferido {
  code: string;
  discountPercent: number | null;
  discountAmount: number | null;
}

/**
 * Confere o código sem gastar (o resumo da inscrição mostra o desconto antes
 * de a inscrição existir). Sem toast: a tela mostra o erro no próprio campo.
 */
export const conferirVoucher = (
  eventId: string,
  userId: string,
  code: string
) => {
  // como o servidor lê: maiúsculo, só letras e números ("abcd-2345" vale). Um
  // "..", cru na URL, mudaria o caminho e cairia em outra rota
  const codigo = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!codigo) {
    return Promise.reject({
      response: { data: { message: 'Voucher inválido para este evento' } },
    });
  }
  return apiClient
    .get<VoucherConferido>(
      `/events/${eventId}/users/${userId}/vouchers/${codigo}`
    )
    .then((r) => r.data);
};

/**
 * Gasta o voucher num ingresso. `paid`: o desconto zerou o que havia a pagar,
 * e o servidor já quitou — não há forma de pagamento a escolher.
 */
export const resgatarVoucher = (
  eventId: string,
  userId: string,
  dados: { code: string; roleRegistrationId: string }
) =>
  apiClient
    .post<{ discount: number; paid: boolean }>(
      `/events/${eventId}/users/${userId}/vouchers`,
      dados
    )
    .then((r) =>
      handleResponseSuccess(
        r.data,
        r.data.paid
          ? 'Voucher aplicado: inscrição quitada, não há nada a pagar.'
          : `Voucher aplicado: ${formatCurrency(r.data.discount)} de desconto`
      )()
    )
    .catch(handleResponseThrowError())
    .finally(() => {
      queryClient.invalidateQueries(GET_PAYMENTS_USER);
      queryClient.invalidateQueries(GET_PAYMENTS_EVENT);
      queryClient.invalidateQueries(GET_VOUCHERS);
    });

/** O inscrito aplica o código num ingresso dele; o valor muda na hora */
export const useAplicarVoucher = (eventId: string, userId: string) =>
  useMutation({
    mutationFn: (dados: { code: string; roleRegistrationId: string }) =>
      resgatarVoucher(eventId, userId, dados),
  });
