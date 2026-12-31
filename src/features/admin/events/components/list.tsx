import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Add,
  FileDownloadOutlined,
  MoreVert,
  PublishedWithChangesOutlined,
} from '@mui/icons-material';
import {
  DataGrid,
  GridColDef,
  GridRowSelectionModel,
  GridSortModel,
  ptBR,
  useGridApiRef,
} from '@mui/x-data-grid';
import { Link } from 'react-router-dom';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import {
  alturaAutomatica,
  dataGridSx,
} from '../../../../components/listPageStyles';
import { Buscando } from '../../../../components/loading';
import { useFiltroSalvo } from '../../../../hooks/useFiltroSalvo';
import { useRole } from '../../../../hooks/useRole';
import { formatDate, semAcento } from '../../../../utils';
import {
  linhaDoPicote,
  sombraDoIngresso,
} from '../../../events/components/ingresso';
import { useGetEvents } from '../api/getEvents';
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from '../constants';
import { Event, EventPeriodFilter, EventStatusFilter } from '../types';
import { faseDoEvento } from '../utils/eventStatus';
import { estruturaDoEvento, periodoCurto } from '../utils/naLista';
import { BarraDaLista } from './barraDaLista';
import { CartaoDoEvento } from './cartaoDoEvento';
import { FiltrosDaLista, VisaoDaLista } from './filtrosDaLista';
import { JanelaDoEvento, MenuDoEvento } from './menuDoEvento';
import { ModalClonarEvento } from './modalClonarEvento';
import { ModalDeleteEvent } from './modalDeleteEvent';
import { ModalRelatorioDeInscricoes } from './modalRelatorioDeInscricoes';
import { ModalStatusEmMassa } from './modalStatusEmMassa';
import {
  CapaNaLista,
  FaseDoEvento,
  InscritosDoEvento,
  SeloDoStatus,
} from './pecasDaLista';

const ehTexto = (valor: unknown): valor is string => typeof valor === 'string';

/** Só passa a lista de opções que ainda existem; senão o filtro volta ao padrão */
const listaDe =
  <T extends string>(opcoes: T[]) =>
  (valor: unknown): valor is T[] =>
    Array.isArray(valor) && valor.every((item) => opcoes.includes(item));

const ehStatus = listaDe<EventStatusFilter>(['active', 'inactive', 'test']);
const ehPeriodo = listaDe<EventPeriodFilter>([
  'ongoing',
  'upcoming',
  'finished',
]);
const ehVisao = (valor: unknown): valor is VisaoDaLista =>
  valor === 'cards' || valor === 'tabela';

const ORDEM_DA_FASE = { ongoing: 0, upcoming: 1, finished: 2 };

/** O que acontece agora, os próximos e os encerrados, do mais perto ao longe */
function naOrdem(a: Event, b: Event) {
  const [faseA, faseB] = [faseDoEvento(a), faseDoEvento(b)];
  if (faseA !== faseB) return ORDEM_DA_FASE[faseA] - ORDEM_DA_FASE[faseB];
  const diferenca =
    new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
  return faseA === 'finished' ? -diferenca : diferenca;
}

const GRADE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
  gap: 2,
};

/** As linhas viram uma grade de ingressos; as medidas do DataGrid saem */
const emCardsSx = {
  '& .MuiDataGrid-main': { overflow: 'visible' },
  '& .MuiDataGrid-columnHeaders': { display: 'none' },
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
    ...GRADE,
    position: 'static',
    transform: 'none !important',
    width: '100%',
  },
};

function EsqueletoEmTabela() {
  return (
    <EsqueletoDaTabela
      colunas={[
        { largura: 48 },
        { figura: [52, 40], texto: 2 },
        { largura: 184, texto: 2 },
        { largura: 148, texto: 1 },
        { largura: 172, texto: 2 },
        { largura: 96, selos: 1 },
        { largura: 56, botoes: 1 },
      ]}
    />
  );
}

function EsqueletoEmIngressos() {
  return (
    <Box
      aria-hidden
      sx={{
        ...GRADE,
        height: 1,
        overflow: 'hidden',
        maskImage: 'linear-gradient(#000 60%, transparent)',
      }}
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Box
          key={i}
          sx={{
            height: 372,
            borderRadius: '14px',
            overflow: 'hidden',
            bgcolor: 'background.paper',
          }}
        >
          <Skeleton variant="rectangular" height={112} />
          <Box sx={{ px: 2, py: 1.5 }}>
            {['36%', '60%', '72%', '48%', '40%'].map((largura) => (
              <Skeleton key={largura} width={largura} height={26} />
            ))}
            <Skeleton height={16} />
            <Skeleton variant="rounded" width={72} height={24} sx={{ mt: 5 }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/**
 * Os eventos de uma igreja em ingressos ou em tabela: o mesmo DataGrid nas duas
 * visões, para busca, colunas, filtros, marcados e exportação serem os mesmos.
 */
export function List({ churchId }: { churchId: string }) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const { isAdmin } = useRole();
  const apiRef = useGridApiRef();
  const { data, isLoading, isError, refetch } = useGetEvents({ painel: true });

  // ficam salvos: quem volta depois de abrir um evento acha a lista como deixou
  const [busca, setBusca] = useFiltroSalvo('eventos:busca', '', ehTexto);
  // lista vazia é "todos": os dois filtros aceitam mais de uma opção
  const [status, setStatus] = useFiltroSalvo<EventStatusFilter[]>(
    'eventos:status:multiplo',
    ['active'],
    ehStatus
  );
  const [periodo, setPeriodo] = useFiltroSalvo<EventPeriodFilter[]>(
    'eventos:periodo',
    [],
    ehPeriodo
  );
  const [visao, setVisao] = useFiltroSalvo<VisaoDaLista>(
    'eventos:visao',
    'cards',
    ehVisao
  );
  const emCards = visao === 'cards';
  const [ordem, setOrdem] = useState<GridSortModel>([]);
  const [selecionados, setSelecionados] = useState<GridRowSelectionModel>([]);
  const [mudandoStatus, setMudandoStatus] = useState(false);
  const [menu, setMenu] = useState<{
    event: Event;
    ancora: HTMLElement;
  } | null>(null);
  const [janela, setJanela] = useState<{
    qual: JanelaDoEvento;
    event: Event;
  } | null>(null);
  const naJanela = (qual: JanelaDoEvento) =>
    janela?.qual === qual ? janela.event : null;
  const fecharJanela = () => setJanela(null);

  const daIgreja = useMemo(
    () =>
      (Array.isArray(data) ? data : [])
        .filter(({ church }) => church?.id === churchId)
        .sort(naOrdem),
    [data, churchId]
  );
  const visiveis = useMemo(
    () =>
      daIgreja.filter(
        (event) =>
          semAcento(event.name).includes(semAcento(busca.trim())) &&
          (!status.length ||
            status.some((s) => s === event.status.toLowerCase())) &&
          (!periodo.length || periodo.includes(faseDoEvento(event)))
      ),
    [daIgreja, busca, status, periodo]
  );
  const marcados = daIgreja.filter(({ id }) => selecionados.includes(id));

  const columns: GridColDef<Event>[] = [
    {
      field: 'name',
      headerName: 'Evento',
      flex: 1,
      minWidth: celular ? 160 : 240,
      renderCell: ({ row }) => (
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}
        >
          <CapaNaLista
            event={row}
            logo={32}
            sx={{
              display: { xs: 'none', sm: 'grid' },
              width: 52,
              height: 40,
              borderRadius: 2,
            }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component={Link}
              to={`/admin/eventos/${row.id}/detalhes/usuarios`}
              sx={{
                display: 'block',
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.3,
                color: 'inherit',
                textDecoration: 'none',
                overflowWrap: 'anywhere',
                '&:hover': { color: 'primary.main' },
              }}
            >
              {row.name}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {celular
                ? periodoCurto(row)
                : EVENT_TYPE_LABELS[row.type ?? 'CURSILHO']}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'Tipo',
      width: 104,
      // sem tipo (eventos antigos) vale o Cursilho
      valueGetter: ({ row }) => EVENT_TYPE_LABELS[row.type ?? 'CURSILHO'],
    },
    {
      field: 'startDate',
      headerName: 'Período',
      width: 196,
      type: 'date',
      // a data, e não o texto: por texto 01/12 viria antes de 31/01
      valueGetter: ({ row }) => new Date(row.startDate),
      valueFormatter: ({ api, id }) => {
        const row = api.getRow(id!);
        const [inicio, fim] = [
          formatDate(row.startDate),
          formatDate(row.endDate),
        ];
        return inicio === fim ? inicio : `${inicio} a ${fim}`;
      },
      renderCell: ({ row }) => (
        <Box>
          <Typography sx={{ fontSize: 14, lineHeight: 1.3 }}>
            {periodoCurto(row)}
          </Typography>
          <FaseDoEvento event={row} />
        </Box>
      ),
    },
    {
      field: 'location',
      headerName: 'Local',
      width: 148,
      valueGetter: ({ row }) => row.data?.localName ?? '',
    },
    {
      field: 'users',
      headerName: 'Inscritos',
      type: 'number',
      align: 'left',
      headerAlign: 'left',
      width: 172,
      valueFormatter: ({ api, id, value }) => {
        const row = id !== undefined && api.getRow(id);
        return row
          ? `${row.users ?? 0}/${row.capacity ?? 0} inscritos, ${row.waitlist ?? 0} em espera`
          : value;
      },
      renderCell: ({ row }) => <InscritosDoEvento event={row} />,
    },
    {
      field: 'modulos',
      headerName: 'Estrutura',
      width: 148,
      sortable: false,
      valueGetter: ({ row }) =>
        estruturaDoEvento(row)
          .map(({ quantos, nome }) => `${quantos} ${nome}`)
          .join(', ') || '—',
      renderCell: ({ row, value }) => (
        <Box
          title={value}
          aria-label={value}
          sx={{
            display: 'flex',
            gap: 1,
            '& span': { display: 'flex', alignItems: 'center', gap: '3px' },
            '& svg': { fontSize: 18, color: 'text.secondary' },
          }}
        >
          {estruturaDoEvento(row).map(({ chave, quantos, Icone }) => (
            <span key={chave}>
              <Icone />
              <b>{quantos}</b>
            </span>
          ))}
          {value === '—' && value}
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 104,
      disableColumnMenu: true,
      cellClassName: 'canhoto',
      headerClassName: 'canhoto',
      valueGetter: ({ row }) => EVENT_STATUS_LABELS[row.status] ?? 'Inativo',
      renderCell: ({ row }) => <SeloDoStatus status={row.status} />,
    },
    {
      field: 'actions',
      headerName: '',
      sortable: false,
      filterable: false,
      hideable: false,
      disableColumnMenu: true,
      disableExport: true,
      width: 56,
      align: 'right',
      renderCell: ({ row }) => (
        <Tooltip title="Ações">
          <IconButton
            aria-label={`Ações de ${row.name}`}
            aria-haspopup="menu"
            onClick={({ currentTarget }) =>
              setMenu({ event: row, ancora: currentTarget })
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
        modulo="eventos"
        titulo="Não deu para buscar os eventos"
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

  if (!isLoading && !daIgreja.length) {
    return (
      <EstadoVazio
        modulo="eventos"
        titulo="Nenhum evento ainda"
        acao={
          isAdmin && (
            <Button
              component={Link}
              to="/admin/eventos/cadastro"
              variant="contained"
              size="large"
              startIcon={<Add />}
            >
              Novo evento
            </Button>
          )
        }
      >
        {isAdmin
          ? 'Crie o primeiro. Ele pode ficar em teste até você abrir as inscrições.'
          : 'Quando o admin da igreja criar um evento, ele aparece aqui.'}
      </EstadoVazio>
    );
  }

  const semEventos = () => (
    <EstadoVazio
      modulo="eventos"
      titulo="Nenhum evento com esses filtros"
      acao={
        <Button
          variant="outlined"
          size="large"
          onClick={() => {
            setBusca('');
            setStatus([]);
            setPeriodo([]);
            apiRef.current.setFilterModel({ items: [] });
          }}
        >
          Mostrar todos
        </Button>
      }
    >
      Mude a busca, o status ou o período.
    </EstadoVazio>
  );

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 1.5,
        // o lugar da barra flutuante no fim da página
        mb: selecionados.length ? 9 : 0,
      }}
    >
      <FiltrosDaLista
        eventos={daIgreja}
        busca={busca}
        onBusca={setBusca}
        status={status}
        onStatus={setStatus}
        periodo={periodo}
        onPeriodo={setPeriodo}
        visao={visao}
        onVisao={setVisao}
      />
      <DataGrid
        ignoreDiacritics
        apiRef={apiRef}
        rows={visiveis}
        columns={columns}
        loading={isLoading}
        autoHeight
        getRowHeight={alturaAutomatica}
        columnHeaderHeight={48}
        disableVirtualization={emCards}
        // marcar é pela caixa: o clique na linha não marca ninguém
        checkboxSelection
        disableRowSelectionOnClick
        rowSelectionModel={selecionados}
        onRowSelectionModelChange={setSelecionados}
        // busca e filtro escondem linhas, mas não desmarcam quem foi marcado
        keepNonExistentRowsSelected
        // a contagem fica na barra flutuante
        hideFooterSelectedRowCount
        // até a menor página, o rodapé só repetiria a contagem de cima
        hideFooter={visiveis.length <= 25}
        // nos cards não há cabeçalho que mostre a ordem: vale a natural
        sortModel={emCards ? [] : ordem}
        onSortModelChange={setOrdem}
        initialState={{
          columns: {
            columnVisibilityModel: {
              // já vem embaixo do nome e na capa do ingresso
              ...(!emCards && { type: false }),
              ...(!emCards &&
                celular && {
                  startDate: false,
                  location: false,
                  users: false,
                  modulos: false,
                }),
            },
          },
        }}
        slots={{
          toolbar: BarraDaLista,
          noRowsOverlay: semEventos,
          noResultsOverlay: semEventos,
          loadingOverlay: emCards ? EsqueletoEmIngressos : EsqueletoEmTabela,
          ...(emCards && { row: CartaoDoEvento }),
        }}
        slotProps={{
          toolbar: {
            carregando: isLoading && <Buscando>Buscando eventos</Buscando>,
            emCards,
            ordemNatural: emCards || !ordem.length,
          },
        }}
        sx={[
          dataGridSx(theme),
          {
            '--DataGrid-overlayHeight': isLoading ? '760px' : '280px',
            '& .MuiDataGrid-toolbarContainer': { p: 0, pb: 1 },
            '& .MuiDataGrid-overlayWrapper, & .MuiDataGrid-overlay': {
              backgroundColor: 'transparent',
            },
          },
          emCards
            ? emCardsSx
            : {
                '& .MuiDataGrid-main': {
                  borderRadius: '14px',
                  backgroundColor: 'background.paper',
                  filter: sombraDoIngresso(theme),
                },
                '& .MuiDataGrid-columnHeaders': { borderTop: 0 },
                '& .MuiDataGrid-row > .MuiDataGrid-cell': {
                  minHeight: 56,
                  py: 0.75,
                },
                '&.MuiDataGrid-root--densityCompact .MuiDataGrid-row > .MuiDataGrid-cell':
                  { minHeight: 44, py: 0.25 },
                '&.MuiDataGrid-root--densityComfortable .MuiDataGrid-row > .MuiDataGrid-cell':
                  { minHeight: 72, py: 1.5 },
                // o picote que separa o canhoto
                '& .canhoto': { borderLeft: linhaDoPicote(theme) },
              },
        ]}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
      />

      <BarraDeSelecao
        quantos={selecionados.length}
        oQue={['evento', 'eventos']}
        rotuloDaRegiao="Eventos selecionados"
        acaoSecundaria={{
          rotulo: 'Exportar',
          rotuloCurto: 'Exportar',
          icone: <FileDownloadOutlined />,
          onClick: () => apiRef.current.exportDataAsCsv({ allColumns: true }),
        }}
        acao={
          isAdmin
            ? {
                rotulo: 'Mudar status',
                rotuloCurto: 'Status',
                icone: <PublishedWithChangesOutlined />,
                onClick: () => setMudandoStatus(true),
              }
            : undefined
        }
        onLimpar={() => setSelecionados([])}
      />
      <MenuDoEvento
        aberto={menu}
        onFechar={() => setMenu(null)}
        onJanela={(qual, event) => setJanela({ qual, event })}
      />
      <ModalStatusEmMassa
        open={mudandoStatus}
        eventos={marcados}
        onClose={() => setMudandoStatus(false)}
        onConcluir={(recusados) => {
          setMudandoStatus(false);
          setSelecionados(recusados);
        }}
      />
      <ModalDeleteEvent evento={naJanela('excluir')} onFechar={fecharJanela} />
      <ModalRelatorioDeInscricoes
        evento={naJanela('relatorio')}
        onFechar={fecharJanela}
      />
      <ModalClonarEvento evento={naJanela('clonar')} onFechar={fecharJanela} />
    </Box>
  );
}
