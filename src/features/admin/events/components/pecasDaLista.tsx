import { Box, SxProps, Theme, Typography, useTheme } from '@mui/material';
import CustomChip from '../../../../components/customChip';
import { ICONE_DO_MODULO } from '../../../../constants/identidadeDosModulos';
import { CapaDoEvento } from '../../../events/components/capaDoEvento';
import { tonsDoEvento } from '../../../events/identidadeDoEvento';
import { formatarPeriodo } from '../../../events/utils';
import { EVENT_STATUS_LABELS } from '../constants';
import { Event, EventStatus } from '../types';
import { corDoStatus } from '../utils/naLista';
import { faseDoEvento, faseEmTexto } from '../utils/eventStatus';

/** As cores do evento; o inativo perde a cor */
export function useTonsNaLista({ status, data }: Event) {
  const theme = useTheme();
  const { secondary } = theme.palette.text;
  return status === 'INACTIVE'
    ? { cor: secondary, texto: secondary }
    : tonsDoEvento(theme, data?.colors?.primary);
}

/** A capa com a logo por cima. Sem nenhuma das duas, o ícone do módulo */
export function CapaNaLista({
  event,
  logo,
  sx,
}: {
  event: Event;
  /** O lado da logo, em px */
  logo: number;
  sx?: SxProps<Theme>;
}) {
  const { cor } = useTonsNaLista(event);
  const { coverUrl, logoUrl } = event.data ?? {};
  const Icone = ICONE_DO_MODULO.eventos;

  return (
    <Box
      aria-hidden
      sx={[
        {
          position: 'relative',
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          filter: event.status === 'INACTIVE' ? 'grayscale(1)' : 'none',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {coverUrl || logoUrl ? (
        <>
          <CapaDoEvento url={coverUrl} cor={cor} />
          {logoUrl && (
            <Box
              component="img"
              src={logoUrl}
              alt=""
              loading="lazy"
              sx={{
                position: 'relative',
                width: logo,
                height: logo,
                objectFit: 'contain',
                filter: 'drop-shadow(0 3px 9px rgba(0, 0, 0, .6))',
              }}
            />
          )}
        </>
      ) : (
        <Box
          sx={(theme) => ({
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            backgroundImage: `repeating-linear-gradient(135deg, color-mix(in srgb, ${theme.palette.primary.main} 15%, ${theme.palette.background.paper}) 0 9px, color-mix(in srgb, ${theme.palette.primary.main} 8%, ${theme.palette.background.paper}) 9px 18px)`,
          })}
        >
          <Icone sx={{ fontSize: logo * 0.75 }} />
        </Box>
      )}
    </Box>
  );
}

export function SeloDoStatus({ status }: { status: EventStatus }) {
  return (
    <CustomChip
      size="small"
      label={EVENT_STATUS_LABELS[status] ?? 'Inativo'}
      customColor={corDoStatus(useTheme(), status)}
    />
  );
}

/** Quanto falta, com o ponto verde pulsando no que está acontecendo */
export function FaseDoEvento({ event }: { event: Event }) {
  const { texto } = useTonsNaLista(event);
  const fase = faseDoEvento(event);

  return (
    <Typography
      component="span"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        fontSize: 13,
        fontWeight: 600,
        color:
          fase === 'ongoing'
            ? 'chips.success'
            : fase === 'finished'
              ? 'text.secondary'
              : texto,
        ...(fase === 'ongoing' && {
          '&::before': {
            content: '""',
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: 'currentColor',
            animation: 'pulsar 2s infinite',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          },
          '@keyframes pulsar': {
            from: {
              boxShadow:
                '0 0 0 0 color-mix(in srgb, currentColor 65%, transparent)',
            },
            '70%, to': { boxShadow: '0 0 0 7px transparent' },
          },
        }),
      }}
    >
      {faseEmTexto(event)}
    </Typography>
  );
}

/** Inscritos, espera e a barra das vagas */
export function InscritosDoEvento({
  event,
  porExtenso,
}: {
  event: Event;
  porExtenso?: boolean;
}) {
  const { palette } = useTheme();
  const { users = 0, capacity = 0, waitlist = 0, status } = event;

  return (
    <Box sx={{ width: 1, fontSize: 14 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 1,
          whiteSpace: 'nowrap',
        }}
      >
        <Box component="span" sx={{ color: 'text.secondary' }}>
          <Box
            component="b"
            sx={{ fontSize: porExtenso ? 18 : 14, color: 'text.primary' }}
          >
            {users}
          </Box>
          {capacity > 0 && ` de ${capacity}`}
          {porExtenso && ' inscritos'}
        </Box>
        {waitlist > 0 && (
          <Box
            component="span"
            sx={{ fontSize: 13, fontWeight: 500, color: 'chips.info' }}
          >
            {waitlist} em espera
          </Box>
        )}
      </Box>
      {capacity > 0 && (
        <Box
          sx={{
            height: porExtenso ? 8 : 5,
            mt: porExtenso ? 1 : 0.5,
            borderRadius: 99,
            overflow: 'hidden',
            backgroundColor: `color-mix(in srgb, ${palette.text.secondary} 20%, transparent)`,
          }}
        >
          <Box
            sx={{
              width: `${Math.min(100, (users / capacity) * 100)}%`,
              height: 1,
              borderRadius: 99,
              bgcolor:
                status === 'INACTIVE'
                  ? 'text.secondary'
                  : users >= capacity
                    ? 'chips.info'
                    : 'primary.main',
            }}
          />
        </Box>
      )}
    </Box>
  );
}

/** De que evento é a janela: a capa, o nome, a data e o status */
export function EventoNaJanela({ event }: { event: Event }) {
  return (
    <Box
      sx={(theme) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 56,
        pr: 1.5,
        borderRadius: '10px',
        overflow: 'hidden',
        backgroundColor: `color-mix(in srgb, ${theme.palette.primary.main} 8%, transparent)`,
      })}
    >
      <CapaNaLista
        event={event}
        logo={36}
        sx={{ alignSelf: 'stretch', width: 64 }}
      />
      <Box sx={{ flex: 1, minWidth: 0, py: 1 }}>
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1.3,
            overflowWrap: 'anywhere',
          }}
        >
          {event.name}
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          {formatarPeriodo(event.startDate, event.endDate, { comAno: true })}
        </Typography>
      </Box>
      <SeloDoStatus status={event.status} />
    </Box>
  );
}
