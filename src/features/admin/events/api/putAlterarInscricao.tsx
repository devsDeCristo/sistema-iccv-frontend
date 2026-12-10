import { MutationOptions, useMutation } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';

type PutAlterarInscricaoProps = {
  idUser: string;
  idEvent: string;
  /**
   * Todas as regras com que a pessoa fica no evento, uma por grupo. A que sai
   * da lista sai da inscrição, e a que entra é inscrita; o pagamento segue
   * com a pessoa (ver `updateUserFromEvent` no servidor).
   */
  roleRegistrationId: string[];
};

/** Quartos e transportes restritos ao grupo antigo de que a pessoa saiu. */
type AlterarInscricaoResposta = {
  saiuDosQuartos: string[];
  saiuDosTransportes: string[];
};

const putAlterarInscricao = ({
  idUser,
  idEvent,
  roleRegistrationId,
}: PutAlterarInscricaoProps) =>
  apiClient
    .put<AlterarInscricaoResposta>(`/events/${idEvent}/users/${idUser}`, { roleRegistrationId })
    .then((response) =>
      handleResponseSuccess(response.data, 'Inscrição alterada.')()
    )
    .catch(handleResponseThrowError());

type PutAlterarInscricaoData = Awaited<ReturnType<typeof putAlterarInscricao>>;

export const usePutAlterarInscricao = ({
  onSuccess,
  ...options
}: MutationOptions<
  PutAlterarInscricaoData,
  unknown,
  PutAlterarInscricaoProps
> = {}) => {
  return useMutation({
    mutationFn: putAlterarInscricao,
    onSuccess: (...args) => {
      onSuccess?.(...args);
    },
    ...options,
  });
};
