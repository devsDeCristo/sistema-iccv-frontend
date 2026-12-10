import { MutationOptions, useMutation } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../../utils/service';

type PostRegisterUserInEventProps = {
  eventId: string;
  userId: string;
  data: {
    roleId: string[];
    /** só quando o evento tem termo: o servidor recusa a inscrição sem isto */
    acceptedTerms?: boolean;
  };
  /**
   * Sem os avisos de sucesso e erro: o painel inscreve várias pessoas de uma
   * vez e mostra o resultado de cada uma na própria lista.
   */
  semAvisos?: boolean;
};

const postRegisterUserInEvent = ({
  data,
  eventId,
  userId,
  semAvisos = false,
}: PostRegisterUserInEventProps) =>
  apiClient
    .post<boolean>(`/events/${eventId}/users/${userId}`, {
      roleRegistrationId: data.roleId,
      ...(data.acceptedTerms ? { acceptedTerms: true } : {}),
    })
    .then((response) => {
      handleResponseSuccess(
        response.data,
        'Inscrição realizada com sucesso!',
        !semAvisos
      )();
      return response.data;
    })
    .catch(handleResponseThrowError(undefined, !semAvisos));

type PostRegisterUserInEventData = Awaited<
  ReturnType<typeof postRegisterUserInEvent>
>;

export const usePostRegisterUserInEvent = ({
  onSuccess,
  ...options
}: MutationOptions<PostRegisterUserInEventData, unknown, any> = {}) => {
  return useMutation({
    mutationFn: postRegisterUserInEvent,
    onSuccess: (...args) => {
      onSuccess?.(...args);
    },
    ...options,
  });
};
