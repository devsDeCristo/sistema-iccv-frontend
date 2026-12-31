import { Box, BoxProps, Typography } from '@mui/material';
import { Buscando } from './buscando';
import { SimboloCarregando } from './simbolo';

interface LoadingProps extends BoxProps {
  /** O que está vindo, sem as reticências: "Buscando membros" */
  frase?: string;
  tamanho?: number;
}

/** O carregamento padrão do sistema: a coroa que muda de forma e a frase */
function Loading({ frase, tamanho = 72, ...props }: LoadingProps) {
  return (
    <Box
      role="status"
      aria-label={frase ?? 'Carregando'}
      display="flex"
      flexDirection="column"
      gap={2}
      width="100%"
      height="100%"
      alignItems="center"
      justifyContent="center"
      {...props}
    >
      <SimboloCarregando tamanho={tamanho} />
      {frase && (
        <Typography sx={{ fontSize: 16, fontWeight: 500 }}>
          {frase}...
        </Typography>
      )}
    </Box>
  );
}

export { Buscando, Loading, SimboloCarregando };
