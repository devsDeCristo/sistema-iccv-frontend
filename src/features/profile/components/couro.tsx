import { ReactNode } from 'react';
import { Box, SxProps, Theme } from '@mui/material';
import { LinhasDeSeguranca } from './linhasDeSeguranca';

/** O fundo vinho das chaves, o mesmo no claro e no escuro */
function Couro({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box
      sx={[
        {
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 3,
          color: '#F9EDE9',
          background:
            'linear-gradient(140deg, #6E2437, #4A1626 60%, #3A101D) #6E2437',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <LinhasDeSeguranca
        de="documento"
        cores={['#E69AAA', '#E9B949']}
        sx={{ opacity: 0.18 }}
      />
      {children}
    </Box>
  );
}

/** A barra de metal onde as chaves ficam penduradas */
function Argola({ sx }: { sx?: SxProps<Theme> }) {
  return (
    <Box
      aria-hidden
      sx={[
        {
          position: 'absolute',
          left: '12%',
          right: '12%',
          top: 8,
          height: 6,
          borderRadius: '3px',
          background: 'linear-gradient(#F4F5FA, #A4A9B8 55%, #6A7081)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, .35)',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}

export { Argola, Couro };
