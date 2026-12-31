import { Box } from '@mui/material';
import { SimboloCarregando } from './simbolo';

/**
 * O aviso de carregamento no cabeçalho da página, no lugar da descrição:
 * enquanto os dados não chegam, diz o que está sendo buscado.
 */
function Buscando({ children }: { children: string }) {
  return (
    <Box
      component="span"
      role="status"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
    >
      <SimboloCarregando tamanho={24} />
      {children}…
    </Box>
  );
}

export { Buscando };
