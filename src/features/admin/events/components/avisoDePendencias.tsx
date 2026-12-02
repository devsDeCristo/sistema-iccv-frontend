import { Alert, AlertTitle, Box } from '@mui/material';

const MAXIMO_NA_LISTA = 6;

/** Aviso acima do botão de avançar/salvar, listando o que falta */
export function AvisoDePendencias({ pendencias }: { pendencias: string[] }) {
  if (!pendencias.length) return null;
  const visiveis = pendencias.slice(0, MAXIMO_NA_LISTA);
  const resto = pendencias.length - visiveis.length;
  return (
    <Alert severity="warning" sx={{ mt: 2 }}>
      <AlertTitle>Para continuar, falta resolver:</AlertTitle>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {visiveis.map((pendencia) => (
          <li key={pendencia}>{pendencia}</li>
        ))}
        {resto > 0 && <li>e mais {resto}</li>}
      </Box>
    </Alert>
  );
}
