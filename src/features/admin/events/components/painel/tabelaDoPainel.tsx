import { ReactNode, useState } from 'react';
import { Paper, useMediaQuery, useTheme } from '@mui/material';
import {
  DataGrid,
  DataGridProps,
  gridFilteredSortedRowIdsSelector,
  GridGetRowsToExportParams,
  GridColumnVisibilityModel,
  ptBR,
  selectedGridRowsSelector,
} from '@mui/x-data-grid';
import { BarraDaTabela } from '../../../../../components/barraDaTabela';
import {
  ColunaDoEsqueleto,
  EsqueletoDaTabela,
} from '../../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import {
  alturaAutomatica,
  cardTabelaSx,
  dataGridSx,
} from '../../../../../components/listPageStyles';
import { TituloDaLista } from './pecasDoPainel';

interface TabelaDoPainelProps extends DataGridProps {
  /** "90 inscritos", em cima da tabela */
  titulo: ReactNode;
  apoio?: ReactNode;
  esqueleto: ColunaDoEsqueleto[];
  /** O que aparece sem nenhuma linha */
  vazio: ReactNode;
  /** Colunas que começam escondidas; a pessoa as liga em "Colunas" */
  ocultas?: string[];
  /** As que saem primeiro, na tela média e no celular */
  ocultasNaMedia?: string[];
  ocultasNoCelular?: string[];
}

/** Só as linhas marcadas; sem nenhuma, as que estão na tela */
const linhasParaExportar = ({ apiRef }: GridGetRowsToExportParams) => {
  const marcadas = selectedGridRowsSelector(apiRef);
  return marcadas.size
    ? [...marcadas.keys()]
    : gridFilteredSortedRowIdsSelector(apiRef);
};

const Sobreposto = ({ children }: { children?: ReactNode }) => <>{children}</>;

/**
 * As tabelas das abas do painel: a mesma casca, com o título, as ferramentas da
 * grade (colunas, filtros, densidade, exportar), o carregando e o vazio.
 */
function TabelaDoPainel({
  titulo,
  apoio,
  esqueleto,
  vazio,
  ocultas = [],
  ocultasNaMedia = [],
  ocultasNoCelular = [],
  ...grade
}: TabelaDoPainelProps) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  // com o menu aberto ao lado, a tabela inteira só cabe daqui para cima
  const media = useMediaQuery('(max-width: 1279.95px)');
  const [escolhidas, setEscolhidas] = useState<GridColumnVisibilityModel>({});

  const padrao = [
    ...ocultas,
    ...(media ? ocultasNaMedia : []),
    ...(celular ? ocultasNoCelular : []),
  ];
  const visiveis = {
    ...Object.fromEntries(padrao.map((campo) => [campo, false])),
    ...escolhidas,
  };
  // com uma coluna a mais no celular, os nomes delas voltam
  const semCabecalho = celular && !Object.values(escolhidas).some(Boolean);

  return (
    <Paper sx={cardTabelaSx}>
      <DataGrid
        ignoreDiacritics
        autoHeight
        disableRowSelectionOnClick
        getRowHeight={alturaAutomatica}
        columnHeaderHeight={40}
        pageSizeOptions={[25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        {...grade}
        columnVisibilityModel={visiveis}
        onColumnVisibilityModelChange={setEscolhidas}
        slots={{
          toolbar: BarraDaTabela,
          loadingOverlay: Sobreposto,
          noRowsOverlay: Sobreposto,
          noResultsOverlay: Sobreposto,
        }}
        slotProps={{
          toolbar: {
            antes: <TituloDaLista titulo={titulo} apoio={apoio} />,
            ocultas: Object.values(visiveis).filter((v) => !v).length,
            exportar: {
              // no arquivo saem também as que a tela esconde por falta de lugar
              csvOptions: { allColumns: true },
              printOptions: { getRowsToExport: linhasParaExportar },
            },
          },
          loadingOverlay: {
            children: <EsqueletoDaTabela colunas={esqueleto} />,
          },
          noRowsOverlay: { children: vazio },
          noResultsOverlay: {
            children: (
              <EstadoVazio solto titulo="Nada com esses filtros">
                Mude ou limpe os filtros da tabela.
              </EstadoVazio>
            ),
          },
        }}
        sx={{
          ...dataGridSx(theme),
          '--DataGrid-overlayHeight': grade.loading ? '560px' : '260px',
          '& .MuiDataGrid-toolbarContainer > div:first-of-type': {
            flex: { xs: '1 0 100%', md: '1 1 0' },
          },
          '& .MuiDataGrid-row > .MuiDataGrid-cell': { minHeight: 56, py: 0.75 },
          '&.MuiDataGrid-root--densityCompact .MuiDataGrid-row > .MuiDataGrid-cell':
            { minHeight: 44, py: 0.25 },
          '&.MuiDataGrid-root--densityComfortable .MuiDataGrid-row > .MuiDataGrid-cell':
            { minHeight: 72, py: 1.5 },
          ...(semCabecalho && {
            '& .MuiDataGrid-columnHeaders': { display: 'none' },
            '& .MuiDataGrid-toolbarContainer': {
              borderBottom: '1px solid',
              borderColor: 'divider',
            },
          }),
        }}
      />
    </Paper>
  );
}

export { TabelaDoPainel };
