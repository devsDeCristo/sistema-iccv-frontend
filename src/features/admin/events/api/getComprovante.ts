import { useEffect, useState } from 'react';
import { useQuery } from 'react-query';
import { apiClient } from '../../../../config/lib/axios/api-client';

/**
 * O comprovante de um pagamento, como URL local (`blob:`) para a tela.
 *
 * O arquivo é privado no bucket e só sai pela API, com o token: não há mais
 * link público para pôr direto no `<img>`. A URL local vale enquanto a tela
 * está aberta e é liberada ao fechar.
 */
export function useComprovante(paymentId?: string | null) {
  const { data } = useQuery(
    ['COMPROVANTE', paymentId],
    () =>
      apiClient
        .get<Blob>(`/payments/${paymentId}/receipt`, { responseType: 'blob' })
        .then((resposta) => resposta.data),
    // comprovante trocado agora precisa aparecer ao reabrir o pagamento
    { enabled: !!paymentId, cacheTime: 0, retry: false }
  );

  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (!data) {
      setUrl(undefined);
      return undefined;
    }
    const local = URL.createObjectURL(data);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [data]);

  return url;
}
