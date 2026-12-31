import { ReactNode } from 'react';
import { Box } from '@mui/material';
import {
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarDensitySelector,
  GridToolbarExport,
  GridToolbarExportProps,
  GridToolbarFilterButton,
} from '@mui/x-data-grid';
import { CampoDeBusca } from '../campoDeBusca';

interface BarraDaTabelaProps {
  /** Sem ela, a barra fica só com os botões */
  busca?: string;
  onBusca?: (busca: string) => void;
  /** Pelo que dá para procurar: "Pesquisar por título ou chamada" */
  exemplo?: string;
  rotulo?: string;
  /** Quantas colunas estão ocultas: vira um número ao lado de "Colunas" */
  ocultas?: number;
  /** Entre a busca e os botões: a ordem, quando não há cabeçalho para clicar */
  antes?: ReactNode;
  /** No fim da linha: a troca entre tabela e cards */
  depois?: ReactNode;
  /** O que sai no arquivo e no papel: só as linhas marcadas, por exemplo */
  exportar?: GridToolbarExportProps;
}

// sem isto o TypeScript não aceita as props da barra em `slotProps.toolbar`
declare module '@mui/x-data-grid' {
  interface ToolbarPropsOverrides extends BarraDaTabelaProps {}
}

/**
 * A barra das tabelas (DataGrid) com a busca dentro do cartão: a busca à
 * esquerda e, à direita, colunas, filtros, densidade e exportar. No celular a
 * busca ocupa a linha dela e os botões dividem a de baixo, sem ícone.
 *
 * Vai em `slots.toolbar`, com as props em `slotProps.toolbar`.
 */
function BarraDaTabela({
  busca,
  onBusca,
  exemplo = 'Pesquisar',
  rotulo = exemplo,
  ocultas,
  antes,
  depois,
  exportar,
}: BarraDaTabelaProps) {
  // com mais peças na linha, na tela média a busca fica sozinha na de cima
  const cheia = !!(antes || depois);

  return (
    <GridToolbarContainer
      sx={{
        flexWrap: { xs: 'wrap', sm: cheia ? 'wrap' : 'nowrap', lg: 'nowrap' },
        justifyContent: {
          xs: 'space-between',
          sm: cheia ? 'flex-start' : 'flex-end',
        },
        ...(cheia && { rowGap: 1 }),
        '&&': { pl: { xs: 1.5, sm: 2 } },
        '& > .MuiButton-root': {
          whiteSpace: 'nowrap',
          '& .MuiButton-startIcon': {
            display: { xs: 'none', sm: 'inherit' },
          },
        },
      }}
    >
      {onBusca && (
        <CampoDeBusca
          valor={busca ?? ''}
          onChange={onBusca}
          exemplo={exemplo}
          rotulo={rotulo}
          sx={{
            flex: {
              xs: '1 0 100%',
              sm: cheia ? '1 0 100%' : '1 1 200px',
              lg: '1 1 200px',
            },
            maxWidth: { sm: cheia ? 'none' : 340, lg: cheia ? 380 : 340 },
            mr: { sm: 'auto' },
          }}
        />
      )}
      {antes}
      <GridToolbarColumnsButton
        endIcon={
          !!ocultas && (
            <Box
              component="span"
              aria-label={`${ocultas} ocultas`}
              sx={{
                minWidth: 20,
                px: 0.5,
                borderRadius: 99,
                '&&&': { fontSize: 12 },
                lineHeight: '20px',
                textAlign: 'center',
                color: 'background.paper',
                backgroundColor: 'primary.main',
              }}
            >
              {ocultas}
            </Box>
          )
        }
      />
      <GridToolbarFilterButton />
      <GridToolbarDensitySelector />
      <GridToolbarExport {...exportar} />
      {depois}
    </GridToolbarContainer>
  );
}

export { BarraDaTabela };
