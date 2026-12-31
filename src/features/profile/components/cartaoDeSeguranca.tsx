import { ReactNode } from 'react';
import { Paper, Typography } from '@mui/material';

interface CartaoDeSegurancaProps {
  icone: ReactNode;
  titulo: string;
  apoio: string;
  children: ReactNode;
}

/** Um assunto da aba de segurança, na mesma moldura das partes do cadastro */
function CartaoDeSeguranca({
  icone,
  titulo,
  apoio,
  children,
}: CartaoDeSegurancaProps) {
  return (
    <Paper
      component="section"
      aria-label={titulo}
      sx={{
        p: { xs: 2, sm: '16px 20px 20px' },
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        boxShadow: 'none',
      }}
    >
      <Typography
        component="h2"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontSize: 18,
          fontWeight: 600,
          lineHeight: 1.3,
          '& svg': { fontSize: 20, color: 'primary.main' },
        }}
      >
        {icone}
        {titulo}
      </Typography>
      <Typography
        sx={{ mt: 0.5, mb: 2, fontSize: 14, color: 'text.secondary' }}
      >
        {apoio}
      </Typography>
      {children}
    </Paper>
  );
}

export { CartaoDeSeguranca };
