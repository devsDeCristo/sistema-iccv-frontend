import { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

/** Uma seção das telas de configuração: título, o que ela decide e o conteúdo */
function Secao({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children: ReactNode;
}) {
  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography
          component="h2"
          sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3 }}
        >
          {titulo}
        </Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          {descricao}
        </Typography>
      </Box>
      {children}
    </Stack>
  );
}

export { Secao };
