import { useMemo } from 'react';
import dayjs from 'dayjs';
import { useGetNewsCalendar } from './api/getNewsCalendar';
import { NewsCalendar } from './types';

/** Um disparo no calendário: feito (histórico) ou agendado (por vir) */
export type Disparo =
  | ({ tipo: 'feito' } & NewsCalendar['feitos'][number])
  | ({ tipo: 'agendado' } & NewsCalendar['agendados'][number]);

export const chaveDoDia = (data: Date | string) =>
  dayjs(data).format('YYYY-MM-DD');

const NENHUM: Disparo[] = [];

/** Os disparos do mês, por dia: o calendário mostra, e a lista acende os do dia */
export function useDisparos(mes: Date, churchId: string) {
  const { data, isLoading } = useGetNewsCalendar(
    mes,
    dayjs(mes).add(1, 'month').toDate(),
    churchId
  );

  const porDia = useMemo(() => {
    const mapa = new Map<string, Disparo[]>();
    const todos: Disparo[] = [
      ...(data?.feitos ?? []).map((d) => ({ ...d, tipo: 'feito' as const })),
      ...(data?.agendados ?? []).map((d) => ({
        ...d,
        tipo: 'agendado' as const,
      })),
    ];

    todos
      .sort((a, b) => dayjs(a.at).valueOf() - dayjs(b.at).valueOf())
      .forEach((disparo) => {
        const chave = chaveDoDia(disparo.at);
        mapa.set(chave, [...(mapa.get(chave) ?? []), disparo]);
      });

    return mapa;
  }, [data]);

  return {
    porDia,
    doDia: (dia: Date) => porDia.get(chaveDoDia(dia)) ?? NENHUM,
    isLoading,
  };
}
