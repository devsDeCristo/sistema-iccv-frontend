import { ReactNode, useState } from 'react';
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
  BusinessOutlined,
  ChevronRight,
  PaymentsOutlined,
  PeopleOutline,
  PlaceOutlined,
  ViewColumnOutlined,
} from '@mui/icons-material';
import {
  DataGrid,
  GridColDef,
  GridPreferencePanelsValue,
  GridSortModel,
  ptBR,
  useGridApiRef,
} from '@mui/x-data-grid';

import CustomChip from '../../../components/customChip';
import { EsqueletoDaTabela } from '../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../components/estadoVazio';
import {
  alturaAutomatica,
  cardTabelaSx,
  dataGridSx,
  linhasEmCartaoNoCelularSx,
} from '../../../components/listPageStyles';
import {
  formatarData,
  formatarSalario,
  prazo,
  prazoPerto,
} from '../formulario';
import { LogoDaVaga } from './logoDaVaga';
import { OportunidadeDaIgreja } from '../types';

/** Uma ação da linha: ícone com dica, que acende na `cor` dela */
export interface AcaoDaLinha {
  titulo: string;
  icone: ReactNode;
  onClick: () => void;
  cor?: string;
}

interface ListaDaIgrejaProps {
  /** As abas das situações, na barra da tabela */
  abas: ReactNode;
  oportunidades: OportunidadeDaIgreja[];
  carregando: boolean;
  erro: boolean;
  onTentar: () => void;
  onCandidaturas: (oportunidade: OportunidadeDaIgreja) => void;
  /** Vêm de fora: a página é que aprova, encerra e exclui */
  acoesDaLinha: (oportunidade: OportunidadeDaIgreja) => AcaoDaLinha[];
}

/** Aqui as linhas viram cartões já abaixo do `lg`: são colunas demais */
const [EM_CARTOES] = Object.values(linhasEmCartaoNoCelularSx);

/** Sem o cabeçalho da tabela, a ordem muda por este campo */
const ORDENS: [string, string][] = [
  ['createdAt.desc', 'Mais recentes'],
  ['createdAt.asc', 'Mais antigas'],
  ['title.asc', 'Vaga, de A a Z'],
  ['interests.desc', 'Mais candidaturas'],
  ['closesAt.asc', 'Encerra primeiro'],
  ['isOpen.asc', 'Situação'],
];

const situacao = (o: OportunidadeDaIgreja) =>
  o.status === 'PENDING'
    ? 'Pendente'
    : o.status === 'REJECTED'
      ? 'Recusada'
      : !o.encerrada
        ? 'Aberta'
        : o.isOpen
          ? 'Vencida'
          : 'Encerrada';

const Esqueleto = () => (
  <EsqueletoDaTabela
    colunas={[
      { figura: [40, 40], texto: 2 },
      { largura: 200, texto: 1 },
      { largura: 132, texto: 2 },
      { largura: 132, texto: 2 },
      { largura: 112, selos: 1 },
      { largura: 132, botoes: 3 },
    ]}
  />
);

const Traco = () => <Typography color="text.secondary">—</Typography>;

/** A data e, embaixo (ou ao lado, no cartão), o que ela quer dizer */
function DataComApoio({
  data,
  apoio,
  atencao,
}: {
  data: string;
  apoio?: string | null;
  atencao?: boolean;
}) {
  return (
    <Box
      sx={{
        display: { xs: 'flex', lg: 'block' },
        gap: 0.5,
        minWidth: 0,
        fontSize: { xs: 13, lg: 14 },
        lineHeight: 1.35,
        fontVariantNumeric: 'tabular-nums',
        color: { xs: 'text.secondary', lg: 'text.primary' },
      }}
    >
      {data}
      <Box
        component="small"
        sx={{
          display: 'block',
          fontSize: { xs: 13, lg: 12 },
          whiteSpace: 'nowrap',
          color: atencao ? 'warning.main' : 'text.secondary',
          fontWeight: atencao ? 700 : 400,
        }}
      >
        {apoio}
      </Box>
    </Box>
  );
}

/** As vagas da igreja, no painel; as ações de cada uma ficam na própria linha */
function ListaDaIgreja({
  abas,
  oportunidades,
  carregando,
  erro,
  onTentar,
  onCandidaturas,
  acoesDaLinha,
}: ListaDaIgrejaProps) {
  const theme = useTheme();
  const { palette } = theme;
  const grade = useGridApiRef();
  const [ordem, setOrdem] = useState<GridSortModel>([]);
  const ordemAtual = ordem[0]
    ? `${ordem[0].field}.${ordem[0].sort}`
    : 'createdAt.desc';

  const corDaSituacao = (o: OportunidadeDaIgreja) =>
    o.status === 'PENDING'
      ? palette.chips.alert
      : o.status === 'REJECTED'
        ? palette.chips.canceled
        : o.encerrada
          ? palette.text.secondary
          : palette.chips.success;

  const columns: GridColDef<OportunidadeDaIgreja>[] = [
    {
      field: 'title',
      headerName: 'Vaga',
      flex: 1,
      minWidth: 280,
      renderCell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap={1.5} minWidth={0}>
          <LogoDaVaga vaga={row} tamanho={40} />
          <Box minWidth={0}>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
              {row.title}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: 1.5,
                fontSize: 13,
                lineHeight: 1.4,
                color: 'text.secondary',
                '& > span': {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  minWidth: 0,
                },
                '& svg': { flex: 'none', fontSize: 14 },
              }}
            >
              <span>
                <BusinessOutlined />
                {row.company}
              </span>
              {row.location && (
                <span>
                  <PlaceOutlined />
                  {row.location}
                </span>
              )}
              {row.salario && (
                <span>
                  <PaymentsOutlined />
                  {formatarSalario(row.salario)}
                </span>
              )}
            </Box>
            {row.status === 'REJECTED' && (
              <Typography
                sx={{
                  fontSize: 12,
                  lineHeight: 1.4,
                  color: 'error.main',
                  overflowWrap: 'anywhere',
                }}
              >
                {row.rejectionReason
                  ? `Motivo: ${row.rejectionReason}`
                  : 'Recusada sem motivo informado'}
              </Typography>
            )}
          </Box>
        </Stack>
      ),
    },
    {
      field: 'interests',
      headerName: 'Candidaturas',
      width: 188,
      valueGetter: ({ row }) => row.interests.length,
      // candidatura só existe na vaga aprovada
      renderCell: ({ row }) =>
        row.status !== 'APPROVED' ? (
          <Traco />
        ) : (
          <Button
            startIcon={<PeopleOutline />}
            endIcon={<ChevronRight />}
            onClick={() => onCandidaturas(row)}
            aria-label={`Ver as candidaturas em ${row.title}`}
            sx={{
              minHeight: { xs: 44, lg: 32 },
              ml: { lg: -1 },
              px: 1,
              color: 'primary.main',
              whiteSpace: 'nowrap',
              '& .MuiButton-endIcon': {
                ml: 0.25,
                transition: 'transform .2s',
                '& > svg': { fontSize: 14 },
              },
              '&:hover .MuiButton-endIcon': { transform: 'translateX(2px)' },
            }}
          >
            {row.interests.length}
            <Box
              component="span"
              sx={{ ml: 0.5, fontSize: 12, fontWeight: 500 }}
            >
              · Clique para ver
            </Box>
          </Button>
        ),
    },
    {
      field: 'createdAt',
      headerName: 'Publicada',
      width: 132,
      sortingOrder: ['desc', 'asc'],
      renderCell: ({ row }) => {
        const quem = row.proposedBy ?? row.createdBy;
        return (
          <DataComApoio
            data={formatarData(row.createdAt)}
            apoio={
              quem &&
              `${row.proposedBy ? 'proposta por' : 'por'} ${quem.fullName.split(' ')[0]}`
            }
          />
        );
      },
    },
    {
      field: 'closesAt',
      headerName: 'Até',
      width: 132,
      // "encerra primeiro": a sem prazo vai para o fim
      sortComparator: (a, b) => (a ?? '9').localeCompare(b ?? '9'),
      valueFormatter: ({ value }) =>
        value ? formatarData(value as string) : '—',
      renderCell: ({ row }) => {
        if (!row.closesAt) return <Traco />;
        const ate =
          row.status === 'APPROVED' && !row.encerrada
            ? prazo(row.closesAt)
            : null;
        return (
          <DataComApoio
            data={formatarData(row.closesAt)}
            apoio={ate}
            atencao={prazoPerto(ate)}
          />
        );
      },
    },
    {
      field: 'isOpen',
      headerName: 'Situação',
      width: 136,
      valueGetter: ({ row }) => situacao(row),
      renderCell: ({ row }) => (
        <CustomChip
          size="small"
          label={situacao(row)}
          customColor={corDaSituacao(row)}
        />
      ),
    },
    {
      field: 'acoes',
      headerName: 'Ações',
      renderHeader: () => null,
      width: 132,
      sortable: false,
      filterable: false,
      hideable: false,
      disableColumnMenu: true,
      align: 'right',
      renderCell: ({ row }) => (
        <Stack direction="row">
          {acoesDaLinha(row).map(({ titulo, icone, onClick, cor }) => (
            <Tooltip key={titulo} title={titulo}>
              <IconButton
                aria-label={`${titulo}: ${row.title}`}
                onClick={onClick}
                sx={{
                  width: { xs: 44, lg: 32 },
                  height: { xs: 44, lg: 32 },
                  color: 'text.secondary',
                  '& svg': { fontSize: 20 },
                  '&:hover, &:focus-visible': {
                    color: cor ?? 'primary.main',
                    backgroundColor: alpha(cor ?? palette.primary.main, 0.11),
                  },
                }}
              >
                {icone}
              </IconButton>
            </Tooltip>
          ))}
        </Stack>
      ),
    },
  ];

  const vazio = () =>
    erro ? (
      <EstadoVazio
        solto
        modulo="oportunidades"
        titulo="Não deu para buscar as oportunidades"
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
        modulo="oportunidades"
        titulo="Nenhuma oportunidade aqui"
      />
    );

  return (
    <Card sx={cardTabelaSx}>
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        sx={{ flexWrap: { xs: 'wrap', md: 'nowrap' }, px: 1.5, py: 1.5 }}
      >
        <Box sx={{ flex: { xs: '1 0 100%', md: '0 1 auto' }, minWidth: 0 }}>
          {abas}
        </Box>
        <TextField
          select
          value={
            ORDENS.some(([valor]) => valor === ordemAtual)
              ? ordemAtual
              : 'createdAt.desc'
          }
          onChange={({ target }) => {
            const [field, sort] = target.value.split('.');
            setOrdem([{ field, sort: sort as 'asc' | 'desc' }]);
          }}
          inputProps={{ 'aria-label': 'Ordenar' }}
          sx={{
            display: { lg: 'none' },
            flex: { xs: 1, sm: 'none' },
            width: { sm: 200 },
            ml: { sm: 'auto' },
          }}
        >
          {ORDENS.map(([valor, rotulo]) => (
            <MenuItem key={valor} value={valor}>
              {rotulo}
            </MenuItem>
          ))}
        </TextField>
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
              ml: { lg: 'auto' },
            }}
          >
            <ViewColumnOutlined sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      </Stack>

      <DataGrid
        ignoreDiacritics
        apiRef={grade}
        rows={oportunidades}
        columns={columns}
        loading={carregando}
        getRowHeight={alturaAutomatica}
        columnHeaderHeight={40}
        autoHeight
        // os cartões precisam de todas as colunas montadas
        disableVirtualization
        disableRowSelectionOnClick
        pageSizeOptions={[25, 50]}
        initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
        sortModel={ordem}
        onSortModelChange={setOrdem}
        slots={{ loadingOverlay: Esqueleto, noRowsOverlay: vazio }}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        sx={[
          dataGridSx(theme),
          {
            '--DataGrid-overlayHeight': carregando ? '504px' : '240px',
            '& .MuiDataGrid-row > .MuiDataGrid-cell': {
              minHeight: '56px !important',
              py: 1,
            },
            '& .MuiDataGrid-row .logo-da-vaga': {
              transition: 'transform .3s cubic-bezier(.3, 1.5, .5, 1)',
              '@media (prefers-reduced-motion: reduce)': {
                transition: 'none',
              },
            },
            '& .MuiDataGrid-row:hover .logo-da-vaga': {
              transform: 'rotate(-4deg) scale(1.06)',
            },
            [theme.breakpoints.down('lg')]: {
              '& .MuiDataGrid-columnHeaders': {
                minHeight: '1px !important',
                height: 1,
                '& > *': { display: 'none' },
              },
              ...(oportunidades.length > 0 && {
                ...EM_CARTOES,
                '& .MuiDataGrid-row': {
                  ...EM_CARTOES['& .MuiDataGrid-row'],
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr) auto',
                    sm: 'auto auto minmax(0, 1fr) auto',
                  },
                  gridTemplateAreas: {
                    xs: '"title title" "interests isOpen" "createdAt acoes" "closesAt acoes"',
                    sm: '"title title title isOpen" "interests createdAt closesAt acoes"',
                  },
                  alignItems: 'center',
                  columnGap: 1.5,
                  rowGap: 0.5,
                  pt: 1.5,
                  pb: 0.5,
                  pl: 2,
                  pr: 1,
                  '& > [data-field=title]': { gridArea: 'title' },
                  '& > [data-field=isOpen]': {
                    gridArea: 'isOpen',
                    justifySelf: 'end',
                    pr: '8px !important',
                  },
                  '& > [data-field=interests]': {
                    gridArea: 'interests',
                    // na linha larga, embaixo do nome, e não da logo
                    pl: { sm: '44px !important' },
                    ml: { xs: -1, sm: 0 },
                  },
                  '& > [data-field=createdAt]': { gridArea: 'createdAt' },
                  '& > [data-field=closesAt]': {
                    gridArea: 'closesAt',
                    '&::before': {
                      content: '"Até"',
                      mr: 0.5,
                      fontSize: 13,
                      color: 'text.secondary',
                    },
                  },
                  '& > [data-field=acoes]': {
                    gridArea: 'acoes',
                    alignSelf: 'end',
                    justifySelf: 'end',
                  },
                  // sem prazo ou sem candidaturas, o traço não diz nada solto
                  '& > [data-field=closesAt]:not(:has(small)), & > [data-field=interests]:not(:has(button))':
                    { visibility: 'hidden' },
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
