import { ReactNode } from 'react';
import { Box, keyframes, useTheme } from '@mui/material';
import { Check, PriorityHigh } from '@mui/icons-material';

const pulo = keyframes`
  0%, 70%, 100% { opacity: .25 }
  35% { opacity: 1; transform: translateY(-3px) }
`;

/** A tela acesa, com o vidro claro */
const ACESA = 'linear-gradient(#f7fdf9, #d5ece0)';
const VERDE = '#1f7a5c';
const VERMELHO = '#b3301f';

interface MaquininhaProps {
  /** O que aparece na tela: a marca do gateway */
  children: ReactNode;
  /** Recebendo: a tela e a luz acesas */
  ligada?: boolean;
  largura?: number;
  /** O teste de conexão, na própria tela */
  teste?: 'testando' | 'ok' | 'erro';
}

/** Cada gateway é uma maquininha: acesa é a que recebe */
function Maquininha({
  children,
  ligada = false,
  largura = 84,
  teste,
}: MaquininhaProps) {
  const escuro = useTheme().palette.mode === 'dark';
  const luz = ligada ? '#4fe09a' : '#6d6878';
  const teclas = ['#b8473b', '#c9921f', ligada ? '#37b981' : '#3d8c69'];
  // as medidas são da maquininha de 84px; as outras são a mesma, em escala
  const px = (n: number) => `${(n * largura) / 84}px`;

  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: largura,
        aspectRatio: '84 / 126',
        p: `${px(16)} ${px(8)} ${px(8)}`,
        display: 'flex',
        flexDirection: 'column',
        gap: px(7),
        borderRadius: `${px(14)} ${px(14)} ${px(18)} ${px(18)}`,
        border: '1px solid rgb(255 255 255 / .14)',
        background: escuro
          ? 'linear-gradient(158deg, #716c80, #444050 42%, #2b2835)'
          : 'linear-gradient(158deg, #5b5767, #35323f 42%, #201e28)',
        boxShadow:
          'inset 0 1px 0 rgb(255 255 255 / .24), inset 0 -5px 8px rgb(0 0 0 / .34), 0 10px 16px -10px rgb(20 10 30 / .6)',
        // a boca por onde sai o papel, e a luz
        '&::before': {
          content: '""',
          position: 'absolute',
          left: px(12),
          right: px(20),
          top: px(6),
          height: px(4),
          borderRadius: '2px',
          background: '#0b0a0f',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          right: px(9),
          top: px(5),
          width: px(6),
          height: px(6),
          borderRadius: '50%',
          background: luz,
          boxShadow: ligada ? `0 0 6px ${luz}` : 'none',
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          flex: 1,
          minHeight: 0,
          borderRadius: px(7),
          border: '2px solid #100f15',
          color: ligada || teste ? '#17382e' : '#8b8698',
          background: ligada || teste ? ACESA : '#2c2a35',
          transition: 'background .5s',
          '& > .marca': {
            display: 'grid',
            transition: 'filter .5s',
            ...(!ligada && {
              filter: 'grayscale(1) brightness(.8)',
              opacity: 0.6,
            }),
          },
        }}
      >
        {teste === 'testando' ? (
          <Box sx={{ display: 'flex', gap: '5px' }}>
            {[0, 1, 2].map((i) => (
              <Box
                key={i}
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: 'currentColor',
                  animation: `${pulo} 1s ${i * 0.16}s infinite`,
                }}
              />
            ))}
          </Box>
        ) : teste ? (
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 32,
              height: 32,
              borderRadius: '50%',
              color: '#fff',
              bgcolor: teste === 'ok' ? VERDE : VERMELHO,
              '& svg': { fontSize: 20 },
            }}
          >
            {teste === 'ok' ? <Check /> : <PriorityHigh />}
          </Box>
        ) : (
          <span className="marca">{children}</span>
        )}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: `${px(3)} ${px(4)}`,
        }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <Box
            key={i}
            sx={{
              height: px(6),
              borderRadius: '2px',
              bgcolor: teclas[i - 9] ?? '#77728a',
              boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .2)',
            }}
          />
        ))}
      </Box>
    </Box>
  );
}

export { Maquininha };
