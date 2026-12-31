import { Box, Paper, Skeleton } from '@mui/material';

const lista = (n: number) => Array.from({ length: n }, (_, i) => i);

/** O lugar dos blocos enquanto a resposta não chega */
export function EsqueletoDaHome({ sistema }: { sistema: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'grid',
        gap: 2.5,
        maskImage: 'linear-gradient(#000 60%, transparent)',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gap: { xs: 1.25, sm: 2 },
          gridTemplateColumns: sistema
            ? { md: 'repeat(2, minmax(0, 1fr))' }
            : {
                xs: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(3, minmax(0, 1fr))',
              },
        }}
      >
        {lista(sistema ? 4 : 6).map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            sx={{
              height: sistema ? 300 : { xs: 168, sm: 148 },
              borderRadius: '14px',
            }}
          />
        ))}
      </Box>
      {!sistema && (
        <Paper sx={{ borderRadius: 3, p: 2 }}>
          <Skeleton width={210} height={24} />
          <Skeleton variant="rounded" height={148} sx={{ my: 1.5 }} />
          {lista(3).map((i) => (
            <Box key={i} sx={{ display: 'flex', gap: 2, py: 1.25 }}>
              <Skeleton variant="rounded" width={48} height={44} />
              <Box sx={{ flex: 1 }}>
                <Skeleton width="45%" height={20} />
                <Skeleton width="60%" height={18} />
              </Box>
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
}
