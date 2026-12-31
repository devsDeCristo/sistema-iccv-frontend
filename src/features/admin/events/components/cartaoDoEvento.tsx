import { Box, Checkbox, Typography, useTheme } from '@mui/material';
import { CalendarMonthOutlined, PlaceOutlined } from '@mui/icons-material';
import {
  gridColumnVisibilityModelSelector,
  GridRenderCellParams,
  GridRowProps,
  useGridApiContext,
  useGridSelector,
} from '@mui/x-data-grid';
import { Link } from 'react-router-dom';
import {
  furos,
  linhaDoPicote,
  sombraDoIngresso,
} from '../../../events/components/ingresso';
import { veu } from '../../../events/identidadeDoEvento';
import { formatarPeriodo } from '../../../events/utils';
import { EVENT_TYPE_LABELS, ICONE_DO_TIPO } from '../constants';
import { Event } from '../types';
import { estruturaDoEvento } from '../utils/naLista';
import {
  CapaNaLista,
  FaseDoEvento,
  InscritosDoEvento,
  SeloDoStatus,
  useTonsNaLista,
} from './pecasDaLista';

/**
 * A linha da tabela em forma de ingresso: capa, corpo, picote e canhoto.
 * Continua sendo uma linha do DataGrid (`slots.row`): busca, colunas, filtros,
 * marcados e páginas são os mesmos nas duas visões.
 */
export function CartaoDoEvento({ rowId, row, selected }: GridRowProps) {
  const theme = useTheme();
  const apiRef = useGridApiContext();
  const visiveis = useGridSelector(apiRef, gridColumnVisibilityModelSelector);
  const event = row as Event;
  const { cor, texto } = useTonsNaLista(event);
  const ve = (coluna: string) => visiveis[coluna] !== false;

  const tipo = event.type ?? 'CURSILHO';
  const Tipo = ICONE_DO_TIPO[tipo] ?? ICONE_DO_TIPO.CURSILHO;
  const estrutura = estruturaDoEvento(event);

  const { paper } = theme.palette.background;
  const papel = {
    backgroundColor: selected
      ? `color-mix(in srgb, ${theme.palette.primary.main} 11%, ${paper})`
      : event.status === 'INACTIVE'
        ? `color-mix(in srgb, ${theme.palette.text.secondary} 7%, ${paper})`
        : paper,
  };

  return (
    <Box
      role="row"
      data-id={rowId}
      aria-selected={selected}
      sx={{
        position: 'relative',
        isolation: 'isolate',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        filter: sombraDoIngresso(theme),
        // o papel colorido de trás, que aparece torto no marcado e no mouse
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          zIndex: -1,
          borderRadius: '14px',
          backgroundColor: cor,
          opacity: selected ? 1 : 0,
          rotate: selected ? '-1.6deg' : 'none',
          transformOrigin: '0 100%',
          transition: 'rotate .4s cubic-bezier(.34, 1.3, .64, 1), opacity .12s',
        },
        '&:hover::before': {
          opacity: 1,
          rotate: selected ? '-1.6deg' : '-1.1deg',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&::before': { transition: 'none' },
        },
      }}
    >
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '14px 14px 0 0',
          overflow: 'hidden',
          ...papel,
          ...furos('baixo'),
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <CapaNaLista event={event} logo={72} sx={{ height: 112 }} />
          <Checkbox
            checked={!!selected}
            onChange={(_, marcar) => apiRef.current.selectRow(rowId, marcar)}
            inputProps={{ 'aria-label': `Marcar ${event.name}` }}
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: 44,
              height: 44,
              // caixa branca: precisa aparecer em cima de qualquer capa
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 12,
                borderRadius: '5px',
                backgroundColor: '#fff',
                boxShadow: '0 0 0 3px rgba(255, 255, 255, .75)',
              },
              '& svg': { position: 'relative', color: '#6B3A8C' },
            }}
          />
          {ve('type') && (
            <Box
              sx={{
                position: 'absolute',
                left: 8,
                bottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1,
                py: '3px',
                borderRadius: '7px',
                color: '#fff',
                backgroundColor: veu(0.8),
                fontSize: 13,
                fontWeight: 600,
                '& svg': { fontSize: 16 },
              }}
            >
              <Tipo />
              {EVENT_TYPE_LABELS[tipo]}
            </Box>
          )}
        </Box>

        <Box sx={{ px: 2, pt: 1.5 }}>
          <FaseDoEvento event={event} />
          <Typography
            component="h3"
            sx={{
              mt: '3px',
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.2,
              overflowWrap: 'anywhere',
              '& a': { color: 'inherit', textDecoration: 'none' },
              '& a:hover': { color: texto },
            }}
          >
            <Link to={`/admin/eventos/${event.id}/detalhes/usuarios`}>
              {event.name}
            </Link>
          </Typography>
          <Box
            sx={{
              mt: 0.75,
              fontSize: 14,
              color: 'text.secondary',
              '& > span': { display: 'flex', alignItems: 'center', gap: 1 },
              '& svg': { fontSize: 18, color: texto },
            }}
          >
            {ve('startDate') && (
              <span>
                <CalendarMonthOutlined />
                {formatarPeriodo(event.startDate, event.endDate, {
                  comAno: true,
                })}
              </span>
            )}
            {ve('location') && event.data?.localName && (
              <span>
                <PlaceOutlined />
                {event.data.localName}
              </span>
            )}
          </Box>
        </Box>

        <Box sx={{ mt: 'auto', px: 2, pt: 1.5, pb: 2 }}>
          {ve('users') && <InscritosDoEvento event={event} porExtenso />}
          {ve('modulos') && (
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '2px 12px',
                mt: 1,
                fontSize: 13,
                color: 'text.secondary',
                '& > span': { display: 'flex', alignItems: 'center', gap: 0.5 },
                '& svg': { fontSize: 18 },
                '& b': { fontSize: 14, fontWeight: 600, color: 'text.primary' },
              }}
            >
              {estrutura.map(({ chave, quantos, nome, Icone }) => (
                <span key={chave}>
                  <Icone />
                  <b>{quantos}</b> {nome}
                </span>
              ))}
              {!estrutura.length && 'Sem quartos, equipes ou transporte'}
            </Box>
          )}
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          minHeight: 56,
          pl: 2,
          pr: 1,
          borderTop: linhaDoPicote(theme),
          borderRadius: '0 0 14px 14px',
          ...papel,
          ...furos('cima'),
        }}
      >
        {ve('status') && <SeloDoStatus status={event.status} />}
        <Box sx={{ ml: 'auto' }}>
          {apiRef.current
            .getColumn('actions')
            .renderCell?.(
              apiRef.current.getCellParams(
                rowId,
                'actions'
              ) as GridRenderCellParams
            )}
        </Box>
      </Box>
    </Box>
  );
}
