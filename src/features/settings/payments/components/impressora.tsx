import { ReactNode } from 'react';
import { Box, keyframes, SxProps, useTheme } from '@mui/material';

/** O papel do cupom: as cores do impresso, iguais em toda parte da página */
export const useCoresDoPapel = () =>
  useTheme().palette.mode === 'dark'
    ? { papel: '#efe9dc', tinta: '#26212c', apagada: '#5f5767' }
    : { papel: '#fffdf6', tinta: '#2b2630', apagada: '#6a6170' };

/** A ponta picotada, de cima ou de baixo */
export const picotado = (lado: 'top' | 'bottom') => {
  const [giro, y] = lado === 'top' ? ['135deg', '0'] : ['-45deg', '100%'];
  const mascara = `conic-gradient(from ${giro} at ${lado}, #0000, #000 1deg 89deg, #0000 90deg) 50% ${y} / 10px 100% repeat-x`;
  return { WebkitMask: mascara, mask: mascara };
};

const impressao = keyframes`
  0% { transform: translateY(102%) }
  30%, 38% { transform: translateY(66%) }
  66%, 74% { transform: translateY(28%) }
`;

/** A boca da maquininha, com o papel saindo dela */
function Impressora({ children, sx }: { children: ReactNode; sx?: SxProps }) {
  const cores = useCoresDoPapel();

  return (
    <Box
      sx={[
        { position: 'relative', overflow: 'hidden', width: 264, height: 106 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 12,
          pt: 1.75,
          px: 1.75,
          pb: 1.5,
          color: cores.tinta,
          backgroundColor: cores.papel,
          ...picotado('top'),
          animation: `${impressao} .9s cubic-bezier(.3,.8,.4,1) backwards`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        {children}
      </Box>
      <Box
        sx={{
          position: 'absolute',
          inset: 'auto 0 0',
          height: 22,
          borderRadius: '12px 12px 0 0',
          background: 'linear-gradient(#54505f, #2b2933)',
          border: '1px solid rgb(255 255 255 / .16)',
          borderBottom: 0,
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 14,
            right: 14,
            top: 6,
            height: 5,
            borderRadius: '3px',
            background: '#0c0b10',
            boxShadow: '0 1px 0 rgb(255 255 255 / .16)',
          },
        }}
      />
    </Box>
  );
}

export { Impressora };
