import { ReactNode } from 'react';
import { Box, Checkbox, FormControlLabel } from '@mui/material';
import {
  gridFilterActiveItemsSelector,
  gridFilteredSortedRowIdsSelector,
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarDensitySelector,
  GridToolbarExport,
  GridToolbarFilterButton,
  useGridApiContext,
  useGridSelector,
} from '@mui/x-data-grid';

interface BarraDaListaProps {
  carregando?: ReactNode;
  /** Nos cards não há cabeçalho: a caixa de marcar todos vem para cá */
  emCards?: boolean;
  ordemNatural?: boolean;
}

declare module '@mui/x-data-grid' {
  interface ToolbarPropsOverrides extends BarraDaListaProps {}
}

/** Quantos eventos, em que ordem, e, na tabela, as ferramentas dela */
export function BarraDaLista({
  carregando,
  emCards,
  ordemNatural,
}: BarraDaListaProps) {
  const apiRef = useGridApiContext();
  const ids = useGridSelector(apiRef, gridFilteredSortedRowIdsSelector);
  const filtros = useGridSelector(apiRef, gridFilterActiveItemsSelector);
  const marcados = ids.filter((id) => apiRef.current.isRowSelected(id)).length;

  return (
    <GridToolbarContainer sx={{ flexWrap: 'wrap' }}>
      {carregando || (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            columnGap: 1.5,
            fontSize: 16,
            '& small': { fontSize: 14, color: 'text.secondary' },
          }}
        >
          {emCards && ids.length > 0 && (
            <FormControlLabel
              label="Marcar todos"
              control={
                <Checkbox
                  checked={marcados === ids.length}
                  indeterminate={marcados > 0 && marcados < ids.length}
                  onChange={(_, marcar) =>
                    apiRef.current.setRowSelectionModel([
                      // os marcados que o filtro escondeu continuam marcados
                      ...[...apiRef.current.getSelectedRows().keys()].filter(
                        (id) => !ids.includes(id)
                      ),
                      ...(marcar ? ids : []),
                    ])
                  }
                />
              }
              sx={{ mr: 0, '& .MuiFormControlLabel-label': { fontSize: 14 } }}
            />
          )}
          <b>{ids.length === 1 ? '1 evento' : `${ids.length} eventos`}</b>
          {ordemNatural && (
            <Box
              component="small"
              sx={{ display: { xs: 'none', md: 'inline' } }}
            >
              Primeiro o que está acontecendo, depois os próximos e os
              encerrados
            </Box>
          )}
        </Box>
      )}
      <Box
        sx={{
          display: 'flex',
          ml: { sm: 'auto' },
          '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } },
        }}
      >
        {!emCards && <GridToolbarColumnsButton />}
        {/* nos cards, só com filtro ligado na tabela: ele segue escondendo
            eventos, e sem o botão não daria para ver nem tirar */}
        {(!emCards || filtros.length > 0) && <GridToolbarFilterButton />}
        {!emCards && <GridToolbarDensitySelector />}
        {/* todas as colunas: o tipo do evento fica oculto na tabela */}
        {!emCards && <GridToolbarExport csvOptions={{ allColumns: true }} />}
      </Box>
    </GridToolbarContainer>
  );
}
