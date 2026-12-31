import { Box, SxProps, Theme, useTheme } from '@mui/material';
import { ReactNode } from 'react';

interface PageProps {
  children: ReactNode;
  /** ajuste da página, por cima do padrão (ex.: menos respiro no topo) */
  sx?: SxProps<Theme>;
}

function PageStyle({ children, sx }: PageProps) {
  const theme = useTheme();
  return (
    <Box
      width="100%"
      sx={[
        {
          backgroundColor: theme.palette.background.default,
          p: { xs: 2, sm: 3, lg: 4 },
          // a barra do topo já afasta a página: a faixa do módulo fica perto
          pt: { lg: 1 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

export { PageStyle };
