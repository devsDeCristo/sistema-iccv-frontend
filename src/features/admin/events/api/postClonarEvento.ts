import { useMutation } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { GET_EVENTS } from '../constants';

/**
 * Evento novo com as configurações de outro (`POST /events/:id/clonar`):
 * nasce inativo, sem inscrições nem pagamentos.
 */
export const usePostClonarEvento = () =>
  useMutation({
    mutationFn: ({
      eventId,
      ...dados
    }: {
      eventId: string;
      name: string;
      startDate: string;
      endDate: string;
    }) =>
      apiClient
        .post<{ id: string }>(`/events/${eventId}/clonar`, dados)
        .then((resposta) => resposta.data),
    onSuccess: () => queryClient.invalidateQueries(GET_EVENTS),
  });
