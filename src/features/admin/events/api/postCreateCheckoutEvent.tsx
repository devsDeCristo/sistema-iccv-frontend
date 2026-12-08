import { AxiosError } from 'axios';
import { MutationOptions, useMutation } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { GET_PAYMENTS_USER } from '../../../myRegisters/constants';
import {
  EscolhaDePagamento,
  FormaDePagamento,
  fecharAbaReservada,
} from '../../../events/components/escolhaDaForma';

type PostCreateCheckoutEventProps = {
  eventId: string;
  userId: string;
  /**
   * `roleId`: ingressos, pela regra de inscrição. `paymentIds`: compras
   * avulsas de produto, que não têm regra.
   */
  data: { roleId?: string[]; paymentIds?: string[] };
  /**
   * Quem pergunta a forma de pagamento, quando o servidor pede — sempre a
   * mesma tela (`OpcoesDaForma`): como etapa do modal de Minhas Inscrições,
   * ou pelo `useEscolhaDaForma` na inscrição e na loja. Obrigatório para não
   * voltar a existir uma segunda versão da pergunta.
   */
  escolher: (escolha: EscolhaDePagamento) => Promise<FormaDePagamento | null>;
};

/**
 * Igreja que não recebe pelo site devolve 503 — módulo desligado ou sem
 * gateway ativo. Não é erro: é como aquela igreja funciona, e o valor se
 * acerta com a organização.
 *
 * Por isso o toast vermelho não sai nesse caso. Quem chamou mostra o aviso em
 * modal, com a frase certa para a tela em que a pessoa está.
 */
const NAO_RECEBE_ONLINE = 503;

const ehPagamentoForaDoSite = (erro: unknown) =>
  (erro as AxiosError)?.response?.status === NAO_RECEBE_ONLINE;

/**
 * `link` é para onde o inscrito vai: a página do gateway ou, no Pix do PayPal,
 * a nossa tela do QR. `choice` vem no lugar dele quando o gateway pede que a
 * forma de pagamento seja escolhida antes.
 */
type RespostaDoCheckout = {
  message: string;
  link?: string;
  choice?: EscolhaDePagamento;
  /** desconto de 100%: o servidor quitou sem abrir cobrança, e não há link */
  paid?: boolean;
};

/** A pessoa fechou a pergunta da forma de pagamento sem escolher */
export class EscolhaCancelada extends Error {}

const criarCheckout = (
  { data, eventId, userId }: PostCreateCheckoutEventProps,
  method?: FormaDePagamento
) =>
  apiClient
    .post<RespostaDoCheckout>(`/events/${eventId}/users/${userId}/payments`, {
      roleRegistrationId: data.roleId ?? [],
      paymentIds: data.paymentIds ?? [],
      ...(method ? { method } : {}),
    })
    .then((response) => response.data);

/**
 * A pergunta da forma de pagamento mora aqui, e não em cada tela, porque três
 * lugares abrem checkout (a inscrição, a loja e Minhas Inscrições) e nenhum
 * deles sabe qual gateway a igreja usa. Quem sabe é o servidor: ele responde
 * `choice` quando é preciso escolher, a pergunta é feita e a chamada se repete
 * com a resposta. Nos gateways sem escolha vem o `link` direto, como sempre.
 */
const postCreateCheckoutEvent = async (props: PostCreateCheckoutEventProps) => {
  try {
    let resposta = await criarCheckout(props);

    if (resposta.choice) {
      const forma = await props.escolher(resposta.choice);
      if (!forma) throw new EscolhaCancelada();

      resposta = await criarCheckout(props, forma);
    }

    return handleResponseSuccess(
      resposta,
      resposta.paid
        ? 'Desconto de 100%: inscrição quitada, não há nada a pagar.'
        : 'Sala de pagamento criada com sucesso!'
    )();
  } catch (error) {
    // a aba reservada no clique da forma não tem para onde ir
    fecharAbaReservada();

    // Desistir da pergunta não é falha: sem toast vermelho. Quem chamou trata
    // como qualquer pagamento que ficou para depois.
    if (error instanceof EscolhaCancelada) throw error;

    return handleResponseThrowError(
      undefined,
      !ehPagamentoForaDoSite(error)
    )(error as AxiosError<any>);
  }
};

type PostCreateCheckoutEventData = Awaited<
  ReturnType<typeof postCreateCheckoutEvent>
>;

export { ehPagamentoForaDoSite };

export const usePostCreateCheckoutEvent = ({
  onSuccess,
  onError,
  ...options
}: MutationOptions<PostCreateCheckoutEventData, unknown, any> = {}) => {
  return useMutation({
    mutationFn: postCreateCheckoutEvent,
    onSuccess: (...args) => {
      // quitado pelo desconto: Minhas Inscrições já mostra como pago
      if (args[0]?.paid) queryClient.invalidateQueries(GET_PAYMENTS_USER);
      onSuccess?.(...args);
    },
    // a recusa mais comum ("atualize a página") vem de o servidor ter achado o
    // pagamento já feito e gravado: a lista se atualiza sozinha
    onError: (...args) => {
      queryClient.invalidateQueries(GET_PAYMENTS_USER);
      onError?.(...args);
    },
    ...options,
  });
};
