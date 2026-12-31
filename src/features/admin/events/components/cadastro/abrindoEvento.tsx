import { Box, Paper, Skeleton } from '@mui/material';
import { Header } from '../../../../../components/header';
import { Loading } from '../../../../../components/loading';
import { PageStyle } from '../../../../../components/pageStyle';

/** A edição enquanto o evento não chega */
function AbrindoEvento() {
  return (
    <PageStyle>
      <Header title="Editar evento" modulo="eventos" />
      <Skeleton variant="rounded" height={66} sx={{ mb: 2, borderRadius: 3 }} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { lg: 'minmax(0, 1fr) 262px' },
          gap: 2,
        }}
      >
        <Paper
          aria-hidden
          sx={{ display: { xs: 'none', lg: 'grid' }, gap: 2, p: 2.5 }}
        >
          <Skeleton width={180} height={28} />
          {[40, 40, 56, 40, 180].map((altura, i) => (
            <Skeleton key={i} variant="rounded" height={altura} />
          ))}
        </Paper>
        <Paper sx={{ py: 10, height: 'fit-content' }}>
          <Loading frase="Abrindo o evento" />
        </Paper>
      </Box>
    </PageStyle>
  );
}

export { AbrindoEvento };
