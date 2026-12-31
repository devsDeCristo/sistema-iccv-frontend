import { Box, SxProps, Theme } from '@mui/material';
import { Lock } from '@mui/icons-material';
import { anima } from './estilos';

interface AvisoDeFechadoProps {
  children: string;
  /** No cartão da página, e não por cima da capa */
  noPapel?: boolean;
  sx?: SxProps<Theme>;
}

/** No lugar do botão, quando não dá para se inscrever: o motivo */
function AvisoDeFechado({ children, noPapel, sx }: AvisoDeFechadoProps) {
  return (
    <Box
      sx={[
        (theme) => {
          const claro = noPapel && theme.palette.mode === 'light';
          return {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            width: noPapel ? '100%' : { xs: '100%', md: 'auto' },
            minHeight: 50,
            py: 0.75,
            pl: 1,
            pr: 2.5,
            borderRadius: 99,
            border: '2px dashed',
            borderColor: claro
              ? 'rgba(22, 19, 30, .4)'
              : 'rgba(255, 255, 255, .42)',
            backgroundColor: claro ? '#F6F2EE' : 'rgba(21, 18, 30, .7)',
            color: claro ? theme.palette.text.primary : '#fff',
            fontSize: noPapel ? 14 : { xs: 14, md: 16 },
            fontWeight: 600,
            lineHeight: 1.25,
            textAlign: 'left',
            '& svg': {
              flexShrink: 0,
              boxSizing: 'border-box',
              width: 32,
              height: 32,
              p: 0.75,
              borderRadius: '50%',
              backgroundColor: claro
                ? 'rgba(22, 19, 30, .1)'
                : 'rgba(255, 255, 255, .15)',
              ...anima('trancar .6s 1.2s 2'),
            },
          };
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Lock />
      <span>{children}</span>
    </Box>
  );
}

export { AvisoDeFechado };
