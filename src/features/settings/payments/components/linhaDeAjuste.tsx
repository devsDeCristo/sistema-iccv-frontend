import { ReactNode } from 'react';
import { alpha, Box, Switch, Tooltip, Typography } from '@mui/material';

interface LinhaDeAjusteProps {
  figura: ReactNode;
  titulo: string;
  children: ReactNode;
  /** O aviso em amarelo, embaixo do texto */
  aviso?: string;
  /** Fundo amarelo: é o que explica o resto da tela estar vazio */
  destaque?: boolean;
  /** Sem ela, quem está vendo não pode alternar */
  chave?: {
    ligada: boolean;
    parada: boolean;
    dica: string;
    onMudar: (ligada: boolean) => void;
  };
}

/** Uma chave da igreja toda: a figura, o que ela faz e o interruptor */
function LinhaDeAjuste({
  figura,
  titulo,
  children,
  aviso,
  destaque = false,
  chave,
}: LinhaDeAjusteProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: destaque
          ? { xs: 'flex-start', sm: 'center' }
          : 'flex-start',
        gap: { xs: 1.5, sm: destaque ? 2.5 : 1.75 },
        px: { xs: 1.75, sm: 2.5 },
        py: 2,
        bgcolor: destaque
          ? ({ palette }) => alpha(palette.warning.main, 0.09)
          : undefined,
      }}
    >
      {destaque ? (
        figura
      ) : (
        <Box
          aria-hidden
          sx={{
            display: { xs: 'none', sm: 'grid' },
            placeItems: 'center',
            flexShrink: 0,
            width: 36,
            height: 36,
            borderRadius: '10px',
            color: 'primary.main',
            bgcolor: ({ palette }) => alpha(palette.secondary.main, 0.13),
            '& svg': { fontSize: 20 },
          }}
        >
          {figura}
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.4 }}>
          {titulo}
        </Typography>
        <Typography
          sx={{ fontSize: 14, color: 'text.secondary', maxWidth: '88ch' }}
        >
          {children}
        </Typography>
        {aviso && (
          <Typography
            sx={{
              mt: 1,
              fontSize: 14,
              fontWeight: 500,
              color: 'warning.main',
            }}
          >
            {aviso}
          </Typography>
        )}
      </Box>
      {chave && (
        <Tooltip title={chave.dica}>
          <Switch
            checked={chave.ligada}
            disabled={chave.parada}
            onChange={(evento) => chave.onMudar(evento.target.checked)}
            inputProps={{ 'aria-label': titulo }}
          />
        </Tooltip>
      )}
    </Box>
  );
}

export { LinhaDeAjuste };
