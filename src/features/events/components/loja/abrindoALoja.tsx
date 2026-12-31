import { Box, Skeleton } from '@mui/material';
import { Loading } from '../../../../components/loading';

/** A loja em branco, enquanto o evento não chega */
function AbrindoALoja() {
  return (
    <Box sx={{ position: 'relative', px: { xs: 2.5, md: 5 }, pt: 3, pb: 4 }}>
      <Loading
        frase="Abrindo a loja"
        tamanho={84}
        sx={{
          position: 'absolute',
          zIndex: 1,
          top: { xs: 90, md: 110 },
          right: { xs: 0, md: 100 },
          width: { xs: '100%', md: 'auto' },
          height: 'auto',
        }}
      />
      <Box aria-hidden sx={{ display: 'grid', gap: 1.5, mb: 6 }}>
        <Skeleton variant="rounded" width={180} height={40} />
        <Skeleton variant="rounded" width="min(200px, 60%)" height={58} />
        <Skeleton variant="rounded" width={96} height={28} />
        <Skeleton variant="rounded" width="min(460px, 86%)" height={58} />
        <Skeleton variant="rounded" width="min(360px, 74%)" height={20} />
      </Box>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: { xs: 1.5, sm: 2 },
          '& > :last-child': { gridColumn: '1 / -1' },
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={270}
            sx={{
              borderRadius: '16px',
              display: { xs: i > 1 ? 'none' : 'block', md: 'block' },
            }}
          />
        ))}
        <Skeleton variant="rounded" height={64} sx={{ borderRadius: '16px' }} />
      </Box>
    </Box>
  );
}

export { AbrindoALoja };
