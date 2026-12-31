import { ReactNode } from 'react';
import { Box, useTheme } from '@mui/material';
import { DataGrid, GridColDef, ptBR } from '@mui/x-data-grid';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { dataGridSx } from '../../../../components/listPageStyles';
import { Church } from '../api/getChurches';
import { CHURCH_STATUS_LABELS } from '../constants';
import { adminsDe, eventosDe, fachadaDaIgreja, predioDe } from '../fachada';
import { Cena } from './cena';
import { NomeDaIgreja, PlanoDaIgreja, SituacaoDaIgreja } from './dadosDaIgreja';

interface TabelaDeIgrejasProps {
  igrejas: Church[];
  carregando: boolean;
  /** O botão de três pontos de cada uma */
  opcoes: (igreja: Church) => ReactNode;
}

function EsqueletoDasLinhas() {
  return (
    <EsqueletoDaTabela
      linhas={5}
      colunas={[
        { figura: [56, 40], texto: 1 },
        { largura: 108, selos: 1 },
        { largura: 152, texto: 1 },
        { largura: 212, texto: 1 },
        { largura: 100, texto: 1 },
        { largura: 152, texto: 1 },
        { largura: 60, botoes: 1 },
      ]}
    />
  );
}

/** As igrejas em linhas, para comparar e ordenar pelas colunas */
function TabelaDeIgrejas({
  igrejas,
  carregando,
  opcoes,
}: TabelaDeIgrejasProps) {
  const theme = useTheme();

  const colunas: GridColDef<Church>[] = [
    {
      field: 'name',
      headerName: 'Igreja',
      flex: 1.6,
      minWidth: 240,
      renderCell: ({ row }) => (
        <>
          <Box
            sx={{
              flexShrink: 0,
              width: 56,
              height: 40,
              mr: 1.5,
              overflow: 'hidden',
              borderRadius: 2,
              backgroundColor: 'var(--v1)',
              ...fachadaDaIgreja(row),
              filter:
                row.status === 'INACTIVE'
                  ? 'grayscale(.88) brightness(.84)'
                  : 'none',
            }}
          >
            <Cena desenho={`cena-${predioDe(row.id)}`} />
          </Box>
          <NomeDaIgreja
            igreja={row}
            sx={{
              fontSize: 14,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: { xs: '44px', lg: '32px' },
            }}
          />
        </>
      ),
    },
    {
      field: 'status',
      headerName: 'Situação',
      width: 108,
      valueGetter: ({ row }) => CHURCH_STATUS_LABELS[row.status],
      renderCell: ({ row }) => <SituacaoDaIgreja igreja={row} />,
    },
    {
      field: 'spiritualLeader',
      headerName: 'Líder espiritual',
      flex: 1,
      minWidth: 152,
      valueGetter: ({ row }) => row.spiritualLeader?.fullName ?? '',
      renderCell: ({ value }) => (
        <Box
          component="span"
          title={value}
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: 'text.secondary',
          }}
        >
          {value || 'Sem líder definido'}
        </Box>
      ),
    },
    {
      field: 'plan',
      headerName: 'Plano',
      width: 212,
      valueGetter: ({ row }) => row.plan?.name ?? '',
      renderCell: ({ row }) => <PlanoDaIgreja igreja={row} />,
    },
    {
      field: 'events',
      headerName: 'Eventos',
      width: 100,
      valueGetter: ({ row }) => eventosDe(row),
    },
    {
      field: 'users',
      headerName: 'Administradores',
      width: 152,
      valueGetter: ({ row }) => adminsDe(row),
    },
    {
      field: 'actions',
      headerName: 'Opções',
      renderHeader: () => null,
      width: 60,
      sortable: false,
      align: 'right',
      renderCell: ({ row }) => opcoes(row),
    },
  ];

  return (
    <DataGrid
      ignoreDiacritics
      rows={igrejas}
      columns={colunas}
      loading={carregando}
      autoHeight
      rowHeight={56}
      columnHeaderHeight={44}
      disableRowSelectionOnClick
      disableColumnMenu
      hideFooter
      getRowClassName={({ row }) =>
        row.status === 'INACTIVE' ? 'fora-do-ar' : ''
      }
      slots={{ loadingOverlay: EsqueletoDasLinhas }}
      localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
      sx={[
        dataGridSx(theme),
        {
          '--DataGrid-overlayHeight': '280px',
          '& .MuiDataGrid-cell': { fontSize: 13 },
          '& [data-field="name"]': { pl: 2 },
          '& [data-field="events"], & [data-field="users"]': {
            fontVariantNumeric: 'tabular-nums',
            '&.MuiDataGrid-cell': { fontSize: 14, fontWeight: 600 },
          },
          '& .fora-do-ar .MuiDataGrid-cell': { opacity: 0.72 },
          // a seta de ordenar à vista em toda coluna, e não só com o mouse
          '& .MuiDataGrid-columnHeader--sortable .MuiDataGrid-iconButtonContainer':
            { visibility: 'visible', width: 'auto' },
          '& .MuiDataGrid-columnHeader--sortable:not(.MuiDataGrid-columnHeader--sorted) .MuiDataGrid-sortIcon':
            { opacity: 0.5 },
        },
      ]}
    />
  );
}

export { TabelaDeIgrejas };
