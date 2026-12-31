import { ReactNode } from 'react';
import { alpha, Box, Paper, Typography, useTheme } from '@mui/material';
import {
  ChaveDoModulo,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../constants/identidadeDosModulos';

interface CaixaDoModuloProps {
  modulo: ChaveDoModulo;
  titulo: string;
  /** À direita do título: "Ver todas" */
  acao?: ReactNode;
  children: ReactNode;
}

/**
 * Um cartão de um módulo dentro de outra página (a agenda e as notícias, na
 * inicial): o alto é a faixa do módulo em ponto pequeno, tingida na cor dele e
 * com o ícone de novo, grande e esmaecido, no fundo.
 */
function CaixaDoModulo({ modulo, titulo, acao, children }: CaixaDoModuloProps) {
  const cor = corDoModulo(useTheme(), modulo);
  const Icone = ICONE_DO_MODULO[modulo];

  return (
    <Paper component="section" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Box
        component="header"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          px: 2,
          py: 1.5,
          backgroundColor: alpha(cor, 0.09),
          borderBottom: `1px solid ${alpha(cor, 0.24)}`,
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: -8,
            right: acao ? 92 : 12,
            display: 'flex',
            color: cor,
            opacity: 0.11,
            '& svg': { fontSize: 84 },
          }}
        >
          <Icone umaCor />
        </Box>
        <Box
          aria-hidden
          sx={{
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            width: 32,
            height: 32,
            borderRadius: '9px',
            backgroundColor: alpha(cor, 0.15),
            '& svg': { fontSize: 24 },
          }}
        >
          <Icone />
        </Box>
        <Typography
          component="h2"
          sx={{
            position: 'relative',
            fontSize: 18,
            lineHeight: 1.3,
            fontWeight: 600,
            letterSpacing: '-.01em',
          }}
        >
          {titulo}
        </Typography>
        {acao && (
          <Box sx={{ position: 'relative', ml: 'auto', my: -1 }}>{acao}</Box>
        )}
      </Box>
      {children}
    </Paper>
  );
}

export { CaixaDoModulo };
