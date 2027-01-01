import { useMutation, useQuery } from 'react-query';
import { apiClient } from '../../config/lib/axios/api-client';
import { queryClient } from '../../config/lib/react-query/query-client';

const GET_AVISOS_STATUS = 'GET_AVISOS_STATUS';

interface StatusDosAvisos {
  contaCriadaEm: string;
  /** os identificadores dos avisos que a pessoa já fechou */
  vistos: string[];
}

export const useStatusDosAvisos = (ligado: boolean) =>
  useQuery(
    [GET_AVISOS_STATUS],
    () =>
      apiClient
        .get<StatusDosAvisos>('/avisos/status')
        .then((resposta) => resposta.data),
    { enabled: ligado, staleTime: Infinity, retry: false }
  );

/**
 * Fecha na hora, sem esperar o servidor. Se a gravação falhar, o aviso volta
 * no próximo acesso: melhor repetir do que travar a tela de quem já leu.
 */
export const useMarcarAvisoVisto = () =>
  useMutation((aviso: string) => apiClient.post('/avisos/vistos', { aviso }), {
    retry: 2,
    onMutate: (aviso) => {
      queryClient.setQueryData<StatusDosAvisos | undefined>(
        [GET_AVISOS_STATUS],
        (atual) => atual && { ...atual, vistos: [...atual.vistos, aviso] }
      );
    },
  });
