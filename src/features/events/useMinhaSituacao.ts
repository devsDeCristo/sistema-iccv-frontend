import { useMemo } from 'react';
import { useGetGroupsByUser } from '../admin/events/api/getGroupsByUser';
import { PayLoadGroup } from '../admin/events/types';

/**
 * Em quais eventos quem está logado já entrou, pelo id do evento — o cartaz diz
 * isso na cara, para ninguém tentar se inscrever duas vezes.
 */
export function useMinhaSituacao() {
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  const { data } = useGetGroupsByUser({ userId }, { enabled: !!userId });

  return useMemo(() => {
    const { present = [], waitlist = [] } = (data ?? {}) as PayLoadGroup;
    // inscrito ganha da lista de espera: quem tem as duas coisas já está dentro
    return new Map<string, 'inscrito' | 'espera'>([
      ...waitlist.map((grupo) => [grupo.eventId, 'espera'] as const),
      ...present.map((grupo) => [grupo.eventId, 'inscrito'] as const),
    ]);
  }, [data]);
}
