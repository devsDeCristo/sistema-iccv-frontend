import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  IconButton,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  GridView,
  Key,
  MoreVert,
  TableRowsOutlined,
} from '@mui/icons-material';
import {
  DataGrid,
  GridColDef,
  gridFilteredSortedRowIdsSelector,
  GridGetRowsToExportParams,
  GridRowId,
  GridRowSelectionModel,
  GridSortModel,
  ptBR,
  selectedGridRowsSelector,
} from '@mui/x-data-grid';
import { BarraDaTabela } from '../../../../components/barraDaTabela';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import {
  cardTabelaSx,
  dataGridSx,
} from '../../../../components/listPageStyles';
import { useRole } from '../../../../hooks/useRole';
import { User } from '../../../../types/user';
import {
  dataDoCalendario,
  formatCPF,
  formatPhoneNumber,
  removeMask,
  semAcento,
} from '../../../../utils';
import { useGetUsers } from '../api/getUsers';
import { eventosEmAberto, permissoesDaPessoa } from '../utils';
import { CartaoDoUsuario } from './cartaoDoUsuario';
import {
  AvisosDaConta,
  ContatoDoUsuario,
  Copiavel,
  EventosDoUsuario,
  NomeDoUsuario,
  PermissoesDoUsuario,
  RostoDoUsuario,
} from './celulasDoUsuario';
import { MenuDoUsuario } from './menuDoUsuario';
import { ModalBloqueio } from './modalBloqueio';
import { ModalEditRole } from './modalEditRole';
import { ModalExcluirConta } from './modalExcluirConta';
import { ModalPermissaoEmMassa } from './modalPermissaoEmMassa';

/** Nos cards não há cabeçalho de coluna para clicar: a ordem sai daqui */
const ORDENS = [
  ['fullName asc', 'Nome, de A a Z'],
  ['fullName desc', 'Nome, de Z a A'],
  ['createdAt desc', 'Cadastro mais recente'],
  ['createdAt asc', 'Cadastro mais antigo'],
  ['birthday desc', 'Mais novos'],
  ['birthday asc', 'Mais velhos'],
  ['events asc', 'Eventos'],
  ['role asc', 'Permissão'],
];

/**
 * Exporta a seleção quando existe e, sem seleção, tudo o que o filtro deixou na
 * tela — mesma regra das listas de evento.
 */
const getSelectedRowsToExport = ({
  apiRef,
}: GridGetRowsToExportParams): GridRowId[] => {
  const selectedRowIds = selectedGridRowsSelector(apiRef);
  if (selectedRowIds.size > 0) {
    return Array.from(selectedRowIds.keys());
  }

  return gridFilteredSortedRowIdsSelector(apiRef);
};

/** As linhas viram uma grade de cards; as medidas em linha do DataGrid saem */
const emCardsSx = {
  '& .MuiDataGrid-columnHeaders': {
    border: 0,
    '& .MuiDataGrid-columnHeadersInner': { transform: 'none !important' },
    '& .MuiDataGrid-columnHeader:not([data-field="__check__"])': {
      display: 'none',
    },
    '& .MuiDataGrid-columnHeader[data-field="__check__"]': {
      overflow: 'visible',
      justifyContent: 'flex-start',
      pl: { xs: 1, sm: 1.5 },
      '& .MuiDataGrid-columnHeaderDraggableContainer': { width: 'auto' },
      '&::after': {
        content: '"Marcar todos"',
        fontSize: 13,
        whiteSpace: 'nowrap',
        color: 'text.secondary',
      },
    },
  },
  '& .MuiDataGrid-virtualScroller': {
    height: 'auto !important',
    overflow: 'visible !important',
  },
  '& .MuiDataGrid-virtualScrollerContent': {
    width: '100% !important',
    height: 'auto !important',
    minHeight: '0 !important',
  },
  '& .MuiDataGrid-virtualScrollerRenderZone': {
    '--folga': '8px',
    position: 'static',
    transform: 'none !important',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(248px, 100%), 1fr))',
    gap: 1.5,
    width: '100%',
    px: { xs: 1.5, sm: 2 },
    pt: 0.5,
    pb: 2,
  },
  '&.MuiDataGrid-root--densityCompact .MuiDataGrid-virtualScrollerRenderZone': {
    '--folga': '4px',
  },
  '&.MuiDataGrid-root--densityComfortable .MuiDataGrid-virtualScrollerRenderZone':
    { '--folga': '12px' },
};

function EsqueletoEmTabela() {
  return (
    <EsqueletoDaTabela
      linhas={5}
      colunas={[
        { largura: 44 },
        { figura: [32, 32], texto: 2 },
        { largura: 116, texto: 1 },
        { texto: 2 },
        { largura: 96, texto: 1 },
        { selos: 1 },
        { selos: 1 },
        { largura: 128, texto: 2 },
      ]}
    />
  );
}

function EsqueletoEmCards() {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(248px, 100%), 1fr))',
        gap: 1.5,
        height: '100%',
        overflow: 'hidden',
        px: { xs: 1.5, sm: 2 },
        maskImage: 'linear-gradient(#000 60%, transparent)',
      }}
    >
      {Array.from({ length: 4 }, (_, i) => (
        <Stack
          key={i}
          gap={1}
          sx={{
            p: 1.5,
            pt: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
          }}
        >
          <Stack direction="row" alignItems="center" gap={1.5}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton width={96} height={20} />
          </Stack>
          {[120, 168, 140, 100, 152].map((largura) => (
            <Skeleton key={largura} width={largura} height={18} />
          ))}
        </Stack>
      ))}
    </Box>
  );
}

/**
 * Os usuários numa tabela ou em cards — um crachá por pessoa. É o mesmo
 * DataGrid nas duas visões, e no celular são sempre cards.
 */
function List() {
  const theme = useTheme();
  const telaGrande = useMediaQuery(theme.breakpoints.up('lg'));
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const { isAdmin, isSuperAdmin } = useRole();
  const { data, isLoading, isError, refetch } = useGetUsers({});

  const [busca, setBusca] = useState('');
  const [escolhida, setEscolhida] = useState<'tabela' | 'cards' | null>(null);
  const [ordem, setOrdem] = useState<GridSortModel>([]);
  const [colunas, setColunas] = useState<Record<string, boolean>>({
    birthday: false,
    notes: false,
  });
  const [filtro, setFiltro] = useState<{ items: any[] }>({ items: [] });
  /** marcados na lista: alimentam a barra flutuante e a exportação */
  const [selecionados, setSelecionados] = useState<GridRowSelectionModel>([]);
  const [menu, setMenu] = useState<{ user: User; ancora: HTMLElement } | null>(
    null
  );
  const [janela, setJanela] = useState<{
    qual: 'permissoes' | 'bloqueio' | 'excluir' | 'emMassa';
    user?: User;
  } | null>(null);
  const naJanela = (qual: string) =>
    (janela?.qual === qual && janela.user) || null;

  const emCards =
    celular || (escolhida ?? (telaGrande ? '' : 'cards')) === 'cards';

  const todos = useMemo(
    () => (Array.isArray(data) ? (data as User[]) : []),
    [data]
  );
  const usuarios = useMemo(() => {
    const termo = semAcento(busca.trim());
    const digitos = removeMask(busca);
    return todos.filter(
      (user) =>
        semAcento(user.fullName).includes(termo) ||
        semAcento(user.badgeName).includes(termo) ||
        (!!digitos && user.cpf?.includes(digitos))
    );
  }, [todos, busca]);

  const columns: GridColDef<User>[] = [
    {
      field: 'fullName',
      headerName: 'Nome/Crachá',
      flex: 1.6,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap={1.25} minWidth={0}>
          <RostoDoUsuario user={row} />
          <Stack alignItems="flex-start" minWidth={0}>
            <NomeDoUsuario user={row} />
            <AvisosDaConta user={row} />
          </Stack>
        </Stack>
      ),
    },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 116,
      renderCell: ({ row }) => <Copiavel>{formatCPF(row.cpf)}</Copiavel>,
    },
    {
      field: 'birthday',
      cellClassName: 'celula-numerica',
      headerName: 'Data de nascimento',
      width: 156,
      type: 'date',
      valueGetter: ({ row }) => dataDoCalendario(row.birthday),
      valueFormatter: ({ value }) =>
        value ? (value as Date).toLocaleDateString('pt-BR') : '',
    },
    {
      field: 'contato',
      headerName: 'Contato',
      flex: 1,
      minWidth: 188,
      // a linha não tem `contato`: sem isto o filtro e a ordenação da coluna
      // não tinham o que comparar
      valueGetter: ({ row }) =>
        [formatPhoneNumber(row.cellphone), row.email]
          .filter(Boolean)
          .join(' · '),
      renderCell: ({ row }) => <ContatoDoUsuario user={row} />,
    },
    { field: 'religion', headerName: 'Religião', width: 96 },
    {
      field: 'events',
      headerName: 'Eventos',
      flex: 1.1,
      minWidth: 136,
      valueGetter: ({ row }) =>
        eventosEmAberto(row)
          .map((evento) => evento.name)
          .join(', '),
      renderCell: ({ row }) => <EventosDoUsuario user={row} />,
    },
    { field: 'notes', headerName: 'Observações', flex: 1, minWidth: 136 },
    {
      field: 'role',
      headerName: 'Permissão',
      flex: 1.1,
      minWidth: 188,
      // o texto dos chips: com o número do perfil no valor, filtrar "Admin"
      // não achava ninguém, e ordenar seguia o número
      valueGetter: ({ row }) =>
        permissoesDaPessoa(row, isSuperAdmin)
          .map(({ texto }) => texto)
          .join(', '),
      renderCell: ({ row }) => <PermissoesDoUsuario user={row} />,
    },
    {
      field: 'createdAt',
      cellClassName: 'celula-numerica',
      headerName: 'Cadastrado em',
      type: 'dateTime',
      width: 128,
      valueGetter: ({ row }) =>
        row.createdAt ? new Date(row.createdAt) : null,
      renderCell: ({ value }) =>
        value && (
          <Box>
            {value.toLocaleDateString('pt-BR')}
            <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
              {value.toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Box>
          </Box>
        ),
    },
    {
      field: 'actions',
      headerName: '',
      sortable: false,
      filterable: false,
      hideable: false,
      disableExport: true,
      width: 48,
      renderCell: ({ row }) => (
        <Tooltip title="Opções">
          <IconButton
            aria-label={`Opções de ${row.fullName}`}
            aria-haspopup="menu"
            onClick={(event) =>
              setMenu({ user: row, ancora: event.currentTarget })
            }
            sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
          >
            <MoreVert sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  if (isError && !data) {
    return (
      <EstadoVazio
        modulo="usuarios"
        titulo="Não deu para buscar os usuários"
        acao={
          <Button variant="outlined" size="large" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        }
      >
        Confira a conexão e tente outra vez.
      </EstadoVazio>
    );
  }

  const semNinguem = () => (
    <EstadoVazio
      solto
      modulo="usuarios"
      titulo="Nenhum usuário encontrado"
      acao={
        <Button
          variant="outlined"
          size="large"
          onClick={() => {
            setBusca('');
            setFiltro({ items: [] });
          }}
        >
          Limpar busca
        </Button>
      }
    >
      Confira o nome, o CPF ou o filtro.
    </EstadoVazio>
  );

  return (
    <Card
      sx={{
        ...cardTabelaSx,
        // o lugar da barra flutuante no fim da página: a página rola o
        // bastante para a lista e a paginação saírem de trás dela
        mb: selecionados.length ? { xs: 5.5, sm: 6.5 } : 0,
      }}
    >
      <BarraDeSelecao
        quantos={selecionados.length}
        pessoas={todos.filter(({ id }) => selecionados.includes(id))}
        rotuloDaRegiao="Usuários selecionados"
        acao={
          isAdmin
            ? {
                rotulo: 'Editar permissão',
                rotuloCurto: 'Permissão',
                icone: <Key />,
                onClick: () => setJanela({ qual: 'emMassa' }),
              }
            : undefined
        }
        onLimpar={() => setSelecionados([])}
      />
      <DataGrid
        rows={usuarios}
        columns={columns}
        loading={isLoading}
        autoHeight
        // a linha cresce com os chips de eventos, que quebram em várias linhas
        getRowHeight={() => 'auto'}
        columnHeaderHeight={44}
        disableVirtualization={emCards}
        // marcar é pela caixa, e não pelo clique na linha: as células copiam
        // o valor no clique, e cada cópia marcaria a pessoa sem querer
        checkboxSelection
        disableRowSelectionOnClick
        rowSelectionModel={selecionados}
        onRowSelectionModelChange={setSelecionados}
        // a busca esconde linhas, mas não desmarca quem já foi marcado
        keepNonExistentRowsSelected
        // a contagem fica na barra flutuante
        hideFooterSelectedRowCount
        sortModel={ordem}
        onSortModelChange={setOrdem}
        filterModel={filtro}
        onFilterModelChange={setFiltro}
        columnVisibilityModel={colunas}
        onColumnVisibilityModelChange={setColunas}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
        slots={{
          toolbar: BarraDaTabela,
          noRowsOverlay: semNinguem,
          noResultsOverlay: semNinguem,
          loadingOverlay: emCards ? EsqueletoEmCards : EsqueletoEmTabela,
          ...(emCards && { row: CartaoDoUsuario }),
        }}
        slotProps={{
          toolbar: {
            busca,
            onBusca: setBusca,
            exemplo: 'Pesquisar usuário por nome ou CPF',
            ocultas: Object.values(colunas).filter((visivel) => !visivel)
              .length,
            antes: emCards && (
              <TextField
                select
                size="small"
                value={ordem[0] ? `${ordem[0].field} ${ordem[0].sort}` : ''}
                onChange={({ target }) => {
                  const [field, sort] = target.value.split(' ');
                  setOrdem(field ? [{ field, sort: sort as 'asc' }] : []);
                }}
                SelectProps={{ displayEmpty: true }}
                inputProps={{ 'aria-label': 'Ordenar' }}
                sx={{
                  width: { xs: '100%', sm: 208 },
                  order: { sm: 1, lg: 0 },
                }}
              >
                <MenuItem value="">Ordenar</MenuItem>
                {ORDENS.map(([valor, rotulo]) => (
                  <MenuItem key={valor} value={valor}>
                    {rotulo}
                  </MenuItem>
                ))}
              </TextField>
            ),
            depois: !celular && (
              <ToggleButtonGroup
                exclusive
                size="small"
                aria-label="Visão"
                value={emCards ? 'cards' : 'tabela'}
                onChange={(_, visao) => visao && setEscolhida(visao)}
                sx={{
                  ml: { sm: 'auto', lg: 0.5 },
                  '& svg': { fontSize: 20 },
                }}
              >
                <ToggleButton value="tabela" aria-label="Tabela" title="Tabela">
                  <TableRowsOutlined />
                </ToggleButton>
                <ToggleButton value="cards" aria-label="Cards" title="Cards">
                  <GridView />
                </ToggleButton>
              </ToggleButtonGroup>
            ),
            printOptions: { getRowsToExport: getSelectedRowsToExport },
          },
        }}
        sx={[
          dataGridSx(theme),
          {
            '--DataGrid-overlayHeight': isLoading ? '280px' : '260px',
            '& .MuiDataGrid-cell, & .MuiDataGrid-columnHeader': { px: 0.75 },
            '& .MuiDataGrid-row--dynamicHeight > .MuiDataGrid-cell': {
              minHeight: 56,
              py: 1,
              fontSize: 13,
            },
            '&.MuiDataGrid-root--densityCompact .MuiDataGrid-row > .MuiDataGrid-cell':
              { minHeight: 44, py: 0.5 },
            '&.MuiDataGrid-root--densityComfortable .MuiDataGrid-row > .MuiDataGrid-cell':
              { minHeight: 72, py: 2 },
            // a seta de ordenar à vista em toda coluna, e não só com o mouse
            '& .MuiDataGrid-columnHeader--sortable .MuiDataGrid-iconButtonContainer':
              { visibility: 'visible', width: 'auto' },
            '& .MuiDataGrid-columnHeader--sortable:not(.MuiDataGrid-columnHeader--sorted) .MuiDataGrid-sortIcon':
              { opacity: 0.5 },
          },
          emCards && emCardsSx,
        ]}
        localeText={{
          ...ptBR.components.MuiDataGrid.defaultProps.localeText,
          MuiTablePagination: {
            labelRowsPerPage: 'Linhas por página',
            labelDisplayedRows: ({ from, to, count }) =>
              `${from}–${to} de ${count}`,
          },
        }}
      />

      <MenuDoUsuario
        aberto={menu}
        onFechar={() => setMenu(null)}
        onPermissoes={(user) => setJanela({ qual: 'permissoes', user })}
        onBloqueio={(user) => setJanela({ qual: 'bloqueio', user })}
        onExcluir={(user) => setJanela({ qual: 'excluir', user })}
      />
      <ModalPermissaoEmMassa
        open={janela?.qual === 'emMassa'}
        userIds={selecionados.map(String)}
        pessoas={todos.filter(({ id }) => selecionados.includes(id))}
        onClose={() => setJanela(null)}
        onConcluir={(recusados) => {
          setJanela(null);
          setSelecionados(recusados);
        }}
      />
      <ModalBloqueio
        user={naJanela('bloqueio')}
        onFechar={() => setJanela(null)}
      />
      <ModalExcluirConta
        user={naJanela('excluir')}
        onFechar={() => setJanela(null)}
      />
      <ModalEditRole
        open={!!naJanela('permissoes')}
        user={naJanela('permissoes')}
        handleClose={() => setJanela(null)}
        userId={naJanela('permissoes')?.id ?? ''}
      />
    </Card>
  );
}

export { List };
