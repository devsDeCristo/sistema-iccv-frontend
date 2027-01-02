import { ReactNode, useState } from 'react';
import {
  Box,
  LinearProgress,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Theme,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  DataGrid,
  GridColDef,
  GridSortModel,
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarFilterButton,
  GridValidRowModel,
  ptBR,
} from '@mui/x-data-grid';

import { EstadoVazio } from '../../../../components/estadoVazio';
import {
  alturaAutomatica,
  cardTabelaSx,
  dataGridSx,
  linhasEmCartaoNoCelularSx,
  semCabecalhoNoCelularSx,
} from '../../../../components/listPageStyles';
import { formatCurrency } from '../../../../utils';
import { barraDaTabelaSx } from './estilos';

const CELULAR = '@media (max-width: 599.95px)';

/** A busca e os filtros da tela (`antes`), e as colunas e os filtros da tabela */
function Barra({ antes }: { antes?: ReactNode }) {
  return (
    <GridToolbarContainer
      sx={{
        ...barraDaTabelaSx,
        // o `dataGridSx` põe as medidas da barra pela raiz da tabela
        '&&&': barraDaTabelaSx,
        '&&& .MuiButton-root': {
          flex: { xs: 1, sm: 'none' },
          // na tela grande, só o ícone: a barra cabe numa linha
          fontSize: { lg: 0 },
          minWidth: { lg: 36 },
          '&:first-of-type': { ml: { sm: 'auto' } },
          '& .MuiButton-startIcon': { m: { lg: 0 }, '& svg': { fontSize: 18 } },
        },
      }}
    >
      {antes}
      <GridToolbarColumnsButton title="Colunas" />
      <GridToolbarFilterButton />
    </GridToolbarContainer>
  );
}

const SemLancamentos = () => (
  <EstadoVazio
    solto
    modulo="tesouraria"
    titulo="Nenhum lançamento no período"
  />
);

const Esqueleto = () => (
  <Box sx={{ px: 2, maskImage: 'linear-gradient(#000 50%, transparent)' }}>
    {[70, 55, 80, 60, 75].map((largura) => (
      <Skeleton
        key={largura}
        width={`${largura}%`}
        height={28}
        sx={{ my: 1.5 }}
      />
    ))}
  </Box>
);

/** O valor com o sinal: a cor sozinha não basta para quem não distingue as duas */
function ValorDoLancamento({
  entrada,
  valor,
}: {
  entrada: boolean;
  valor: number;
}) {
  return (
    <Typography
      sx={{
        fontSize: 14,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
        color: ({ palette }) =>
          entrada ? palette.chips.success : palette.chips.canceled,
      }}
    >
      {entrada ? '+ ' : '− '}
      {formatCurrency(valor)}
    </Typography>
  );
}

interface Props<T extends GridValidRowModel> {
  linhas: T[];
  colunas: GridColDef<T>[];
  /**
   * Quando as colunas não cabem, as células viram um cartão de linhas soltas:
   * o lugar de cada uma (`order`, `flex`), pelo campo; as de `order` depois
   * de 5 descem de linha no celular
   */
  noCartao: Record<string, object>;
  ordemInicial?: GridSortModel;
  carregando?: boolean;
  /** a busca, os filtros ou as abas, em cima da tabela */
  barra?: ReactNode;
  /** os marcados, para fazer algo com vários de uma vez */
  marcados?: string[];
  onMarcar?: (ids: string[]) => void;
}

/** A tabela de lançamentos da administrativa e a das outras tesourarias */
function TabelaDeLancamentos<T extends GridValidRowModel>({
  linhas,
  colunas,
  noCartao,
  ordemInicial = [],
  carregando = false,
  barra,
  marcados,
  onMarcar,
}: Props<T>) {
  const theme = useTheme();
  // abaixo disto as oito colunas não cabem ao lado do menu
  const emCartoes = useMediaQuery((t: Theme) => t.breakpoints.down(1280));
  const [ordem, setOrdem] = useState(ordemInicial);

  return (
    <Paper sx={cardTabelaSx}>
      <DataGrid
        ignoreDiacritics
        rows={linhas}
        columns={colunas}
        loading={carregando}
        autoHeight
        getRowHeight={alturaAutomatica}
        columnHeaderHeight={40}
        disableVirtualization={emCartoes}
        disableRowSelectionOnClick
        checkboxSelection={!!onMarcar}
        // marcar na página 1 e seguir na 2 não perde os da 1
        keepNonExistentRowsSelected={false}
        rowSelectionModel={marcados ?? []}
        onRowSelectionModelChange={(ids) => onMarcar?.(ids as string[])}
        sortModel={ordem}
        onSortModelChange={setOrdem}
        pageSizeOptions={[25, 50, 100]}
        initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
        slots={{
          toolbar: Barra,
          noRowsOverlay: SemLancamentos,
          loadingOverlay: linhas.length ? LinearProgress : Esqueleto,
        }}
        slotProps={{
          toolbar: {
            antes: (
              <>
                {barra}
                {/* em cartões não há cabeçalho para clicar */}
                {emCartoes && (
                  <TextField
                    select
                    value={ordem[0] ? `${ordem[0].field} ${ordem[0].sort}` : ''}
                    onChange={({ target }) => {
                      const [field, sort] = target.value.split(' ');
                      setOrdem(field ? [{ field, sort: sort as 'asc' }] : []);
                    }}
                    SelectProps={{ displayEmpty: true }}
                    inputProps={{ 'aria-label': 'Ordenar' }}
                    sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
                  >
                    <MenuItem value="">Ordenar</MenuItem>
                    {colunas
                      .filter((c) => c.sortable !== false)
                      .flatMap((c) =>
                        ['asc', 'desc'].map((sentido) => (
                          <MenuItem
                            key={`${c.field} ${sentido}`}
                            value={`${c.field} ${sentido}`}
                          >
                            {c.headerName} {sentido === 'asc' ? '↑' : '↓'}
                          </MenuItem>
                        ))
                      )}
                  </TextField>
                )}
              </>
            ),
          },
        }}
        sx={[
          dataGridSx(theme),
          {
            '--DataGrid-overlayHeight': '240px',
            '& .MuiDataGrid-cell, & .MuiDataGrid-columnHeader': { px: 0.75 },
            '& .MuiDataGrid-cell:first-of-type, & .MuiDataGrid-columnHeader:first-of-type':
              { pl: 2 },
            // a caixinha de marcar não cabe com o recuo da primeira coluna
            '&& .MuiDataGrid-columnHeaderCheckbox, && .MuiDataGrid-cellCheckbox':
              { pl: 0.75, pr: 0 },
            '& .MuiDataGrid-row--dynamicHeight > .MuiDataGrid-cell': {
              // o DataGrid põe a altura na própria célula
              minHeight: '56px !important',
              py: 0.5,
            },
          },
          emCartoes && {
            ...semCabecalhoNoCelularSx[CELULAR],
            ...linhasEmCartaoNoCelularSx[CELULAR],
            '& .MuiDataGrid-row': {
              ...linhasEmCartaoNoCelularSx[CELULAR]['& .MuiDataGrid-row'],
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 1.5,
              rowGap: 0.5,
              pl: 2,
              pr: 1,
              py: 1.25,
              // no celular, as etiquetas e os botões ficam na linha deles
              '&::after': {
                content: { xs: '""', sm: 'none' },
                order: 5,
                flexBasis: '100%',
              },
            },
            ...Object.fromEntries(
              Object.entries(noCartao).map(([campo, lugar]) => [
                `& .MuiDataGrid-row > .MuiDataGrid-cell[data-field="${campo}"]`,
                lugar,
              ])
            ),
          },
        ]}
        localeText={{
          ...ptBR.components.MuiDataGrid.defaultProps.localeText,
          MuiTablePagination: {
            labelRowsPerPage: 'Linhas por página:',
            labelDisplayedRows: ({ from, to, count }) =>
              `${from}–${to} de ${count}`,
          },
        }}
      />
    </Paper>
  );
}

export { TabelaDeLancamentos, ValorDoLancamento };
