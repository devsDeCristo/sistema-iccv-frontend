import { alpha, Theme } from '@mui/material';

/**
 * A linha do tamanho do que tem dentro. Função única: uma nova a cada redesenho
 * fazia a tabela medir todas as linhas de novo.
 */
export const alturaAutomatica = () => 'auto' as const;

/**
 * Visual das tabelas do sistema, num lugar só: o cabeçalho não se separa por cor
 * de fundo, e sim pela letra menor e pela linha. O contorno da superfície é do
 * `MuiPaper` do tema.
 */
export const dataGridSx = (theme: Theme) => ({
  // a sombra e o raio são do Card que envolve; o grid vai de ponta a ponta
  border: 0,
  fontSize: 14,
  '--unstable_DataGrid-radius': 0,

  /**
   * A barra de ferramentas (colunas, filtros, densidade, exportar). Fica aqui, e
   * não num toolbar próprio de cada lista: como a regra desce da raiz do grid,
   * vale para o `GridToolbar` padrão e para os customizados.
   */
  '& .MuiDataGrid-toolbarContainer': {
    gap: 0.5,
    p: 1.5,
    pb: 1,
    '& .MuiButton-root': {
      minHeight: { xs: 44, lg: 36 },
      px: 1,
      fontSize: 13,
      fontWeight: 500,
      color: theme.palette.text.secondary,
      '&:hover': {
        color: theme.palette.text.primary,
        backgroundColor: theme.palette.background.hover,
      },
    },
  },

  '& .MuiDataGrid-columnHeaders': {
    backgroundColor: 'transparent',
    borderTop: `1px solid ${theme.palette.divider}`,
    borderBottom: `1px solid ${theme.palette.divider}`,
    borderRadius: 0,
  },
  '& .MuiDataGrid-columnHeaderTitle': {
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.secondary,
  },
  // separador de coluna sai: só suja, já que o cabeçalho não tem fundo próprio
  '& .MuiDataGrid-columnSeparator': {
    display: 'none',
  },

  // separador entre linhas mais leve que o divider cheio, que pesava a tabela
  '& .MuiDataGrid-cell': {
    borderBottom: `1px solid ${alpha(theme.palette.divider, 0.55)}`,
  },
  '& .MuiDataGrid-row:last-of-type .MuiDataGrid-cell': {
    borderBottom: 'none',
  },
  '& .MuiDataGrid-row:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.06),
  },
  '& .MuiDataGrid-row.Mui-selected, & .MuiDataGrid-row.Mui-selected:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.13),
  },

  '& .MuiDataGrid-footerContainer': {
    backgroundColor: 'transparent',
    border: 0,
    borderTop: `1px solid ${theme.palette.divider}`,
    minHeight: '48px !important',
    color: theme.palette.text.secondary,
    '& .MuiTablePagination-root': { color: 'inherit' },
    '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select':
      { fontSize: 13 },
  },

  /**
   * Classes para aplicar por coluna, via `cellClassName` na definição:
   * `numerica` em CPF, datas e valores, para os dígitos não dançarem de largura
   * entre as linhas; `destaque` na coluna que identifica o registro.
   */
  '& .celula-numerica': {
    fontVariantNumeric: 'tabular-nums',
  },
  '& .celula-destaque': {
    fontWeight: 500,
  },

  '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within': {
    outline: 'none',
  },
  '& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within':
    {
      outline: 'none',
    },
});

/** As linhas viram uma grade de cards; as medidas em linha do DataGrid saem */
export const emCardsSx = {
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

/**
 * Casca do Card que envolve a tabela. O raio de 12px é o das superfícies de
 * página; o `overflow` é o que faz a linha do cabeçalho respeitar o canto.
 */
export const cardTabelaSx = {
  borderRadius: 3,
  overflow: 'hidden',
};

/**
 * Superfície de página: o Paper que segura busca, filtros e botões acima da
 * tabela. Só o raio — a sombra e a ausência de borda vêm do `MuiPaper` do tema.
 */
export const superficieSx = {
  borderRadius: 3,
};

/**
 * A sombra dos cards-objeto da área do membro (o ingresso de Eventos, a
 * folha de Solicitações, a carteira de Oportunidades), em `drop-shadow`: ela
 * segue o recorte (furos, picote), onde a de caixa passava reto. No escuro,
 * um contorno claro de 1px separa o papel do fundo.
 */
export const sombraDeCartao = (theme: Theme) =>
  theme.palette.mode === 'dark'
    ? 'drop-shadow(0 0 1px rgba(255,255,255,.16)) drop-shadow(0 6px 12px rgba(0,0,0,.45))'
    : 'drop-shadow(0 1px 1px rgba(16,24,40,.06)) drop-shadow(0 6px 10px rgba(16,24,40,.08))';

/**
 * Sem os nomes das colunas no celular: para a tabela que lá vira cartões
 * (`linhasEmCartaoNoCelularSx`), também enquanto ela carrega ou está vazia.
 */
export const semCabecalhoNoCelularSx = {
  '@media (max-width: 599.95px)': {
    '& .MuiDataGrid-columnHeaders': { display: 'none' },
    '& .MuiDataGrid-toolbarContainer': {
      borderBottom: '1px solid',
      borderColor: 'divider',
    },
    '& .MuiDataGrid-virtualScroller': { overflow: 'hidden !important' },
  },
};

/**
 * A tabela que no celular vira uma lista de cartões, uma linha embaixo da
 * outra, sem rolagem de lado: some o cabeçalho e cada célula entra na grade da
 * linha (a grade e o lugar de cada coluna são da tela, em `gridTemplateAreas`
 * e pelo `data-field`). Colunas, filtros e páginas continuam as do DataGrid,
 * que precisa de `disableVirtualization`: as medidas em linha dele são
 * trocadas aqui.
 */
export const linhasEmCartaoNoCelularSx = {
  '@media (max-width: 599.95px)': {
    '& .MuiDataGrid-virtualScroller': {
      height: 'auto !important',
      overflow: 'hidden !important',
    },
    '& .MuiDataGrid-virtualScrollerContent': {
      width: '100% !important',
      height: 'auto !important',
      minHeight: '0 !important',
    },
    '& .MuiDataGrid-virtualScrollerRenderZone': {
      position: 'static',
      width: '100%',
      transform: 'none !important',
    },
    '& .MuiDataGrid-row': {
      display: 'grid',
      width: '100% !important',
      minHeight: '0 !important',
      maxHeight: 'none !important',
    },
    '& .MuiDataGrid-row > .MuiDataGrid-cell[data-field]': {
      width: 'auto !important',
      minWidth: '0 !important',
      maxWidth: 'none !important',
      minHeight: '0 !important',
      maxHeight: 'none !important',
      p: 0,
      border: 0,
    },
    // a célula vazia do fim da linha, que preenche a largura que sobra
    '& .MuiDataGrid-row > .MuiDataGrid-cell:not([data-field])': {
      display: 'none',
    },
    '& .MuiDataGrid-row:not(:last-of-type)': {
      borderBottom: '1px solid',
      borderColor: 'divider',
    },
  },
};

/**
 * Barra de busca e filtros das listagens, no celular: cada item da barra e
 * cada campo, select ou grupo de botões de filtro ocupa a linha inteira.
 *
 * Sem isto, o campo pedia `width: 100%` de uma caixa que, numa barra em linha
 * com quebra, encolhia até o tamanho do conteúdo — e no celular a busca, o
 * select de status e o botão de criar ficavam estreitos, cada um de um
 * tamanho. Os filhos são forçados (`&&`, especificidade dobrada) porque cada
 * tela dá larguras próprias para a tela grande.
 *
 * Só abaixo do `sm`: da tela média para cima a barra segue como cada tela
 * desenhou.
 */
export const barraLarguraCheiaNoCelularSx = {
  '@media (max-width: 599.95px)': {
    '&& > *, && .MuiFormControl-root, && .MuiToggleButtonGroup-root, && .MuiAutocomplete-root':
      { width: '100%' },
    '&& .MuiToggleButtonGroup-root > .MuiToggleButton-root': { flex: 1 },
  },
};
