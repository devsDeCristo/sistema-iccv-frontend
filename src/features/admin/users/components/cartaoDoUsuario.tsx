import { ReactNode } from 'react';
import { alpha, Box, Checkbox, Stack } from '@mui/material';
import {
  gridColumnVisibilityModelSelector,
  GridRenderCellParams,
  GridRowProps,
  useGridApiContext,
  useGridSelector,
} from '@mui/x-data-grid';
import { User } from '../../../../types/user';
import { formatCPF, formatDate, formatDateTime } from '../../../../utils';
import {
  AvisosDaConta,
  ContatoDoUsuario,
  Copiavel,
  EventosDoUsuario,
  NomeDoUsuario,
  PermissoesDoUsuario,
  RostoDoUsuario,
} from './celulasDoUsuario';
import { eventosEmAberto } from '../utils';

/**
 * A linha da tabela em forma de crachá. Continua sendo uma linha do DataGrid
 * (`slots.row`): busca, colunas, filtros, marcados e páginas são os mesmos nas
 * duas visões.
 */
function CartaoDoUsuario({ rowId, row, selected }: GridRowProps) {
  const apiRef = useGridApiContext();
  const visiveis = useGridSelector(apiRef, gridColumnVisibilityModelSelector);
  const user = row as User;
  const ve = (coluna: string) => visiveis[coluna] !== false;

  const linhas: [string, string, ReactNode][] = [
    ['cpf', 'CPF', <Copiavel key="cpf">{formatCPF(user.cpf)}</Copiavel>],
    ['birthday', 'Nascimento', user.birthday && formatDate(user.birthday)],
    ['religion', 'Religião', user.religion],
    ['createdAt', 'Cadastro', formatDateTime(user.createdAt).replace(',', '')],
    ['notes', 'Observações', user.notes],
    [
      'events',
      'Eventos',
      eventosEmAberto(user).length > 0 && (
        <EventosDoUsuario key="eventos" user={user} />
      ),
    ],
  ];

  return (
    <Box
      role="row"
      data-id={rowId}
      aria-selected={selected}
      sx={(theme) => ({
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--folga)',
        px: 1.5,
        pt: 'calc(var(--folga) + 12px)',
        pb: 1,
        minWidth: 0,
        border: '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        borderRadius: 3,
        backgroundColor: selected
          ? alpha(theme.palette.primary.main, 0.07)
          : 'background.paper',
        fontSize: 13,
        transition: 'border-color .2s, translate .25s, box-shadow .25s',
        // o furo do crachá
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 8,
          left: 'calc(50% - 16px)',
          width: 32,
          height: 5,
          borderRadius: '3px',
          backgroundColor: alpha(theme.palette.secondary.main, 0.34),
        },
        '&:hover': {
          translate: '0 -2px',
          borderColor: selected
            ? 'primary.main'
            : alpha(theme.palette.secondary.main, 0.5),
          boxShadow: '0 10px 24px -14px rgba(40,24,50,.4)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
          '&:hover': { translate: 'none' },
        },
      })}
    >
      <Stack direction="row" alignItems="center" gap={1.5}>
        <RostoDoUsuario user={user} />
        <Stack alignItems="flex-start" sx={{ flex: 1, minWidth: 0 }}>
          <NomeDoUsuario user={user} />
        </Stack>
        <Box sx={{ mr: -0.5 }}>
          {apiRef.current
            .getColumn('actions')
            .renderCell?.(
              apiRef.current.getCellParams(
                rowId,
                'actions'
              ) as GridRenderCellParams
            )}
        </Box>
      </Stack>
      <AvisosDaConta user={user} />

      <Stack gap={0.5} sx={{ mb: 'auto' }}>
        {ve('contato') && <ContatoDoUsuario user={user} />}
        {linhas.map(
          ([coluna, rotulo, valor]) =>
            ve(coluna) &&
            valor && (
              <Box
                key={coluna}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '72px minmax(0, 1fr)',
                  gap: 1,
                  lineHeight: '20px',
                  overflowWrap: 'anywhere',
                }}
              >
                <Box
                  component="span"
                  sx={{ fontSize: 12, color: 'text.secondary' }}
                >
                  {rotulo}
                </Box>
                <Box sx={{ minWidth: 0 }}>{valor}</Box>
              </Box>
            )
        )}
      </Stack>

      <Stack
        direction="row"
        alignItems="center"
        gap={0.5}
        sx={{ pt: 0.5, borderTop: '1px solid', borderColor: 'divider' }}
      >
        <Checkbox
          checked={!!selected}
          onChange={(_, marcar) => apiRef.current.selectRow(rowId, marcar)}
          inputProps={{ 'aria-label': `Marcar ${user.fullName}` }}
          sx={{ ml: -1, p: { xs: 1.25, lg: 0.75 } }}
        />
        {ve('role') && <PermissoesDoUsuario user={user} />}
      </Stack>
    </Box>
  );
}

export { CartaoDoUsuario };
