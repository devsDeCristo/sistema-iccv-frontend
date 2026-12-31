import { Box, Button, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  CalendarMonthOutlined,
  ChevronRight,
  GroupsOutlined,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { CORES_DO_MODULO } from '../../../../constants/identidadeDosModulos';
import { CORES } from '../../../../themes/cores';
import { formatCurrency } from '../../../../utils';
import { fundoDoEvento } from '../../../events/identidadeDoEvento';
import { formatarPeriodo } from '../../../events/utils';
import { coresDosDados } from '../coresDosDados';
import { DashboardEvent } from '../types';
import { percentual, quandoAcontece, vagasLivres } from '../utils';
import { DiaDoEvento } from './diaDoEvento';
import { Leitura, LeituraDasVagas } from './leitura';

/** Dia | nome | vagas | recebido | seta: a mesma grade no cabeçalho e nas linhas */
const COLUNAS = {
  xs: '48px minmax(0, 1fr) 20px',
  md: '48px minmax(0, 1fr) 112px 152px 20px',
};

const destino = ({ id }: DashboardEvent) =>
  `/admin/eventos/${id}/detalhes/usuarios`;

const recebidoDe = ({ finance }: DashboardEvent) =>
  finance.expected ? percentual(finance.paid.amount, finance.expected) : null;

/** O evento que está acontecendo, em destaque, com o check-in a um clique */
function EventoDeAgora({ event }: { event: DashboardEvent }) {
  const { checkin, seats } = event;
  const pct = recebidoDe(event);
  const livres = vagasLivres(event);

  const detalhes = [
    [
      <CalendarMonthOutlined key="quando" />,
      `${formatarPeriodo(event.startDate, event.endDate)} · ${quandoAcontece(event)}`,
    ],
    [
      <GroupsOutlined key="vagas" />,
      seats.total === null
        ? `${seats.taken} inscritos`
        : `${seats.taken}/${seats.total} ${livres ? 'vagas' : 'lotado'}`,
    ],
    [
      <AccountBalanceWalletOutlined key="recebido" />,
      `${formatCurrency(event.finance.paid.amount)}${pct === null ? '' : ` (${pct}%)`}`,
    ],
  ];

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { sm: 'flex-end' },
        justifyContent: 'space-between',
        gap: 2,
        m: { xs: 1.25, sm: 1.5 },
        p: 2,
        borderRadius: '14px',
        color: '#fff',
        backgroundImage: fundoDoEvento(
          CORES_DO_MODULO.eventos.claro.secundaria
        ),
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            px: 1.25,
            py: '2px',
            borderRadius: 99,
            border: '1px solid #4FC79D',
            backgroundColor: '#17694F',
            fontSize: 13,
            fontWeight: 600,
            '&::before': {
              content: '""',
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: '#8FF0CB',
              animation: 'pulsar 2s infinite',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            },
            '@keyframes pulsar': {
              from: { boxShadow: '0 0 0 0 rgba(143, 240, 203, .65)' },
              '70%, to': { boxShadow: '0 0 0 8px transparent' },
            },
          }}
        >
          Acontecendo agora
        </Box>
        <Typography
          component="h3"
          sx={{
            mt: 1,
            fontSize: { xs: 20, sm: 24 },
            fontWeight: 700,
            lineHeight: 1.2,
            color: 'inherit',
          }}
        >
          <Box
            component={Link}
            to={destino(event)}
            sx={{
              color: 'inherit',
              textDecoration: 'none',
              // a faixa inteira abre o evento
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: '14px',
              },
              '&:focus-visible': { outline: 'none' },
              '&:focus-visible::after': {
                outline: '2px solid #fff',
                outlineOffset: -4,
              },
            }}
          >
            {event.name}
          </Box>
          {event.status === 'TEST' && ' (em teste)'}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', mt: 1 }}>
          {detalhes.map(([icone, texto]) => (
            <Box
              key={texto as string}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                fontSize: 14,
                '& svg': { fontSize: 18, color: CORES.escuro.certo },
              }}
            >
              {icone}
              {texto}
            </Box>
          ))}
        </Box>
        {checkin && (
          <Box sx={{ mt: 1.5, maxWidth: 270, fontSize: 14 }}>
            Check-in{' '}
            <b>
              {checkin.done} de {checkin.total}
            </b>
            <Box
              sx={{
                height: 6,
                mt: 0.5,
                borderRadius: 99,
                overflow: 'hidden',
                backgroundColor: 'rgba(255, 255, 255, .26)',
              }}
            >
              <Box
                sx={{
                  width: `${percentual(checkin.done, checkin.total)}%`,
                  height: 1,
                  backgroundColor: CORES.escuro.certo,
                }}
              />
            </Box>
          </Box>
        )}
      </Box>
      <Button
        component={Link}
        to={`/admin/eventos/${event.id}/checkin`}
        aria-label={`Abrir check-in de ${event.name}`}
        sx={{
          flexShrink: 0,
          alignSelf: 'flex-end',
          px: 2,
          borderRadius: 99,
          color: CORES.claro.texto,
          backgroundColor: '#fff',
          '&:hover': { backgroundColor: '#fff', transform: 'scale(1.03)' },
        }}
      >
        Abrir check-in
      </Button>
    </Box>
  );
}

function LinhaDoEvento({ event }: { event: DashboardEvent }) {
  const { palette } = useTheme();
  const pct = recebidoDe(event);

  return (
    <ButtonBase
      component={Link}
      to={destino(event)}
      aria-label={`Abrir ${event.name}`}
      sx={{
        display: 'grid',
        gridTemplateColumns: COLUNAS,
        alignItems: 'center',
        gap: { xs: 1.25, md: 2 },
        px: { xs: 1.5, sm: 2 },
        py: 1.25,
        borderTop: `1px solid ${palette.divider}`,
        textAlign: 'left',
        '&:first-of-type': { borderTopWidth: { xs: 0, md: 1 } },
        '&:hover, &.Mui-focusVisible': { bgcolor: 'background.hover' },
      }}
    >
      <DiaDoEvento data={event.startDate} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>
          {event.name}
        </Typography>
        <Typography
          sx={{ fontSize: 14, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {formatarPeriodo(event.startDate, event.endDate)} ·{' '}
          {quandoAcontece(event)}
          {event.status === 'TEST' && ' · em teste'}
          {event.checkin &&
            ` · check-in ${event.checkin.done}/${event.checkin.total}`}
        </Typography>
      </Box>
      {/* no celular as duas leituras descem para baixo do nome, lado a lado */}
      <Box
        sx={{
          display: { xs: 'grid', md: 'contents' },
          gridRow: { xs: 2, md: 'auto' },
          gridColumn: { xs: '1 / -1', md: 'auto' },
          gridTemplateColumns: '1fr 1fr',
          gap: 2,
        }}
      >
        <LeituraDasVagas seats={event.seats} />
        <Leitura
          rotulo="Recebido"
          valor={formatCurrency(event.finance.paid.amount)}
          legenda={pct === null ? '' : `${pct}%`}
          pct={pct}
          cor={coresDosDados(palette.mode).roxo}
        />
      </Box>
      <ChevronRight sx={{ fontSize: 20, color: 'text.secondary' }} />
    </ButtonBase>
  );
}

/**
 * Os eventos da igreja que importam agora: os que estão acontecendo e os que
 * vêm a seguir, do mais próximo ao mais longe — o encerrado não entra (o
 * dinheiro dele continua cobrado em "Precisa de você").
 */
export function EventsList({ events }: { events: DashboardEvent[] }) {
  const deAgora = events.filter(({ phase }) => phase === 'ongoing');
  const aCaminho = events
    .filter(({ phase }) => phase === 'upcoming')
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (!deAgora.length && !aCaminho.length) {
    return (
      <EstadoVazio
        solto
        modulo="eventos"
        titulo="Nenhum evento a caminho"
        acao={
          <Button
            component={Link}
            to="/admin/eventos/cadastro"
            variant="contained"
            size="large"
          >
            Criar evento
          </Button>
        }
      >
        Crie um evento e acompanhe as inscrições por aqui.
      </EstadoVazio>
    );
  }

  return (
    <>
      {deAgora.map((event) => (
        <EventoDeAgora key={event.id} event={event} />
      ))}
      {aCaminho.length > 0 && (
        <Box
          aria-hidden
          sx={{
            display: { xs: 'none', md: 'grid' },
            gridTemplateColumns: COLUNAS,
            columnGap: 2,
            px: 2,
            pt: 1.5,
            pb: 1,
            fontSize: 13,
            fontWeight: 600,
            color: 'text.secondary',
            '& span:first-of-type': { gridColumn: '1 / 3' },
          }}
        >
          <span>Evento</span>
          <span>Vagas</span>
          <span>Recebido</span>
        </Box>
      )}
      <div>
        {aCaminho.map((event) => (
          <LinhaDoEvento key={event.id} event={event} />
        ))}
      </div>
    </>
  );
}
