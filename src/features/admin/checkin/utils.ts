import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { EventDetails } from '../events/types';
import { periodoCurto } from '../events/utils/naLista';
import { CheckinParticipant, CheckinStats } from './types';

/** Os grupos que aparecem nas inscrições do evento, em ordem alfabética. */
export function gruposDosInscritos(inscritos: CheckinParticipant[]) {
  const grupos = new Set(inscritos.flatMap((inscrito) => inscrito.groups));

  return Array.from(grupos).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/**
 * Um evento reúne quem vem participar e as equipes que vêm trabalhar, e cada
 * posto costuma atender um grupo por vez. Só recorta o que a tela mostra; sem
 * grupo, o evento inteiro.
 */
export function filtrarPorGrupo(
  inscritos: CheckinParticipant[],
  grupo: string
) {
  if (!grupo) return inscritos;

  return inscritos.filter((inscrito) => inscrito.groups.includes(grupo));
}

/** Os mesmos contadores do endpoint de stats, só que do recorte em tela. */
export function contarCheckin(inscritos: CheckinParticipant[]): CheckinStats {
  const contar = (status: CheckinParticipant['status']) =>
    inscritos.filter((inscrito) => inscrito.status === status).length;

  return {
    total: inscritos.length,
    pending: contar('PENDING'),
    queued: contar('QUEUED'),
    inProgress: contar('IN_PROGRESS'),
    done: contar('DONE'),
  };
}

/** "Sexta, dia 1 de 3" durante o evento; fora dele, o período */
export function quandoDoEvento(
  evento: Pick<EventDetails, 'startDate' | 'endDate'>
) {
  const hoje = dayjs().startOf('day');
  const inicio = dayjs(evento.startDate).startOf('day');
  const dia = hoje.diff(inicio, 'day') + 1;
  const total = dayjs(evento.endDate).startOf('day').diff(inicio, 'day') + 1;
  if (dia < 1 || dia > total) return periodoCurto(evento);

  const semana = hoje.locale('pt-br').format('dddd').replace('-feira', '');
  return `${semana[0].toUpperCase()}${semana.slice(1)}, dia ${dia} de ${total}`;
}

/** "Louvor (líder), Cozinha" */
export const equipesEmTexto = ({ teams }: CheckinParticipant) =>
  teams
    .map(({ name, role }) => `${name}${role === 'LEADER' ? ' (líder)' : ''}`)
    .join(', ');
