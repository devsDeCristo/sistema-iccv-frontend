import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  ButtonBase,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/pt-br';
import { CaixaDoModulo } from '../../../components/caixaDoModulo';
import { corDoModulo } from '../../../constants/identidadeDosModulos';
import { useGetEvents } from '../../admin/events/api/getEvents';
import { useGetGroupsByUser } from '../../admin/events/api/getGroupsByUser';
import { emAndamento } from '../../admin/events/utils/eventStatus';
import { Event, PayLoadGroup } from '../../admin/events/types';
import { textoSobre } from '../../oportunidades/corDaImagem';
import { tonsDoEvento } from '../identidadeDoEvento';
import { formatarPeriodo, jaAcabou } from '../utils';

/** evento longo (um acampamento de mês) não precisa marcar dia a dia além disso */
const DIAS_MARCADOS_POR_EVENTO = 62;
const DIAS_DA_SEMANA = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
];

type MeuEvento = { event: Event; naEspera: boolean };

const corDe = (event: Event) => event.data?.colors?.primary;
const chaveDoDia = (dia: Dayjs) => dia.format('YYYY-MM-DD');

/** Os eventos de cada dia, pela data */
function diasDosEventos(eventos: MeuEvento[]) {
  const mapa = new Map<string, Event[]>();

  eventos.forEach(({ event }) => {
    const inicio = dayjs(event.startDate).startOf('day');
    const fim = dayjs(event.endDate ?? event.startDate).startOf('day');
    if (!inicio.isValid()) return;

    for (
      let dia = inicio, passos = 0;
      !dia.isAfter(fim) && passos < DIAS_MARCADOS_POR_EVENTO;
      dia = dia.add(1, 'day'), passos++
    ) {
      const chave = chaveDoDia(dia);
      mapa.set(chave, [...(mapa.get(chave) ?? []), event]);
    }
  });

  return mapa;
}

/**
 * O mês, com os dias de cada evento da pessoa numa faixa contínua na cor dele:
 * olhando o mês inteiro dá para ver que um bloco de dias é de um evento e outro
 * bloco é de outro.
 *
 * Dois eventos no mesmo dia (raro) dividem o dia: a faixa é do primeiro, e o
 * nome dos dois aparece na dica.
 */
function Mes({ inicial, eventos }: { inicial: Dayjs; eventos: MeuEvento[] }) {
  const theme = useTheme();
  const corDoAnel = corDoModulo(theme, 'eventos');
  const [mes, setMes] = useState(() => inicial.startOf('month'));
  const eventosDoDia = useMemo(() => diasDosEventos(eventos), [eventos]);
  const dono = (dia: Dayjs) =>
    dia.isSame(mes, 'month') ? eventosDoDia.get(chaveDoDia(dia)) : undefined;

  const vazios = mes.day();
  const dias = Array.from({ length: mes.daysInMonth() }, (_, i) =>
    mes.add(i, 'day')
  );
  const hoje = chaveDoDia(dayjs());

  const botao = (Icone: typeof ChevronLeft, rotulo: string, passo: number) => (
    <IconButton
      aria-label={rotulo}
      onClick={() => setMes((atual) => atual.add(passo, 'month'))}
      sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
    >
      <Icone sx={{ fontSize: 20 }} />
    </IconButton>
  );

  return (
    <Box sx={{ px: 2, pt: 1, pb: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography
          aria-live="polite"
          sx={{
            flex: 1,
            fontSize: 16,
            fontWeight: 600,
            '&::first-letter': { textTransform: 'uppercase' },
          }}
        >
          {mes.locale('pt-br').format('MMMM [de] YYYY')}
        </Typography>
        {botao(ChevronLeft, 'Mês anterior', -1)}
        {botao(ChevronRight, 'Próximo mês', 1)}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          rowGap: '3px',
          fontSize: 14,
          textAlign: 'center',
          lineHeight: '36px',
        }}
      >
        {DIAS_DA_SEMANA.map((dia) => (
          <Box
            key={dia}
            role="img"
            aria-label={dia}
            sx={{ fontSize: 13, lineHeight: '32px', color: 'text.secondary' }}
          >
            {dia[0].toUpperCase()}
          </Box>
        ))}
        {dias.map((dia, i) => {
          const doDia = dono(dia);
          const cor = doDia && tonsDoEvento(theme, corDe(doDia[0])).cor;
          const mesmo = (outro: Dayjs) => dono(outro)?.[0].id === doDia?.[0].id;
          // a faixa arredonda onde o evento começa e acaba, e na quebra da semana
          const comeca = dia.day() === 0 || !mesmo(dia.subtract(1, 'day'));
          const acaba = dia.day() === 6 || !mesmo(dia.add(1, 'day'));

          const casa = (
            <Box
              key={chaveDoDia(dia)}
              aria-current={chaveDoDia(dia) === hoje ? 'date' : undefined}
              sx={{
                ...(i === 0 && { gridColumnStart: vazios + 1 }),
                height: 36,
                ...(chaveDoDia(dia) === hoje && {
                  borderRadius: '18px',
                  fontWeight: 600,
                  boxShadow: `inset 0 0 0 2px ${corDoAnel}`,
                }),
                ...(cor && {
                  fontWeight: 700,
                  color: textoSobre(cor) === '#fff' ? '#fff' : '#16131E',
                  backgroundColor: cor,
                  borderRadius: `${comeca ? 18 : 0}px ${acaba ? 18 : 0}px ${acaba ? 18 : 0}px ${comeca ? 18 : 0}px`,
                }),
              }}
            >
              {dia.date()}
            </Box>
          );

          return doDia ? (
            <Tooltip
              key={chaveDoDia(dia)}
              title={doDia.map((event) => event.name).join(' · ')}
              arrow
              enterTouchDelay={0}
            >
              {casa}
            </Tooltip>
          ) : (
            casa
          );
        })}
      </Box>
    </Box>
  );
}

function LinhaDoEvento({ event, naEspera }: MeuEvento) {
  const theme = useTheme();
  const inicio = dayjs(event.startDate).locale('pt-br');
  const { cor } = tonsDoEvento(theme, corDe(event));

  return (
    <ButtonBase
      component={Link}
      to={`/eventos/${event.id}`}
      sx={{
        display: 'grid',
        gridTemplateColumns: '5px 46px minmax(0, 1fr)',
        gap: 1.25,
        alignItems: 'center',
        width: '100%',
        px: 1.25,
        py: 1,
        borderRadius: 2,
        textAlign: 'left',
        // a barra na cor do evento, a mesma do calendário
        '&::before': {
          content: '""',
          alignSelf: 'stretch',
          borderRadius: 99,
          backgroundColor: cor,
        },
        '&:hover, &.Mui-focusVisible': { backgroundColor: 'background.hover' },
      }}
    >
      {/* a data em folhinha: é o que a pessoa procura primeiro */}
      <Box
        sx={{
          overflow: 'hidden',
          borderRadius: 2,
          border: '1px solid',
          borderColor: `color-mix(in srgb, ${cor} 55%, ${theme.palette.divider})`,
          textAlign: 'center',
          lineHeight: 1.2,
        }}
      >
        <Box
          sx={{
            pb: '2px',
            fontSize: 12,
            fontWeight: 700,
            color: textoSobre(cor),
            backgroundColor: cor,
          }}
        >
          {inicio.format('MMM').replace('.', '')}
        </Box>
        <Box sx={{ py: '3px', fontSize: 18, fontWeight: 700 }}>
          {inicio.format('D')}
        </Box>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}>
          {event.name}
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          {formatarPeriodo(event.startDate, event.endDate)}
          {naEspera && ' · Lista de espera'}
        </Typography>
      </Box>
    </ButtonBase>
  );
}

function Secao({ titulo, eventos }: { titulo: string; eventos: MeuEvento[] }) {
  if (!eventos.length) return null;

  return (
    <Box>
      <Typography
        component="h3"
        sx={{
          px: 1.25,
          pb: 0.5,
          fontSize: 13,
          fontWeight: 600,
          color: 'text.secondary',
        }}
      >
        {titulo}
      </Typography>
      {eventos.map((meu) => (
        <LinhaDoEvento key={meu.event.id} {...meu} />
      ))}
    </Box>
  );
}

/**
 * A agenda de quem está logado: o mês com os dias dos eventos em que a pessoa
 * está marcados, e a lista deles embaixo — primeiro o que está acontecendo,
 * depois o que vem, por data. O que já acabou não entra.
 *
 * Usa as mesmas consultas do catálogo ao lado (eventos e grupos do usuário),
 * que o react-query já tem em cache: o card não pede nada a mais ao servidor.
 */
function MinhaAgenda() {
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  const { data, isLoading: carregandoEventos } = useGetEvents({});
  const { data: grupos, isLoading: carregandoGrupos } = useGetGroupsByUser(
    { userId },
    { enabled: !!userId }
  );

  const meusEventos = useMemo<MeuEvento[]>(() => {
    const { present = [], waitlist = [] } = (grupos ?? {}) as PayLoadGroup;
    const inscrito = new Set(present.map((grupo) => grupo.eventId));
    const naEspera = new Set(waitlist.map((grupo) => grupo.eventId));

    return (
      (Array.isArray(data) ? (data as Event[]) : [])
        .filter(
          (event) =>
            (inscrito.has(event.id) || naEspera.has(event.id)) &&
            !jaAcabou(event)
        )
        .sort(
          (a, b) =>
            new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        )
        // inscrito ganha da lista de espera: quem tem as duas coisas já está dentro
        .map((event) => ({ event, naEspera: !inscrito.has(event.id) }))
    );
  }, [data, grupos]);

  const acontecendo = meusEventos.filter(({ event }) => emAndamento(event));
  const proximos = meusEventos.filter((meu) => !acontecendo.includes(meu));

  // o calendário abre no mês do que está acontecendo, ou do próximo — e não
  // num mês vazio, quando o evento é daqui a dois meses
  const mesInicial = dayjs(
    acontecendo.length ? undefined : proximos[0]?.event.startDate
  );

  if (carregandoEventos || (!!userId && carregandoGrupos)) {
    return (
      <CaixaDoModulo modulo="eventos" titulo="Agenda de inscrições">
        <Box sx={{ display: 'grid', gap: 1.5, p: 2 }}>
          <Skeleton variant="rounded" height={280} />
          <Skeleton variant="rounded" height={52} />
        </Box>
      </CaixaDoModulo>
    );
  }

  return (
    <CaixaDoModulo modulo="eventos" titulo="Agenda de inscrições">
      {/* o mês inicial só vale na montagem: a chave o renova quando a agenda
          muda */}
      <Mes
        key={mesInicial.format('YYYY-MM')}
        inicial={mesInicial}
        eventos={meusEventos}
      />
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          px: 1,
          py: 1.5,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        {meusEventos.length === 0 ? (
          <Typography sx={{ px: 1, fontSize: 14, color: 'text.secondary' }}>
            Sua agenda está livre. Os dias dos seus eventos aparecem marcados
            aqui.
          </Typography>
        ) : (
          <>
            <Secao titulo="Acontecendo agora" eventos={acontecendo} />
            <Secao titulo="Meus eventos" eventos={proximos} />
          </>
        )}
      </Box>
    </CaixaDoModulo>
  );
}

export { MinhaAgenda };
