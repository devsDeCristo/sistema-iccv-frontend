import { ReactNode } from 'react';
import {
  alpha,
  Box,
  Button,
  Card,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ArrowDownward,
  ViewColumnOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import {
  DataGrid,
  GridColDef,
  GridPreferencePanelsValue,
  ptBR,
  useGridApiRef,
} from '@mui/x-data-grid';

import CustomChip from '../../../components/customChip';
import { EsqueletoDaTabela } from '../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../components/estadoVazio';
import { UserAvatar } from '../../../components/userAvatar';
import {
  alturaAutomatica,
  cardTabelaSx,
  dataGridSx,
  linhasEmCartaoNoCelularSx,
} from '../../../components/listPageStyles';
import {
  corDoStatus,
  ICONE_DO_STATUS,
  MINISTERIOS,
  ROTULO_DO_STATUS,
} from '../constants';
import { iconeDoMinisterio, nomeDoMinisterio } from '../ministerios';
import { FiltrosDaIgreja, SolicitacaoDaIgreja } from '../types';

/** Aqui as linhas viram cartões já abaixo do `lg`: são colunas demais */
const [EM_CARTOES] = Object.values(linhasEmCartaoNoCelularSx);

const Esqueleto = () => (
  <EsqueletoDaTabela
    colunas={[
      { largura: 220, figura: [32, 32], texto: 1 },
      { largura: 148, texto: 1 },
      { texto: 2 },
      { largura: 104, texto: 1 },
      { largura: 200, selos: 1 },
      { largura: 56, botoes: 1 },
    ]}
  />
);

interface ListaDaIgrejaProps {
  /** As abas das etapas, na barra da tabela */
  abas: ReactNode;
  /** a página atual */
  solicitacoes: SolicitacaoDaIgreja[];
  /** quantas há no filtro, somando todas as páginas */
  total: number;
  carregando: boolean;
  erro: boolean;
  onTentar: () => void;
  filtros: FiltrosDaIgreja;
  /** página, tamanho, ordem e ministério: a página da tela refaz a busca */
  onFiltros: (mudou: Partial<FiltrosDaIgreja>) => void;
  onAbrir: (solicitacao: SolicitacaoDaIgreja) => void;
}

/**
 * As solicitações da igreja: a linha (ou o botão) abre a solicitação inteira.
 *
 * Página, ordem e filtro são da API: a lista não vem inteira. Por isso só a
 * data ordena e só o ministério filtra, que é o que a API sabe fazer.
 */
function ListaDaIgreja({
  abas,
  solicitacoes,
  total,
  carregando,
  erro,
  onTentar,
  filtros,
  onFiltros,
  onAbrir,
}: ListaDaIgrejaProps) {
  const theme = useTheme();
  const grade = useGridApiRef();

  const columns: GridColDef<SolicitacaoDaIgreja>[] = [
    {
      field: 'requester',
      headerName: 'Quem pediu',
      flex: 1,
      minWidth: 168,
      sortable: false,
      valueGetter: ({ row }) => row.requester.fullName,
      renderCell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap={1.5} minWidth={0}>
          <UserAvatar
            name={row.requester.fullName}
            photoUrl={row.requester.profilePhotoUrl ?? undefined}
            sx={{ width: 32, height: 32, fontSize: 12 }}
          />
          <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
            {row.requester.fullName}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'ministry',
      headerName: 'Ministério',
      width: 148,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{
            minWidth: 0,
            '& svg': { flex: 'none', fontSize: 18, color: 'primary.main' },
          }}
        >
          {iconeDoMinisterio(row.ministry)}
          <Typography sx={{ fontSize: 14 }} noWrap>
            {nomeDoMinisterio(row)}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'title',
      headerName: 'Pedido',
      flex: 2,
      minWidth: 220,
      sortable: false,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0, width: '100%' }}>
          <Stack direction="row" alignItems="baseline" gap={1}>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
              {row.title}
            </Typography>
            <Typography
              sx={{ flex: 'none', fontSize: 12, color: 'text.secondary' }}
            >
              {row.items.length}{' '}
              {row.items.length === 1 ? 'produto' : 'produtos'}
            </Typography>
          </Stack>
          <Typography
            sx={{
              display: '-webkit-box',
              overflow: 'hidden',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: { xs: '1', lg: '2' },
              fontSize: 12,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            {row.description}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Pediu em',
      width: 104,
      sortingOrder: ['desc', 'asc'],
      valueFormatter: ({ value }) =>
        new Date(value as string).toLocaleDateString('pt-BR'),
    },
    {
      field: 'status',
      headerName: 'Situação',
      // cabe o mais longo, "Aguardando tesouraria"
      width: 200,
      sortable: false,
      valueGetter: ({ row }) => ROTULO_DO_STATUS[row.status],
      renderCell: ({ row }) => {
        const Icone = ICONE_DO_STATUS[row.status];
        return (
          <CustomChip
            size="small"
            icon={<Icone />}
            label={ROTULO_DO_STATUS[row.status]}
            customColor={corDoStatus(theme, row.status)}
            sx={{ '& .MuiChip-icon': { color: 'inherit', fontSize: 16 } }}
          />
        );
      },
    },
    {
      field: 'acoes',
      headerName: 'Abrir',
      renderHeader: () => null,
      width: 56,
      sortable: false,
      hideable: false,
      align: 'center',
      renderCell: ({ row }) => (
        <Tooltip title="Abrir solicitação">
          <IconButton
            aria-label={`Abrir a solicitação ${row.title}`}
            onClick={(e) => {
              // o clique da linha também abriria: um só basta
              e.stopPropagation();
              onAbrir(row);
            }}
            sx={{
              width: { xs: 44, lg: 32 },
              height: { xs: 44, lg: 32 },
              color: 'text.secondary',
              '&:hover, &:focus-visible': { color: 'primary.main' },
            }}
          >
            <VisibilityOutlined sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  const recentes = filtros.ordem === 'desc';
  const vazio = () =>
    erro ? (
      <EstadoVazio
        solto
        modulo="solicitacoes"
        titulo="Não deu para buscar as solicitações"
        acao={
          <Button variant="outlined" onClick={onTentar}>
            Tentar de novo
          </Button>
        }
      >
        Confira a conexão e tente outra vez.
      </EstadoVazio>
    ) : (
      <EstadoVazio
        solto
        modulo="solicitacoes"
        titulo="Nenhuma solicitação aqui"
      />
    );

  return (
    <Card sx={cardTabelaSx}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ flexWrap: { xs: 'wrap', lg: 'nowrap' }, px: 1.5, py: 1.5 }}
      >
        <Box sx={{ flex: { xs: '1 0 100%', lg: '0 1 auto' }, minWidth: 0 }}>
          {abas}
        </Box>
        <TextField
          select
          value={filtros.ministerio ?? ''}
          onChange={({ target }) =>
            onFiltros({ ministerio: target.value || undefined, page: 1 })
          }
          SelectProps={{ displayEmpty: true }}
          inputProps={{ 'aria-label': 'Ministério' }}
          sx={{
            flex: { xs: 1, sm: 'none' },
            width: { sm: 220, lg: 176 },
            minWidth: 0,
            ml: { lg: 'auto' },
          }}
        >
          <MenuItem value="">Todos os ministérios</MenuItem>
          {MINISTERIOS.map((ministerio) => (
            <MenuItem key={ministerio} value={ministerio}>
              {ministerio}
            </MenuItem>
          ))}
        </TextField>
        {/* sem o cabeçalho da tabela, a ordem muda por aqui */}
        <Button
          color="inherit"
          startIcon={
            <ArrowDownward
              sx={{
                transition: 'transform .2s',
                transform: recentes ? 'none' : 'rotate(180deg)',
              }}
            />
          }
          onClick={() =>
            onFiltros({ ordem: recentes ? 'asc' : 'desc', page: 1 })
          }
          sx={{
            display: { lg: 'none' },
            flex: 'none',
            fontSize: 13,
            color: 'text.secondary',
          }}
        >
          {recentes ? 'Mais novas' : 'Mais antigas'}
        </Button>
        <Tooltip title="Colunas">
          <IconButton
            aria-label="Escolher as colunas"
            onClick={() =>
              grade.current.showPreferences(GridPreferencePanelsValue.columns)
            }
            sx={{
              flex: 'none',
              width: { xs: 44, lg: 36 },
              height: { xs: 44, lg: 36 },
              ml: { xs: 'auto', lg: 0 },
            }}
          >
            <ViewColumnOutlined sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      </Stack>

      <DataGrid
        ignoreDiacritics
        apiRef={grade}
        rows={solicitacoes}
        columns={columns}
        loading={carregando}
        getRowHeight={alturaAutomatica}
        columnHeaderHeight={40}
        autoHeight
        // os cartões precisam de todas as colunas montadas
        disableVirtualization
        disableColumnMenu
        disableRowSelectionOnClick
        onRowClick={({ row }) => onAbrir(row)}
        paginationMode="server"
        rowCount={total}
        pageSizeOptions={[25, 50]}
        // a grade conta as páginas a partir de 0; a API, de 1
        paginationModel={{ page: filtros.page - 1, pageSize: filtros.limit }}
        onPaginationModelChange={({ page, pageSize }) =>
          onFiltros({ page: page + 1, limit: pageSize })
        }
        sortingMode="server"
        sortModel={[{ field: 'createdAt', sort: filtros.ordem }]}
        onSortModelChange={([coluna]) =>
          onFiltros({ ordem: coluna?.sort === 'asc' ? 'asc' : 'desc', page: 1 })
        }
        slots={{
          loadingOverlay: Esqueleto,
          noRowsOverlay: vazio,
        }}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        sx={[
          dataGridSx(theme),
          {
            '--DataGrid-overlayHeight': carregando ? '616px' : '240px',
            '& .MuiDataGrid-row': {
              position: 'relative',
              cursor: 'pointer',
              '&::before': {
                content: '""',
                position: 'absolute',
                zIndex: 1,
                left: 0,
                top: 8,
                bottom: 8,
                width: 4,
                borderRadius: '0 4px 4px 0',
                backgroundColor: 'secondary.main',
                transform: 'scaleY(0)',
                transition: 'transform .25s cubic-bezier(.3, 1.3, .5, 1)',
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                },
              },
              '&:hover::before': { transform: 'none' },
              '&:hover': {
                backgroundColor: alpha(theme.palette.secondary.main, 0.08),
              },
            },
            '& .MuiDataGrid-row > .MuiDataGrid-cell': {
              minHeight: '56px !important',
              py: 1,
            },
            [theme.breakpoints.down('lg')]: {
              '& .MuiDataGrid-columnHeaders': {
                minHeight: '1px !important',
                height: 1,
                '& > *': { display: 'none' },
              },
              ...(solicitacoes.length > 0 && {
                ...EM_CARTOES,
                '& .MuiDataGrid-row': {
                  ...EM_CARTOES['& .MuiDataGrid-row'],
                  position: 'relative',
                  cursor: 'pointer',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  columnGap: 1.5,
                  rowGap: 0.25,
                  pt: 1.5,
                  pb: 0.5,
                  pl: 2,
                  pr: 1,
                  // embaixo do nome, e não da foto
                  '& > [data-field=title], & > [data-field=ministry]': {
                    pl: '44px !important',
                  },
                  '& > [data-field=requester]': { order: -3, flex: '1 1 0' },
                  '& > [data-field=status]': {
                    order: -2,
                    flex: 'none',
                    pr: '8px !important',
                  },
                  '& > [data-field=title]': { order: -1, flex: '1 0 100%' },
                  '& > [data-field=createdAt]': {
                    flex: 1,
                    fontSize: 13,
                    color: 'text.secondary',
                  },
                },
              }),
            },
          },
        ]}
      />
    </Card>
  );
}

export { ListaDaIgreja };
