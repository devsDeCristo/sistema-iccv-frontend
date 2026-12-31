import { Paper, Skeleton } from '@mui/material';
import { superficieSx } from '../../../components/listPageStyles';

/** O lugar do formulário (da vaga ou da candidatura) enquanto ele não chega */
export function FormularioCarregando() {
  return (
    <Paper
      aria-busy
      sx={{ ...superficieSx, display: 'grid', gap: 2.5, p: { xs: 2, sm: 2.5 } }}
    >
      <Skeleton variant="rounded" height={40} sx={{ maxWidth: 640 }} />
      {[112, 64, 64, 160].map((altura, i) => (
        <Skeleton key={i} variant="rounded" height={altura} />
      ))}
    </Paper>
  );
}
