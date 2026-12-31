import { ReactNode } from 'react';
import { Box, keyframes, SxProps } from '@mui/material';
import { DoneAll, WhatsApp } from '@mui/icons-material';

const chega = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(.9) }
`;

interface CelularProps {
  /** O que está na tela. Vazia, o aparelho aparece apagado */
  children?: ReactNode;
  largura: number;
  altura?: number;
  sx?: SxProps;
}

/** O celular da igreja, de onde os avisos saem */
function Celular({
  children,
  largura,
  altura = (largura * 272) / 132,
  sx,
}: CelularProps) {
  return (
    <Box
      aria-hidden
      sx={[
        {
          position: 'relative',
          flexShrink: 0,
          width: largura,
          height: altura,
          p: 0.75,
          borderRadius: `${largura * 0.15}px`,
          border: '1px solid rgb(255 255 255 / .16)',
          background: 'linear-gradient(150deg, #5b5767, #2b2933 46%, #1c1a23)',
          boxShadow:
            'inset 0 1px 0 rgb(255 255 255 / .26), 0 18px 30px -16px rgb(20 10 30 / .7)',
          // o botão do lado
          '&::after': {
            content: '""',
            position: 'absolute',
            right: -3,
            top: '27%',
            width: 3,
            height: '15%',
            borderRadius: '0 2px 2px 0',
            background: '#3a3743',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          position: 'relative',
          height: '100%',
          overflow: 'hidden',
          borderRadius: `${largura * 0.11}px`,
          color: '#8b8698',
          background: '#16141c',
          // a câmera
          '&::after': {
            content: '""',
            position: 'absolute',
            left: '50%',
            top: 6,
            width: 8,
            height: 8,
            ml: '-4px',
            borderRadius: '50%',
            background: '#0b0a0f',
          },
        }}
      >
        {children ?? (
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              height: '100%',
              pb: '25%',
              background:
                'linear-gradient(135deg, rgb(255 255 255 / .09) 40%, transparent 40.5%)',
            }}
          >
            <WhatsApp sx={{ fontSize: 38, opacity: 0.55 }} />
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** A tela do celular conectado: os avisos já enviados */
function Conversa({ igreja }: { igreja: string }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 1,
        height: '100%',
        background: '#ece3d6',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          width: '100%',
          p: '20px 8px 7px',
          color: '#fff',
          background: '#1c6b55',
          fontSize: 12,
          fontWeight: 600,
          '& svg': { fontSize: 20 },
          '& span': {
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          },
        }}
      >
        <WhatsApp />
        <span>{igreja}</span>
      </Box>
      {[
        ['88%', '62%'],
        ['64%', '38%'],
        ['80%', '54%'],
      ].map((linhas, i) => (
        <Box
          key={i}
          sx={{
            position: 'relative',
            display: 'grid',
            gap: '5px',
            width: '78%',
            mr: 1,
            p: '9px 9px 15px',
            borderRadius: '9px 9px 2px 9px',
            background: '#d9f5cb',
            boxShadow: '0 1px 1px rgb(30 20 40 / .18)',
            animation: `${chega} .5s ${0.3 + i * 0.35}s cubic-bezier(.3,1.3,.5,1) backwards`,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            '& i': {
              height: 4,
              borderRadius: '2px',
              background: 'rgb(29 58 36 / .34)',
            },
            '& svg': {
              position: 'absolute',
              right: 6,
              bottom: 2,
              fontSize: 14,
              color: '#2273b8',
            },
          }}
        >
          {linhas.map((width) => (
            <i key={width} style={{ width }} />
          ))}
          <DoneAll />
        </Box>
      ))}
    </Box>
  );
}

export { Celular, Conversa };
