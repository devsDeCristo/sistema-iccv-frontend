import { Theme } from '@mui/material';
import {
  AirportShuttleOutlined,
  BedOutlined,
  GroupsOutlined,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { moduloAtivo } from '../eventModules';
import { Event, EventStatus } from '../types';

export function corDoStatus({ palette }: Theme, status: EventStatus) {
  if (status === 'ACTIVE') return palette.chips.success;
  // teste em cor de atenção: é um evento que existe mas não está no ar
  return status === 'TEST' ? palette.chips.alert : palette.text.secondary;
}

/** Os módulos ligados no evento, com a contagem de cada um */
export function estruturaDoEvento({ data, bedroom, team, transport }: Event) {
  return (
    [
      {
        chave: 'bedrooms',
        quantos: bedroom ?? 0,
        nome: 'quartos',
        Icone: BedOutlined,
      },
      {
        chave: 'teams',
        quantos: team ?? 0,
        nome: 'equipes',
        Icone: GroupsOutlined,
      },
      {
        chave: 'transport',
        quantos: transport ?? 0,
        nome: 'transportes',
        Icone: AirportShuttleOutlined,
      },
    ] as const
  ).filter(({ chave }) => moduloAtivo(data, chave));
}

/** "11 a 13 jan 2027": cabe na coluna, sem repetir o mês nem o ano */
export function periodoCurto({
  startDate,
  endDate,
}: Pick<Event, 'startDate' | 'endDate'>) {
  const [de, ate] = [startDate, endDate].map((d) => dayjs(d).locale('pt-br'));
  const fim = ate.format('D MMM YYYY');
  if (de.isSame(ate, 'day')) return fim;
  if (de.isSame(ate, 'month')) return `${de.format('D')} a ${fim}`;
  return `${de.format(de.isSame(ate, 'year') ? 'D MMM' : 'D MMM YYYY')} a ${fim}`;
}
