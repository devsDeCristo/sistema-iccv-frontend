import { ReactNode } from 'react';
import { alpha, Box, Paper } from '@mui/material';
import { NavegacaoDasPartes } from './navegacaoDasPartes';

interface MolduraDoCadastroProps {
  foto?: ReactNode;
  children: ReactNode;
}

/** A foto e as partes do cadastro ao lado, e o formulário no meio */
function MolduraDoCadastro({ foto, children }: MolduraDoCadastroProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: '232px minmax(0, 1fr)',
        },
        gap: 2,
        alignItems: 'start',
      }}
    >
      <Box
        sx={{
          // some como caixa nas telas menores, para a fita ficar presa em cima
          // enquanto o formulário rola
          display: { xs: 'contents', lg: 'grid' },
          gap: 2,
          position: 'sticky',
          top: 16,
        }}
      >
        {foto && (
          <Paper
            sx={{
              position: 'relative',
              p: 2,
              pt: 3,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 3,
              boxShadow: 'none',
              // o furo do cordão
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 10,
                left: { xs: 16, lg: 'calc(50% - 20px)' },
                width: 40,
                height: 6,
                borderRadius: 1,
                backgroundColor: ({ palette }) =>
                  alpha(palette.secondary.main, 0.34),
              },
            }}
          >
            {foto}
          </Paper>
        )}
        <NavegacaoDasPartes />
      </Box>
      <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

export { MolduraDoCadastro };
