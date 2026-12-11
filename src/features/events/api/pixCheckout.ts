import {
  MutationOptions,
  UseQueryOptions,
  useMutation,
  useQuery,
} from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';
import { queryClient } from '../../../config/lib/react-query/query-client';
import { handleResponseThrowError } from '../../../utils/service';
import { PaymentProviderKey } from '../../settings/payments/types';

const GET_PIX_CHECKOUT = 'GET_PIX_CHECKOUT';

interface PixCheckoutParams {
  eventId: string;
  userId: string;
  referenceId: string;
}

/** O que a tela do QR mostra, como o backend devolve */
export interface PixCheckout {
  provider: PaymentProviderKey;
  providerLabel: string;
  eventName: string;
  amountCents: number | null;
  /** quanto do valor é taxa de serviço repassada pela igreja (0 sem repasse) */
  serviceFeeCents?: number;
  /** O copia e cola — o QR é desenhado a partir do mesmo texto */
  code: string;
  expiresAt: string;
  status: string;
  /** `false` quando um pagamento novo tomou o lugar deste */
  active: boolean;
  /** Pix estático da igreja: nenhum gateway confirma, a baixa é manual */
  manual?: boolean;
  /**
   * Pix estático: para quem mandar o comprovante — os tesoureiros(as) do
   * evento, ou os admins dele quando não há tesoureiro
   */
  comprovantePara?: { nome: string; celular: string }[];
  /**
   * Inscrição só com pagamento, no Pix estático: é o comprovante anexado aqui
   * que conclui a inscrição
   */
  receiptRequired?: boolean;
  /** O comprovante já foi anexado (a organização ainda confere) */
  receiptSent?: boolean;
  /**
   * Pagou, mas a vaga ou o estoque acabou enquanto pagava: a inscrição não
   * saiu, e o valor foi (ou vai ser) devolvido
   */
  notIncluded?: boolean;
}

const rota = ({ eventId, userId, referenceId }: PixCheckoutParams) =>
  `/events/${eventId}/users/${userId}/payments/pix/${referenceId}`;

/**
 * Sem toast de erro: a tela consulta isto a cada poucos segundos, e uma falha
 * de rede viraria uma pilha de avisos vermelhos. O 404 tem tela própria.
 */
const getPixCheckout = (params: PixCheckoutParams) =>
  apiClient.get<PixCheckout>(rota(params)).then((response) => response.data);

export const useGetPixCheckout = (
  params: PixCheckoutParams,
  options: Omit<
    UseQueryOptions<PixCheckout, unknown, PixCheckout>,
    'queryKey' | 'queryFn'
  > = {}
) =>
  useQuery([GET_PIX_CHECKOUT, params], () => getPixCheckout(params), options);

/** "Já paguei": o servidor pergunta ao gateway agora e devolve a tela atualizada */
const postConferirPix = (params: PixCheckoutParams) =>
  apiClient
    .post<PixCheckout>(`${rota(params)}/check`)
    .then((response) => {
      queryClient.setQueryData([GET_PIX_CHECKOUT, params], response.data);
      return response.data;
    })
    .catch(handleResponseThrowError());

export const usePostConferirPix = (
  options: MutationOptions<PixCheckout, unknown, PixCheckoutParams> = {}
) => useMutation({ mutationFn: postConferirPix, ...options });

/**
 * Anexa o comprovante do Pix estático (inscrição só com pagamento): a
 * inscrição é confirmada na hora, como "pago – ação necessária", e a
 * organização confere depois. Devolve a tela atualizada.
 */
const postComprovantePix = ({
  arquivo,
  ...params
}: PixCheckoutParams & { arquivo: File }) => {
  const formData = new FormData();
  formData.append('receiptFile', arquivo);

  return apiClient
    .post<PixCheckout>(`${rota(params)}/receipt`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((response) => {
      queryClient.setQueryData([GET_PIX_CHECKOUT, params], response.data);
      return response.data;
    })
    .catch(handleResponseThrowError());
};

export const usePostComprovantePix = (
  options: MutationOptions<
    PixCheckout,
    unknown,
    PixCheckoutParams & { arquivo: File }
  > = {}
) => useMutation({ mutationFn: postComprovantePix, ...options });
