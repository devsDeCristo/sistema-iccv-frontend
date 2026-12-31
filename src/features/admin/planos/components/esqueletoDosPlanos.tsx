import { Box, Paper, Skeleton } from '@mui/material';
import { MODULOS } from '../../../../constants/modulos';
import { gradeDosPlanos } from './estilos';

/** O lugar dos cartões enquanto os planos não chegam */
function EsqueletoDosPlanos({ quantos = 4 }: { quantos?: number }) {
  return (
    <Box aria-hidden sx={gradeDosPlanos}>
      {Array.from({ length: quantos }, (_, i) => (
        <Paper key={i} sx={{ p: 2, pt: 2.5, borderRadius: '14px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton width="55%" height={24} />
          </Box>
          <Skeleton width="45%" height={32} sx={{ my: 1 }} />
          <Skeleton width="90%" height={18} sx={{ mb: 1 }} />
          {MODULOS.map(({ value }) => (
            <Skeleton key={value} height={22} sx={{ my: 1 }} />
          ))}
        </Paper>
      ))}
    </Box>
  );
}

export { EsqueletoDosPlanos };
