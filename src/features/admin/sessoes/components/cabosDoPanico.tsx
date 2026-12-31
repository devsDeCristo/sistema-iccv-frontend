import { Fragment } from 'react';
import { Box } from '@mui/material';
import { CORES_DOS_CABOS, Luz, naCor, Plugue } from './cabos';

/** Onde fica a sua sessão: no meio da palavra */
const MEIO = 4;
const PASSO = 52;
/** De onde cada cabo vem, acima da tela */
const ORIGENS = [-430, -300, -190, -70, 590, 710, 830, 960];

const CaboQueDesce = ({ x, d }: { x: number; d: string }) => (
  <>
    <path
      d={d}
      fill="none"
      stroke="var(--cabo)"
      strokeWidth="9"
      strokeLinecap="round"
    />
    <Luz d={d} />
    <g transform={`translate(${x + 12} 72) rotate(90)`}>
      <Plugue width={52} height={24} />
    </g>
  </>
);

/**
 * O topo da janela de pânico: um cabo por letra da palavra, e cada letra certa
 * solta o seu. O branco, no meio, é a sua sessão: esse não sai.
 */
export const CabosDoPanico = ({
  palavra,
  soltos,
}: {
  palavra: string;
  soltos: number;
}) => (
  <Box aria-hidden sx={{ position: 'relative', flexShrink: 0 }}>
    <Box
      component="svg"
      viewBox="0 0 512 128"
      sx={{
        position: 'relative',
        zIndex: 1,
        display: 'block',
        width: '100%',
        overflow: 'visible',
        mb: '-26px',
        pointerEvents: 'none',
        '& > g': {
          transition:
            'transform .6s cubic-bezier(.5, -.3, .6, 1), filter .4s, opacity .6s',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        },
      }}
    >
      {[...palavra].map((_, i) => {
        const x = 40 + PASSO * (i < MEIO ? i : i + 1) + (i < MEIO ? 0 : 16);
        const solto = i < soltos;
        return (
          <Box
            component="g"
            key={i}
            sx={{
              ...naCor(CORES_DOS_CABOS[i]),
              ...(solto && {
                transform: 'translateY(-46px)',
                filter: 'saturate(.25) brightness(.75)',
                opacity: 0.75,
              }),
            }}
          >
            <CaboQueDesce
              x={x}
              d={`M${ORIGENS[i]} -900V-40C${ORIGENS[i]} ${60 + 18 * (i % 3)} ${x} ${20 - 8 * (i % 2)} ${x} 74`}
            />
          </Box>
        );
      })}
      <Box component="g" sx={{ '--cabo': '#fff', '--sombra': '#CFC6E4' }}>
        <CaboQueDesce x={256} d="M256 -900V-40C286 0 226 30 256 74" />
      </Box>
    </Box>
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        p: { xs: '18px 3% 10px', sm: '18px 3.4% 10px' },
        borderRadius: '16px 16px 0 0',
        background: 'linear-gradient(#4A5470, #2F374F)',
        '& i': {
          display: 'grid',
          placeItems: 'center',
          width: '8.4%',
          aspectRatio: '1 / 1.1',
          borderRadius: { xs: '7px', sm: '9px' },
          fontSize: { xs: 14, sm: 16 },
          fontStyle: 'normal',
          fontWeight: 700,
          color: '#C5CBDD',
          backgroundColor: '#1D2234',
          boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, .5)',
          transition: 'background-color .35s, color .35s',
        },
      }}
    >
      {[...palavra].map((letra, i) => (
        <Fragment key={i}>
          {i === MEIO && (
            <Box
              component="i"
              sx={{
                '&&': {
                  fontSize: 12,
                  color: '#E6D8FB',
                  backgroundColor: '#5B3FA0',
                },
              }}
            >
              sua
            </Box>
          )}
          <Box
            component="i"
            sx={
              i < soltos
                ? {
                    '&&': {
                      color: '#15121e',
                      backgroundColor: `color-mix(in srgb, ${CORES_DOS_CABOS[i]} 62%, #fff)`,
                      boxShadow: `0 0 14px color-mix(in srgb, ${CORES_DOS_CABOS[i]} 60%, transparent)`,
                    },
                  }
                : undefined
            }
          >
            {letra}
          </Box>
        </Fragment>
      ))}
    </Box>
  </Box>
);
