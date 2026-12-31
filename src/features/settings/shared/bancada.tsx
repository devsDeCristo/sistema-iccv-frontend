import { ReactNode } from 'react';
import { Box } from '@mui/material';

/** A bancada marrom no alto das confirmações das configurações */
export const Bancada = ({
  children,
  sx,
}: {
  children: ReactNode;
  sx?: object;
}) => (
  <Box
    aria-hidden
    sx={{
      position: 'relative',
      flexShrink: 0,
      height: 136,
      overflow: 'hidden',
      display: 'grid',
      justifyItems: 'center',
      background:
        'radial-gradient(90% 120% at 50% 100%, #8a6c55, #54402f 56%, #35281e)',
      ...sx,
    }}
  >
    {children}
  </Box>
);
