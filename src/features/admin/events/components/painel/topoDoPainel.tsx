import { ReactElement } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  IconButton,
  Skeleton,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CalendarMonthOutlined,
  ChevronLeft,
  EditOutlined,
  HowToReg,
  PlaceOutlined,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import cenaCursilho from '../../../../../assets/eventos/cursilho.svg';
import cenaOutro from '../../../../../assets/eventos/outro.svg';
import cenaRetiro from '../../../../../assets/eventos/retiro.svg';
import { EventDetails } from '../../types';
import { faseDoEvento } from '../../utils/eventStatus';
import { periodoCurto } from '../../utils/naLista';

export interface AbaDoPainel {
  valor: string;
  nome: string;
  icone: ReactElement;
  /** Quantos há nela; ausente enquanto não se sabe */
  quantos?: number;
}

interface TopoDoPainelProps {
  evento?: EventDetails;
  /** Quem administra edita o evento e abre o check-in */
  admin: boolean;
  abas: AbaDoPainel[];
  aba: string;
  onAba: (aba: string) => void;
}

const CENA = {
  CURSILHO: cenaCursilho,
  RETIRO: cenaRetiro,
  OUTRO: cenaOutro,
};
const PILULA = 'rgba(22, 14, 38, .62)';

/** Quanto falta, em que dia o evento está, ou que já acabou */
function Contagem({ evento }: { evento: EventDetails }) {
  const hoje = dayjs().startOf('day');
  const inicio = dayjs(evento.startDate).startOf('day');
  const fase = faseDoEvento(evento);

  if (fase === 'finished')
    return <Box sx={{ fontSize: 14 }}>Evento encerrado</Box>;

  if (fase === 'ongoing') {
    const total = dayjs(evento.endDate).startOf('day').diff(inicio, 'day') + 1;
    return (
      <Box sx={{ fontSize: 14, lineHeight: 1.3 }}>
        <Box
          component="strong"
          sx={{ display: 'flex', alignItems: 'center', fontWeight: 600 }}
        >
          <Box
            component="i"
            sx={{
              width: 8,
              height: 8,
              mr: 1.25,
              borderRadius: '50%',
              backgroundColor: '#5fe0b7',
              boxShadow: '0 0 0 4px rgba(95, 224, 183, .28)',
            }}
          />
          Acontecendo agora
        </Box>
        Dia {hoje.diff(inicio, 'day') + 1} de {total}
      </Box>
    );
  }

  const faltam = inicio.diff(hoje, 'day');
  return (
    <>
      <Typography sx={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}>
        {faltam}
      </Typography>
      <Box sx={{ width: { md: 70 }, fontSize: 14, lineHeight: 1.25 }}>
        {faltam === 1 ? 'dia para começar' : 'dias para começar'}
      </Box>
    </>
  );
}

/** A faixa do evento, escura nos dois temas, com as abas do painel embaixo */
function TopoDoPainel({ evento, admin, abas, aba, onAba }: TopoDoPainelProps) {
  const navigate = useNavigate();

  return (
    <Box
      component="header"
      sx={{
        position: 'relative',
        isolation: 'isolate',
        overflow: 'hidden',
        borderRadius: 4,
        color: '#fff',
        background: 'linear-gradient(#211a49, #472a68 58%, #2a1a40)',
        '& .MuiTypography-root': { color: 'inherit' },
        '& :focus-visible': { outline: '2px solid #f5c063' },
      }}
    >
      {evento && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            zIndex: -1,
            top: 0,
            right: { xs: 0, lg: 300 },
            bottom: 48,
            width: { xs: 1, lg: 'min(460px, 45%)' },
            opacity: { xs: 0.4, lg: 1 },
            background: `url(${CENA[evento.type] ?? cenaOutro}) 50% 74% / cover`,
            maskImage: {
              xs: 'linear-gradient(#000 45%, transparent)',
              lg: 'linear-gradient(90deg, transparent, #000 30%, #000 72%, transparent)',
            },
          }}
        />
      )}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { md: 'center' },
          justifyContent: 'space-between',
          gap: { xs: 1.5, md: 2 },
          minHeight: { md: 108 },
          px: { xs: 2, md: 3 },
          py: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <ButtonBase
            onClick={() => navigate('/admin/eventos')}
            sx={{
              minHeight: { xs: 44, lg: 28 },
              ml: -0.75,
              pr: 1,
              borderRadius: 2,
              fontSize: 14,
              color: '#d6cbea',
              '&:hover': {
                color: '#fff',
                backgroundColor: 'rgba(255, 255, 255, .12)',
              },
            }}
          >
            <ChevronLeft sx={{ fontSize: 20 }} />
            Eventos
          </ButtonBase>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography
              component="h1"
              sx={{
                fontSize: { xs: 24, md: 30 },
                fontWeight: 600,
                lineHeight: 1.12,
                letterSpacing: '-.02em',
              }}
            >
              {evento?.name ?? (
                <Skeleton width={260} sx={{ bgcolor: PILULA }} />
              )}
            </Typography>
            {admin && evento && (
              <Tooltip title="Editar evento">
                <IconButton
                  aria-label="Editar evento"
                  onClick={() => navigate(`/admin/eventos/${evento.id}/editar`)}
                  sx={{
                    flexShrink: 0,
                    width: { xs: 44, lg: 36 },
                    height: { xs: 44, lg: 36 },
                    color: '#d6cbea',
                    '&:hover': { color: '#fff' },
                  }}
                >
                  <EditOutlined sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          {evento && (
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: 2,
                mt: 0.5,
                fontSize: 14,
                color: '#e6deef',
                '& > span': {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                },
                '& svg': { fontSize: 18 },
              }}
            >
              <span>
                <CalendarMonthOutlined />
                {periodoCurto(evento)}
              </span>
              {evento.data?.localName && (
                <span>
                  <PlaceOutlined />
                  {evento.data.localName}
                </span>
              )}
            </Box>
          )}
        </Box>

        {evento && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              flexShrink: 0,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                textShadow: '0 1px 12px rgba(20, 12, 34, .8)',
              }}
            >
              <Contagem evento={evento} />
            </Box>
            {admin && (
              <Button
                variant="contained"
                size="large"
                startIcon={<HowToReg />}
                onClick={() => navigate(`/admin/eventos/${evento.id}/checkin`)}
                sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                Abrir check-in
              </Button>
            )}
          </Box>
        )}
      </Box>

      <Tabs
        value={abas.some(({ valor }) => valor === aba) ? aba : false}
        onChange={(_, valor) => onAba(valor)}
        variant="scrollable"
        allowScrollButtonsMobile={false}
        aria-label="Partes do evento"
        TabIndicatorProps={{ sx: { display: 'none' } }}
        sx={{
          alignItems: 'flex-end',
          minHeight: 48,
          px: { xs: 1, md: 2 },
          backgroundColor: PILULA,
          '& .MuiTabs-flexContainer': { alignItems: 'flex-end' },
        }}
      >
        {abas.map(({ valor, nome, icone, quantos }) => (
          <Tab
            key={valor}
            value={valor}
            icon={icone}
            iconPosition="start"
            label={
              <span>
                {nome}
                {!!quantos && <b>{quantos}</b>}
              </span>
            }
            sx={{
              // sobrando lugar, dividem a faixa inteira
              flex: '1 0 auto',
              minWidth: 0,
              minHeight: { xs: 44, lg: 40 },
              px: 1.5,
              py: 0,
              borderRadius: '12px 12px 0 0',
              fontSize: 14,
              fontWeight: 500,
              whiteSpace: 'nowrap',
              textTransform: 'none',
              color: '#d6cbea',
              '&:hover:not(.Mui-selected)': {
                color: '#fff',
                backgroundColor: 'rgba(255, 255, 255, .12)',
              },
              '& svg': { fontSize: 20 },
              '& b': { ml: 1, fontSize: 13, fontWeight: 500, opacity: 0.78 },
              '&.Mui-selected': {
                fontWeight: 600,
                color: 'text.primary',
                backgroundColor: 'background.default',
                '& svg': { color: 'primary.main' },
                '& b': { fontWeight: 600, color: 'primary.main', opacity: 1 },
              },
            }}
          />
        ))}
      </Tabs>
    </Box>
  );
}

export { TopoDoPainel };
