import { Theme } from '@mui/material';
import { SystemStyleObject } from '@mui/system';
import { dataGridSx, emCardsSx } from '../../../../components/listPageStyles';

/** As tabelas do Controle de acesso: linhas de altura livre, ou os cards delas */
export const gradeSx = (
  theme: Theme,
  emCards: boolean,
  larguraDoCard: number
): SystemStyleObject<Theme>[] => [
  dataGridSx(theme),
  {
    '--DataGrid-overlayHeight': '280px',
    '& .MuiDataGrid-cell, & .MuiDataGrid-columnHeader': { px: 1 },
    '& .MuiDataGrid-row--dynamicHeight > .MuiDataGrid-cell': { minHeight: 60 },
  },
  ...(emCards
    ? [
        emCardsSx,
        {
          '& .MuiDataGrid-virtualScrollerRenderZone': {
            gridTemplateColumns: `repeat(auto-fill, minmax(min(${larguraDoCard}px, 100%), 1fr))`,
          },
        },
      ]
    : []),
];
