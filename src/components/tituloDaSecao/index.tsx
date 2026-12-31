import { ElementType, ReactNode } from 'react';
import { alpha, Box, Typography, useTheme } from '@mui/material';
import {
  ChaveDoModulo,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../constants/identidadeDosModulos';

interface TituloDaSecaoProps {
  /** De que módulo é a seção: dá a cor e o ícone. Sem ele, a cor do tema */
  modulo?: ChaveDoModulo;
  /** No lugar do ícone do módulo (o ingresso, dentro de Eventos) */
  Icone?: ElementType;
  children: ReactNode;
  /** À direita: quantos são */
  lado?: ReactNode;
}

/** O título de um bloco da página, com o ícone do módulo num quadrado */
function TituloDaSecao({ modulo, Icone, children, lado }: TituloDaSecaoProps) {
  const theme = useTheme();
  const cor = modulo ? corDoModulo(theme, modulo) : theme.palette.primary.main;
  const Desenho = Icone ?? (modulo && ICONE_DO_MODULO[modulo]);

  return (
    <Box
      component="header"
      sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}
    >
      {Desenho && (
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
            // o ícone do módulo tem as cores dele; os outros seguem a do quadro
            color: cor,
            '& svg': { fontSize: modulo ? 24 : 20 },
          }}
        >
          <Desenho />
        </Box>
      )}
      <Typography
        component="h2"
        sx={{
          flex: 1,
          minWidth: 0,
          fontSize: 18,
          lineHeight: 1.3,
          fontWeight: 600,
          letterSpacing: '-.01em',
        }}
      >
        {children}
      </Typography>
      {lado && (
        <Typography
          component="span"
          sx={{ flexShrink: 0, fontSize: 14, color: 'text.secondary' }}
        >
          {lado}
        </Typography>
      )}
    </Box>
  );
}

export { TituloDaSecao };
