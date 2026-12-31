import { Paper, Skeleton, Box } from '@mui/material';
import { superficieSx } from '../../../components/listPageStyles';

/** O lugar dos números, da lista e do detalhe enquanto eles não chegam */
export function CandidaturasCarregando() {
  return (
    <Box
      aria-busy
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'minmax(300px, 360px) minmax(0, 1fr)',
        },
        gap: 2,
        alignItems: 'start',
      }}
    >
      <Skeleton
        variant="rounded"
        height={76}
        sx={{ gridColumn: '1 / -1', borderRadius: 3 }}
      />
      {[6, 5].map((linhas) => (
        <Paper
          key={linhas}
          sx={{ ...superficieSx, display: 'grid', gap: 1.5, p: 2 }}
        >
          {Array.from({ length: linhas }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={44} />
          ))}
        </Paper>
      ))}
    </Box>
  );
}
