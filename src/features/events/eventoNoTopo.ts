import { EventDetails } from '../admin/events/types';
import { formatarPeriodo } from './utils';

/** O que a faixa e o ingresso mostram do evento; sem as datas, só o nome */
export type EventoNoTopo = Pick<EventDetails, 'name' | 'data'> & {
  startDate?: Date | string;
  endDate?: Date | string;
};

export const periodoDoEvento = (
  { startDate, endDate }: EventoNoTopo,
  comAno = false
) =>
  startDate && endDate ? formatarPeriodo(startDate, endDate, { comAno }) : '';
