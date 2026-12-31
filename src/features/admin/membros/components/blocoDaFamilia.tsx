import { ReactNode } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { HomeOutlined, PersonOutline } from '@mui/icons-material';

interface BlocoDaFamiliaProps {
  /** Sem cor é o bloco de quem não tem família: a borda fica tracejada */
  cor?: string;
  /** O nome, ou o botão dele, quando dá para renomear e desfazer */
  nome: ReactNode;
  /** Quantas pessoas do bloco estão à vista */
  quantos: number;
  children: ReactNode;
}

/**
 * Uma família: a borda e o alto na cor dela, e as pessoas embaixo. Serve à lista
 * de Membros e à prévia da janela de juntar.
 */
function BlocoDaFamilia({ cor, nome, quantos, children }: BlocoDaFamiliaProps) {
  const { palette } = useTheme();
  const tom = cor ?? palette.border;
  const mistura = (quanto: number, fundo: string) =>
    `color-mix(in srgb, ${tom} ${quanto}%, ${fundo})`;

  return (
    <Box
      component="section"
      role="rowgroup"
      style={{ '--linha': mistura(20, palette.divider) } as object}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 3,
        border: `1px solid ${mistura(36, palette.divider)}`,
        backgroundColor: 'background.paper',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '0 auto 0 0',
          zIndex: 1,
          width: 6,
          background: cor
            ? cor
            : `repeating-linear-gradient(180deg, ${tom} 0 7px, transparent 7px 12px)`,
        },
      }}
    >
      <Box
        component="header"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          minHeight: { xs: 48, lg: 40 },
          pl: 2.5,
          pr: 2,
          py: 0.25,
          backgroundColor: mistura(14, palette.background.paper),
          '& > svg': { fontSize: 20, color: mistura(60, palette.text.primary) },
        }}
      >
        {cor ? <HomeOutlined aria-hidden /> : <PersonOutline aria-hidden />}
        <Typography
          component="h2"
          noWrap
          sx={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600 }}
        >
          {nome}
        </Typography>
        <Typography
          sx={{ flexShrink: 0, fontSize: 14, color: 'text.secondary' }}
        >
          {quantos} {quantos === 1 ? 'membro' : 'membros'}
        </Typography>
      </Box>
      {children}
    </Box>
  );
}

export { BlocoDaFamilia };
