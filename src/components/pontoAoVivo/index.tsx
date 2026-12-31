import { Box, BoxProps, keyframes } from '@mui/material';

const abre = keyframes`
  from { transform: none; opacity: .6 }
  70%, to { transform: scale(3); opacity: 0 }
`;

/**
 * O ponto que diz "acontecendo agora", com um anel que se abre em volta. O anel
 * cresce por `transform`: com `box-shadow` animada, o navegador redesenhava a
 * tela 60 vezes por segundo e o celular fraco não descansava.
 */
function PontoAoVivo({
  parado,
  sx,
  ...props
}: BoxProps & {
  /** Só o ponto, sem o anel */
  parado?: boolean;
}) {
  return (
    <Box
      component="i"
      aria-hidden
      {...props}
      sx={[
        {
          position: 'relative',
          flexShrink: 0,
          width: 8,
          height: 8,
          borderRadius: '50%',
          backgroundColor: 'currentColor',
          '&::after': !parado && {
            content: '""',
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            backgroundColor: 'inherit',
            animation: `${abre} 2s ease-out infinite`,
            '@media (prefers-reduced-motion: reduce)': { display: 'none' },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}

export { PontoAoVivo };
