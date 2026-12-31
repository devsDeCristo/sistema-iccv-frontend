import { TablePagination } from '@mui/material';

interface PaginacaoProps {
  total: number;
  /** A partir de zero */
  pagina: number;
  porPagina: number;
  opcoes: number[];
  onPagina: (pagina: number) => void;
  onPorPagina: (porPagina: number) => void;
}

/** O rodapé das listas que não são DataGrid, igual ao dele */
function Paginacao({
  total,
  pagina,
  porPagina,
  opcoes,
  onPagina,
  onPorPagina,
}: PaginacaoProps) {
  return (
    <TablePagination
      component="div"
      count={total}
      page={pagina}
      rowsPerPage={porPagina}
      rowsPerPageOptions={opcoes}
      onPageChange={(_, nova) => onPagina(nova)}
      onRowsPerPageChange={(evento) => onPorPagina(Number(evento.target.value))}
      labelRowsPerPage="Linhas por página:"
      labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
      getItemAriaLabel={(tipo) =>
        tipo === 'next' ? 'Próxima página' : 'Página anterior'
      }
      sx={{
        color: 'text.secondary',
        // no celular estreito a seta de avançar saía da tela
        '@media (max-width: 599.95px)': {
          '& .MuiTablePagination-toolbar': { px: 1 },
          '& .MuiTablePagination-input': { mx: 0.5 },
          '& .MuiTablePagination-actions': { ml: 0.5 },
        },
        '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select':
          { fontSize: 13 },
      }}
    />
  );
}

export { Paginacao };
