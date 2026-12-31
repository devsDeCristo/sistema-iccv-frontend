import { useMemo } from 'react';
import { useGetEvents } from '../admin/events/api/getEvents';
import { Event } from '../admin/events/types';
import { useGetPayments } from '../myRegisters/api/getPaymentByUser';
import type { InscricaoNoEvento } from '../myRegisters/types';
import { filtrarPorIgreja, jaAcabou, TODAS_AS_IGREJAS } from './utils';

export type MeuIngresso = { inscricao: InscricaoNoEvento; event: Event };

/**
 * Os ingressos ativos de quem está logado: só dos eventos que ainda vão
 * acontecer ou estão acontecendo, do mais próximo ao mais distante. O histórico
 * continua em Minhas Inscrições.
 *
 * A inscrição não traz a data do evento; ela sai do catálogo que a página já
 * carrega (mesma consulta, em cache). Evento fora do catálogo fica de fora: sem
 * data não dá para saber se já passou.
 */
export function useMeusIngressos(igrejaId: string = TODAS_AS_IGREJAS) {
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  const { data: inscricoes, isLoading: carregandoInscricoes } = useGetPayments(
    { userId },
    { enabled: !!userId }
  );
  const { data: catalogo, isLoading: carregandoEventos } = useGetEvents({});

  const ingressos = useMemo(() => {
    // o mesmo filtro de igreja do catálogo: ingresso de outra igreja sai junto
    const eventos = new Map(
      filtrarPorIgreja(
        Array.isArray(catalogo) ? (catalogo as Event[]) : [],
        igrejaId
      ).map((event) => [event.id, event])
    );
    return ((inscricoes ?? []) as InscricaoNoEvento[])
      .map((inscricao) => ({
        inscricao,
        event: eventos.get(inscricao.eventId),
      }))
      .filter(
        (item): item is MeuIngresso => !!item.event && !jaAcabou(item.event)
      )
      .sort(
        (a, b) =>
          new Date(a.event.startDate).getTime() -
          new Date(b.event.startDate).getTime()
      );
  }, [inscricoes, catalogo, igrejaId]);

  return {
    ingressos,
    /** a pessoa já se inscreveu em alguma coisa, mesmo que tenha passado */
    temHistorico: ((inscricoes ?? []) as InscricaoNoEvento[]).length > 0,
    carregando: carregandoEventos || (!!userId && carregandoInscricoes),
  };
}
