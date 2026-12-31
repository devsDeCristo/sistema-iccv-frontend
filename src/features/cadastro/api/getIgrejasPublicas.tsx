import { useQuery } from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';

const getIgrejasPublicas = () =>
  apiClient
    .get<{ id: string; name: string }[]>('/public/churches')
    .then((response) => response.data);

/** As igrejas do sistema; lista pública, porque o cadastro é antes da conta */
export const useGetIgrejasPublicas = () =>
  useQuery(['IGREJAS_PUBLICAS'], getIgrejasPublicas, {
    staleTime: 5 * 60_000,
  });
