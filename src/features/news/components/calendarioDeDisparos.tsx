import {
  alpha,
  Box,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { PickersDay, PickersDayProps } from '@mui/x-date-pickers/PickersDay';
import { ptBR } from 'date-fns/locale';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import CustomChip from '../../../components/customChip';
import { superficieSx } from '../../../components/listPageStyles';
import { chaveDoDia, Disparo } from '../useDisparos';
import { quantos } from '../utils';

const ORIGEM = {
  PUBLISH: 'Publicação',
  MANUAL: 'Reenvio',
  SCHEDULE: 'Agendado',
};

const PULO = {
  '@keyframes pontoQuePula': { to: { transform: 'translateY(-3px)' } },
  animation: 'pontoQuePula .7s infinite alternate',
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
};

type DiaProps = PickersDayProps<Date> & {
  porDia?: Map<string, Disparo[]>;
  /** A notícia embaixo do mouse na lista: os dias dela acendem */
  emFoco?: string | null;
};

/**
 * O dia com uma bolinha por tipo de disparo: verde para o que já saiu, azul
 * para o que está agendado. A dica lista as notícias do dia.
 */
function DiaDoCalendario({ porDia, emFoco, ...props }: DiaProps) {
  const { palette } = useTheme();
  const disparos = props.outsideCurrentMonth
    ? undefined
    : porDia?.get(chaveDoDia(props.day));
  const aceso = !!emFoco && !!disparos?.some((d) => d.news.id === emFoco);

  const cores = [
    disparos?.some((d) => d.tipo === 'feito') && palette.chips.success,
    disparos?.some((d) => d.tipo === 'agendado') && palette.chips.info,
  ].filter((cor): cor is string => !!cor);

  const dia = (
    <Box sx={{ position: 'relative' }}>
      <PickersDay
        {...props}
        sx={{
          pb: 0.5,
          fontWeight: disparos ? 700 : 400,
          ...(aceso &&
            !props.selected && {
              backgroundColor: alpha(palette.secondary.main, 0.22),
            }),
        }}
      />
      {disparos && (
        <Stack
          direction="row"
          gap="2px"
          sx={{
            position: 'absolute',
            bottom: 4,
            left: 0,
            right: 0,
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          {cores.map((cor) => (
            <Box
              key={cor}
              sx={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                backgroundColor: cor,
                boxShadow: props.selected
                  ? `0 0 0 1px ${palette.background.paper}`
                  : 'none',
                ...(aceso && PULO),
              }}
            />
          ))}
        </Stack>
      )}
    </Box>
  );

  return disparos ? (
    <Tooltip
      arrow
      title={[...new Set(disparos.map((d) => d.news.title))].join(' · ')}
    >
      {dia}
    </Tooltip>
  ) : (
    dia
  );
}

function LinhaDoDisparo({ disparo }: { disparo: Disparo }) {
  const { chips } = useTheme().palette;

  const situacao =
    disparo.tipo === 'agendado'
      ? { texto: 'Agendado', cor: chips.info }
      : disparo.sent
        ? {
            texto: `Enviado · ${quantos(disparo.sent, 'grupo', 'grupos')}`,
            cor: chips.success,
          }
        : { texto: 'Não saiu', cor: chips.canceled };

  const detalhe =
    disparo.tipo === 'agendado'
      ? disparo.kind === 'WEEKLY'
        ? 'Toda semana'
        : 'Uma vez'
      : [
          ORIGEM[disparo.origin],
          disparo.failed && quantos(disparo.failed, 'falha', 'falhas'),
          disparo.noLink && `${disparo.noLink} sem link`,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: '44px minmax(0, 1fr)',
        columnGap: 1,
        py: 1,
        '& + li': { borderTop: '1px solid', borderColor: 'divider' },
      }}
    >
      <Typography
        component="time"
        dateTime={disparo.at}
        sx={{
          fontSize: 14,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {dayjs(disparo.at).format('HH:mm')}
      </Typography>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          title={disparo.news.title}
          sx={{ fontSize: 14, fontWeight: 600 }}
        >
          {disparo.news.title}
        </Typography>
        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          columnGap={1}
          rowGap={0.5}
          sx={{ mt: 0.5 }}
        >
          <CustomChip
            size="small"
            label={situacao.texto}
            customColor={situacao.cor}
          />
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {detalhe}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

interface CalendarioDeDisparosProps {
  porDia: Map<string, Disparo[]>;
  doDia: Disparo[];
  carregando: boolean;
  dia: Date;
  onDia: (dia: Date) => void;
  onMes: (mes: Date) => void;
  emFoco: string | null;
}

/**
 * Calendário de disparos da tela de notícias: o que já saiu no WhatsApp e o
 * que está agendado, mês a mês, e os disparos do dia escolhido.
 */
function CalendarioDeDisparos({
  porDia,
  doDia,
  carregando,
  dia,
  onDia,
  onMes,
  emFoco,
}: CalendarioDeDisparosProps) {
  const { palette } = useTheme();

  return (
    <Paper
      component="section"
      aria-label="Calendário de disparos"
      sx={{
        ...superficieSx,
        display: 'grid',
        // ao lado da lista (lg) e no celular, um embaixo do outro; na tela
        // média, os disparos do dia ficam ao lado do mês
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: '320px minmax(0, 1fr)',
          lg: 'minmax(0, 1fr)',
        },
        gap: { xs: 1.5, sm: 3, lg: 1.5 },
        p: { xs: 1.5, sm: 2 },
        pt: 1,
        position: { lg: 'sticky' },
        top: { lg: 16 },
      }}
    >
      <Box>
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ptBR}>
          <DateCalendar
            value={dia}
            onChange={(novo: Date | null) => novo && onDia(novo)}
            onMonthChange={onMes}
            loading={carregando}
            slots={{ day: DiaDoCalendario }}
            slotProps={{
              day: { porDia, emFoco } as Partial<PickersDayProps<unknown>>,
            }}
            sx={{
              width: '100%',
              height: 'auto',
              maxHeight: 'none',
              '& .MuiPickersCalendarHeader-root': { m: 0, p: 0, minHeight: 44 },
              '& .MuiPickersCalendarHeader-label': {
                fontSize: 16,
                fontWeight: 600,
                textTransform: 'capitalize',
              },
              '& .MuiPickersArrowSwitcher-button': {
                width: { xs: 44, lg: 32 },
                height: { xs: 44, lg: 32 },
              },
              '& .MuiDayCalendar-header, & .MuiDayCalendar-weekContainer': {
                justifyContent: 'space-between',
              },
              '& .MuiDayCalendar-weekDayLabel': {
                width: { xs: 40, lg: 36 },
                height: 24,
                fontSize: 12,
              },
              '& .MuiPickersDay-root': {
                width: { xs: 40, lg: 36 },
                height: { xs: 40, lg: 36 },
                fontSize: 14,
                fontVariantNumeric: 'tabular-nums',
                '&:hover': {
                  backgroundColor: alpha(palette.secondary.main, 0.14),
                },
                '&.Mui-selected': {
                  color: 'background.paper',
                  backgroundColor: 'primary.main',
                },
              },
              // seis semanas cabem sem cortar
              '& .MuiPickersSlideTransition-root': {
                minHeight: { xs: 264, lg: 240 },
              },
              '& .MuiPickersYear-yearButton': { fontSize: 14 },
            }}
          />
        </LocalizationProvider>

        <Stack direction="row" justifyContent="center" gap={2} sx={{ mt: 0.5 }}>
          {[
            ['Enviado', palette.chips.success],
            ['Agendado', palette.chips.info],
          ].map(([texto, cor]) => (
            <Stack key={texto} direction="row" alignItems="center" gap={1}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: cor,
                }}
              />
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {texto}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Box>

      <Box
        aria-live="polite"
        sx={{
          minWidth: 0,
          pt: 1.5,
          borderTop: { xs: '1px solid', sm: 0, lg: '1px solid' },
          borderColor: { xs: 'divider', lg: 'divider' },
        }}
      >
        <Typography
          component="h3"
          sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
        >
          Disparos de {dayjs(dia).locale('pt-br').format('dddd, D [de] MMMM')}
        </Typography>

        {doDia.length ? (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {doDia.map((disparo) => (
              <LinhaDoDisparo
                key={
                  disparo.tipo === 'feito'
                    ? disparo.id
                    : `${disparo.scheduleId}-${disparo.at}`
                }
                disparo={disparo}
              />
            ))}
          </Box>
        ) : (
          <Typography
            sx={{
              mt: 1,
              fontSize: 14,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            Nenhum disparo neste dia. Os dias marcados no calendário têm
            disparos enviados ou agendados.
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

export { CalendarioDeDisparos };
