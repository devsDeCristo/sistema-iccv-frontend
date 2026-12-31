import { useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Menu,
  MenuItem,
  Skeleton,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CalendarMonthOutlined,
  ChevronLeft,
  ExpandMore,
  PeopleOutlined,
  PlaceOutlined,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import cenaCursilho from '../../../../assets/eventos/cursilho.svg';
import cenaOutro from '../../../../assets/eventos/outro.svg';
import cenaRetiro from '../../../../assets/eventos/retiro.svg';
import { EventDetails } from '../../events/types';
import { Posto } from '../constants';
import { CheckinParticipant } from '../types';
import {
  contarCheckin,
  filtrarPorGrupo,
  gruposDosInscritos,
  quandoDoEvento,
} from '../utils';

interface TopoDoCheckinProps {
  eventId: string;
  evento?: EventDetails;
  /** O evento inteiro; ausente enquanto carrega */
  inscritos?: CheckinParticipant[];
  grupo: string;
  onGrupo: (grupo: string) => void;
  aoVivo: boolean;
  posto: Posto;
  onPosto: (posto: Posto) => void;
}

const CENA = {
  CURSILHO: cenaCursilho,
  RETIRO: cenaRetiro,
  OUTRO: cenaOutro,
};
const PILULA = 'rgba(22, 14, 38, .62)';
const recorte = {
  xs: 'linear-gradient(#000 45%, transparent)',
  lg: 'linear-gradient(90deg, transparent, #000 30%, #000 72%, transparent)',
};

/** A faixa do evento, escura nos dois temas, com os três postos embaixo */
function TopoDoCheckin({
  eventId,
  evento,
  inscritos,
  grupo,
  onGrupo,
  aoVivo,
  posto,
  onPosto,
}: TopoDoCheckinProps) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  const todos = inscritos ?? [];
  const doGrupo = filtrarPorGrupo(todos, grupo);
  const { total, pending, done } = contarCheckin(doGrupo);
  const postos: { valor: Posto; nome: string; curto: string; gente: number }[] =
    [
      {
        valor: 'financeiro',
        nome: 'Financeiro',
        curto: 'Financeiro',
        gente: doGrupo.filter(({ amountDue }) => amountDue > 0).length,
      },
      {
        valor: 'recepcao',
        nome: 'Recepção e crachá',
        curto: 'Crachá',
        gente: pending,
      },
      {
        valor: 'foto',
        nome: 'Foto e conferência',
        curto: 'Foto',
        // a fila da foto é uma só, sem o recorte de grupo
        gente: contarCheckin(todos).queued,
      },
    ];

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
            maskImage: recorte,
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
            onClick={() => navigate(`/admin/eventos/${eventId}/detalhes/geral`)}
            sx={{
              minHeight: { xs: 44, lg: 28 },
              ml: -0.75,
              pr: 1,
              borderRadius: 2,
              fontSize: 14,
              textAlign: 'left',
              color: '#d6cbea',
              '&:hover': {
                color: '#fff',
                backgroundColor: 'rgba(255, 255, 255, .12)',
              },
            }}
          >
            <ChevronLeft sx={{ fontSize: 20 }} />
            {evento?.name ?? 'Voltar para o evento'}
          </ButtonBase>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 24, md: 30 },
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: '-.02em',
            }}
          >
            Check-in
          </Typography>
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
                {quandoDoEvento(evento)}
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

        <Box
          sx={{
            display: 'grid',
            justifyItems: { md: 'end' },
            gap: 1,
            flexShrink: 0,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              textShadow: '0 1px 12px rgba(20, 12, 34, .8)',
            }}
          >
            {inscritos ? (
              <>
                <Typography
                  sx={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}
                >
                  {total ? Math.round((done / total) * 100) : 0}%
                </Typography>
                <Box sx={{ fontSize: 14, lineHeight: 1.25 }}>
                  <Box component="strong" sx={{ fontWeight: 600 }}>
                    já fizeram o check-in
                  </Box>
                  <br />
                  {done} de {total} pessoas
                </Box>
              </>
            ) : (
              <Skeleton
                variant="rounded"
                width={210}
                height={36}
                sx={{ bgcolor: PILULA }}
              />
            )}
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              minWidth: 0,
            }}
          >
            <Tooltip
              title={
                aoVivo
                  ? 'O que os outros postos fazem aparece aqui na hora.'
                  : 'Sem conexão ao vivo. A lista se atualiza a cada 15 segundos.'
              }
            >
              <Box
                role="status"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  flexShrink: 0,
                  minHeight: { xs: 40, lg: 32 },
                  px: 1.5,
                  borderRadius: 99,
                  backgroundColor: PILULA,
                  fontSize: 14,
                  fontWeight: 500,
                  color: aoVivo ? '#fff' : '#ffd9a0',
                  '& i': {
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    ...(aoVivo
                      ? {
                          backgroundColor: '#5fe0b7',
                          boxShadow: '0 0 0 4px rgba(95, 224, 183, .28)',
                        }
                      : {
                          width: 12,
                          height: 12,
                          border: '2px solid currentColor',
                          borderRightColor: 'transparent',
                          animation: 'giraNoCheckin 1s linear infinite',
                        }),
                  },
                  '@keyframes giraNoCheckin': { to: { rotate: '1turn' } },
                  '@media (prefers-reduced-motion: reduce)': {
                    '& i': { animation: 'none' },
                  },
                }}
              >
                <i />
                {aoVivo ? 'Ao vivo' : 'Reconectando'}
              </Box>
            </Tooltip>
            <Button
              aria-haspopup="menu"
              aria-label={`Grupo: ${grupo || 'todos os grupos'}`}
              onClick={({ currentTarget }) => setMenu(currentTarget)}
              startIcon={<PeopleOutlined />}
              endIcon={<ExpandMore />}
              sx={{
                minWidth: 0,
                maxWidth: 260,
                minHeight: { xs: 44, lg: 32 },
                px: 1.5,
                py: 0,
                border: '1px solid rgba(255, 255, 255, .34)',
                borderRadius: 99,
                fontSize: 14,
                fontWeight: 500,
                color: '#fff',
                backgroundColor: PILULA,
                '&:hover': {
                  borderColor: '#fff',
                  backgroundColor: 'rgba(60, 40, 84, .8)',
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {grupo || 'Todos os grupos'}
              </Box>
            </Button>
          </Box>
        </Box>
      </Box>

      <Menu
        open={!!menu}
        anchorEl={menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 290, maxHeight: 420, mt: 0.75 } } }}
      >
        {['', ...gruposDosInscritos(todos)].map((nome) => (
          <MenuItem
            key={nome}
            selected={nome === grupo}
            onClick={() => {
              onGrupo(nome);
              setMenu(null);
            }}
            sx={{ gap: 1.5, whiteSpace: 'normal' }}
          >
            <Box component="span" sx={{ flex: 1 }}>
              {nome || 'Todos os grupos'}
            </Box>
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {filtrarPorGrupo(todos, nome).length}
            </Box>
          </MenuItem>
        ))}
      </Menu>

      <Tabs
        value={posto}
        onChange={(_, valor) => onPosto(valor)}
        variant="fullWidth"
        aria-label="Postos do check-in"
        TabIndicatorProps={{ sx: { display: 'none' } }}
        sx={{
          alignItems: 'flex-end',
          minHeight: 48,
          px: { xs: 1, md: 2 },
          backgroundColor: PILULA,
        }}
      >
        {postos.map(({ valor, nome, curto, gente }, i) => (
          <Tab
            key={valor}
            value={valor}
            aria-label={gente ? `${nome}, ${gente}` : nome}
            label={
              <>
                <i>{i + 1}</i>
                <Box
                  component="span"
                  sx={{ display: { xs: 'none', md: 'inline' } }}
                >
                  {nome}
                </Box>
                <Box component="span" sx={{ display: { md: 'none' } }}>
                  {curto}
                </Box>
                {gente > 0 && <b>{gente}</b>}
              </>
            }
            sx={{
              flexDirection: 'row',
              gap: { xs: 0.75, md: 1.25 },
              minWidth: 0,
              flexBasis: { xs: 'auto', md: 0 },
              minHeight: { xs: 44, lg: 40 },
              px: { xs: 0.5, md: 1.5 },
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
              '& i': {
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                width: 24,
                height: 24,
                border: '1.5px solid currentColor',
                borderRadius: '50%',
                fontSize: 12,
                fontStyle: 'normal',
                fontWeight: 700,
              },
              '& b': { fontSize: 13, fontWeight: 500, opacity: 0.78 },
              '&.Mui-selected': {
                fontWeight: 600,
                color: 'text.primary',
                backgroundColor: 'background.default',
                '& i': {
                  borderColor: 'primary.main',
                  color: 'primary.contrastText',
                  backgroundColor: 'primary.main',
                },
                '& b': { fontWeight: 600, color: 'primary.main', opacity: 1 },
              },
            }}
          />
        ))}
      </Tabs>
    </Box>
  );
}

export { TopoDoCheckin };
