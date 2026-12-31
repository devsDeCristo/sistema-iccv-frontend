import { useQuery } from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';
import { EventDetails } from '../../admin/events/types';

const EVENTO_PUBLICO = 'EVENTO_PUBLICO';

const getEventoPublico = (id: string) =>
  apiClient
    .get<EventDetails>(`/public/events/${encodeURIComponent(id)}`)
    .then((resposta) => resposta.data);

/**
 * O evento para quem não tem sessão: a versão recortada do servidor, sem o
 * link dos grupos e só com o que a página mostra.
 */
export const useEventoPublico = (id: string, ligado: boolean) =>
  useQuery([EVENTO_PUBLICO, id], () => getEventoPublico(id), {
    enabled: !!id && ligado,
    retry: false,
  });
