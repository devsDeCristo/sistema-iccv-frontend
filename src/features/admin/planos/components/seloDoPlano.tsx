import { ReactNode } from 'react';
import { Box } from '@mui/material';

/** "Seu plano", "Atual": o selo cheio, na cor de Planos */
function SeloDoPlano({
  icone,
  children,
}: {
  icone?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        flexShrink: 0,
        alignItems: 'center',
        gap: 0.5,
        px: 1,
        borderRadius: 99,
        fontSize: 12,
        lineHeight: '24px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: 'background.paper',
        backgroundColor: 'primary.main',
        '& svg': { fontSize: 14 },
      }}
    >
      {icone}
      {children}
    </Box>
  );
}

export { SeloDoPlano };
