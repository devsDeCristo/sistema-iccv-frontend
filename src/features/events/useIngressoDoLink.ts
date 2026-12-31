import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { estadoDoGrupo } from '../admin/events/groups';
import { EventDetails, PayLoadGroup } from '../admin/events/types';

/**
 * O `?ingresso=<id do grupo>` que a página do evento manda quando a pessoa
 * clica num ingresso: ele já vem escolhido. Só vale uma vez, para um grupo
 * aberto em que ela ainda não está; fora disso a inscrição abre em branco.
 *
 * @param grupos os da pessoa; `undefined` enquanto não chegaram
 */
export function useIngressoDoLink(
  event: EventDetails | undefined,
  grupos: PayLoadGroup | undefined,
  onEscolher: (idDoGrupo: string) => void
) {
  const [busca] = useSearchParams();
  const pedido = busca.get('ingresso');
  const feito = useRef(false);

  useEffect(() => {
    if (feito.current || !pedido || !event || !grupos) return;
    feito.current = true;

    const grupo = event.groupRoles?.find(({ id }) => id === pedido);
    const jaEstaNele = [
      ...(grupos.present ?? []),
      ...(grupos.waitlist ?? []),
    ].some(({ id }) => id === pedido);
    const aberto =
      !!grupo && estadoDoGrupo(grupo, Date.now(), event.endDate) === 'aberto';
    if (aberto && !jaEstaNele) onEscolher(pedido);
  }, [pedido, event, grupos, onEscolher]);
}
