import { ButtonBase, Tooltip } from '@mui/material';
import { toast } from 'react-toastify';

/** O texto que um clique copia: CPF, valor */
function Copiavel({ children }: { children: string }) {
  return (
    <Tooltip title="Clique para copiar">
      <ButtonBase
        onClick={(evento) => {
          evento.stopPropagation();
          navigator.clipboard.writeText(children);
          toast.success('Conteúdo copiado para a área de transferência!');
        }}
        sx={{
          minHeight: 24,
          borderRadius: 1,
          fontFamily: 'inherit',
          fontSize: 'inherit',
          fontWeight: 'inherit',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          cursor: 'copy',
          '&:hover': {
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          },
        }}
      >
        {children}
      </ButtonBase>
    </Tooltip>
  );
}

export { Copiavel };
