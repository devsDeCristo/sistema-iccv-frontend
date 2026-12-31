import { ReactNode } from 'react';
import { Close } from '@mui/icons-material';
import {
  Box,
  Dialog,
  IconButton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { keyframes } from '@mui/system';
import { esbocoSx } from '../fachada';
import { Cena } from './cena';

const desce = keyframes({
  from: { translate: '0 -28px', opacity: 0 },
});
const sobe = keyframes({
  from: { translate: '0 60px', opacity: 0 },
});
const apaga = keyframes({ from: { filter: 'none' } });
// a rua esvazia no meio do caminho; quem anda e apaga é o próprio desenho
const esvazia = keyframes({
  from: { '--o2': 1, '--lz': '#FFD983' },
  to: { '--o2': 0, '--lz': '#4b4658' },
});

/** Onde fica a placa em cada um dos quatro telhados */
const LUGAR_DA_PLACA = ['50%', '42%', '55%', '50%'];

interface JanelaFachadaProps {
  titulo: string;
  onFechar: () => void;
  predio: number;
  /** As variáveis de `fachadaSx` */
  fachada: Record<string, string | number>;
  /** O que vai escrito na placa */
  placa: ReactNode;
  /** Fora do ar: sem cor e de luz apagada */
  apagada?: boolean;
  /** Vai sair do sistema: a janela estreita, e a luz se apaga ao abrir */
  apagando?: boolean;
  acoes: ReactNode;
  children: ReactNode;
}

/**
 * A janela que é a própria igreja: o telhado e a placa em cima, o conteúdo no
 * lugar da parede e o quarteirão dos lados. O desenho não recebe clique.
 */
function JanelaFachada({
  titulo,
  onFechar,
  predio,
  fachada,
  placa,
  apagada = false,
  apagando = false,
  acoes,
  children,
}: JanelaFachadaProps) {
  const theme = useTheme();
  const semCor = apagada || apagando;
  const acesa = !!fachada['--o1'];

  const parede = (lado: 'left' | 'right') => ({
    content: '""',
    display: { xs: 'none', sm: 'block' },
    position: 'absolute',
    top: 'calc(var(--telhado) - 1px)',
    bottom: 0,
    [lado]: 0,
    width: 14,
    transition: 'background-color .6s',
    backgroundColor:
      lado === 'left'
        ? 'color-mix(in srgb, var(--p0) calc(var(--o1) * 100%), var(--v3))'
        : 'color-mix(in srgb, var(--p1) calc(var(--o1) * 100%), var(--v4))',
  });

  return (
    <Dialog
      open
      onClose={onFechar}
      aria-labelledby="titulo-da-fachada"
      PaperProps={{
        sx: {
          ...esbocoSx(theme),
          ...fachada,
          '--telhado': { xs: '104px', sm: apagando ? '108px' : '128px' },
          '--troca': '.5s',
          '@media (max-height: 760px)': { '--telhado': '100px' },
          '@media (prefers-reduced-motion: reduce)': {
            '--troca': '0s',
            '&, & *, & *::before, & *::after': {
              animation: 'none !important',
              transition: 'none !important',
            },
          },
          ...(apagando && {
            '--o2': 0,
            '--lz': '#4b4658',
            animation: `${esvazia} 1.2s backwards`,
          }),
          // a medida e o fundo da janela comum não servem: aqui a parede é o
          // papel de dentro, e o desenho passa dos lados
          '&&&': {
            display: 'grid',
            gridTemplateRows: 'var(--telhado) minmax(0, 1fr)',
            gridTemplateColumns: 'minmax(0, 1fr)',
            width: '90vw',
            maxWidth: apagando ? 460 : 580,
            maxHeight: 'calc(90dvh - 16px)',
            overflow: 'visible',
            background: 'none',
            boxShadow: 'none',
            borderRadius: 0,
          },
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          gridArea: '1 / 1 / 3 / 2',
          position: 'relative',
          pointerEvents: 'none',
          transition: 'filter .7s',
          filter: apagando
            ? 'grayscale(.9) brightness(.62)'
            : apagada
              ? 'grayscale(.88) brightness(.8)'
              : 'none',
          ...(apagando && {
            animation: `${apaga} 1.6s .3s cubic-bezier(.4,0,.5,1) backwards`,
          }),
          '&::before': parede('left'),
          '&::after': parede('right'),
        }}
      >
        {(['e', 'd'] as const).map((lado) => (
          <Box
            key={lado}
            sx={{
              display: { xs: 'none', lg: 'block' },
              position: 'absolute',
              bottom: -14,
              width: apagando ? 178 : 210,
              height: apagando ? 280 : 330,
              [lado === 'e' ? 'right' : 'left']: 'calc(100% - 1px)',
              transform: lado === 'd' ? 'scaleX(-1)' : 'none',
              maskImage: 'linear-gradient(90deg, transparent, #000 34%)',
              animation: `${sobe} .7s ${lado === 'd' ? '.08s' : ''} cubic-bezier(.2,.9,.3,1) backwards`,
            }}
          >
            <Cena desenho={`quarteirao-${lado}`} />
          </Box>
        ))}
        {/* o chão */}
        <Box
          sx={{
            position: 'absolute',
            left: { xs: 0, sm: '-3.571%', lg: 0 },
            right: { xs: 0, sm: '-3.571%', lg: 0 },
            bottom: -14,
            height: 16,
            borderRadius: { xs: '0 0 8px 8px', lg: 0 },
            transition: 'background-color .6s',
            backgroundColor:
              'color-mix(in srgb, var(--g1) calc(var(--o1) * 100%), var(--v5))',
          }}
        />
        {/* o andaime de quem ainda está em teste */}
        <Box
          component="svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          sx={{
            position: 'absolute',
            left: { xs: 0, sm: -20 },
            top: 14,
            width: { xs: '100%', sm: 'calc(100% + 40px)' },
            height: '100%',
            fill: 'none',
            stroke: '#D9962F',
            strokeWidth: 3,
            opacity: 'var(--an)',
            clipPath: 'inset(calc((1 - var(--an)) * 100%) 0 0)',
            transition: 'opacity .3s, clip-path .8s cubic-bezier(.3,.8,.3,1)',
          }}
        >
          <path
            vectorEffect="non-scaling-stroke"
            d="M.8 100V0M4 100V0M96 100V0M99.2 100V0M0 4H100M0 22H4M0 42H4M0 62H4M0 82H4M96 22H100M96 42H100M96 62H100M96 82H100M.8 42L4 22M.8 82L4 62M99.2 42L96 22M99.2 82L96 62"
          />
        </Box>
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: { xs: 0, sm: '-3.571%' },
            width: { xs: '100%', sm: '107.143%' },
            height: 'calc(var(--telhado) + 1px)',
            filter: 'drop-shadow(0 6px 8px rgba(0, 0, 0, .22))',
            animation: `${desce} .55s .08s cubic-bezier(.2,1.2,.4,1) backwards`,
          }}
        >
          <Cena desenho={`telhado-${predio}`} />
        </Box>
      </Box>

      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          left: LUGAR_DA_PLACA[predio],
          top: `calc(var(--telhado) - ${apagando ? 48 : 60}px)`,
          transform: 'translateX(-50%)',
          display: 'grid',
          alignContent: 'center',
          width: { xs: '66%', sm: '62%' },
          minHeight: apagando ? 40 : 52,
          px: 2,
          py: 0.5,
          borderRadius: 2,
          textAlign: 'center',
          fontSize: 13,
          lineHeight: 1.35,
          transition: 'background-color .5s, box-shadow .5s, color .5s',
          ...(semCor && acesa
            ? {
                color: '#fff',
                backgroundColor: '#3a3645',
                boxShadow: 'inset 0 0 0 2px rgba(255, 255, 255, .12)',
              }
            : acesa
              ? {
                  color: '#fff',
                  backgroundColor: 'color-mix(in srgb, var(--d0) 60%, #241a33)',
                  boxShadow:
                    'inset 0 0 0 2px rgba(255, 255, 255, .24), 0 0 26px color-mix(in srgb, var(--c1) 60%, transparent)',
                }
              : {
                  color: 'text.primary',
                  backgroundColor: 'background.paper',
                  boxShadow: 'inset 0 0 0 2px var(--v5)',
                }),
        }}
      >
        {placa}
      </Box>

      <Stack
        sx={{
          gridArea: '2 / 1',
          position: 'relative',
          minWidth: 0,
          minHeight: 0,
          mx: { xs: '3.33%', sm: '14px' },
          overflow: 'hidden',
          backgroundColor: 'background.paper',
          boxShadow: '0 18px 50px rgba(0, 0, 0, .35)',
          // a sombra do telhado na parede
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: '0 0 auto',
            height: 10,
            background: 'linear-gradient(rgba(35, 25, 45, .2), transparent)',
            pointerEvents: 'none',
          },
        }}
      >
        <Stack
          component="header"
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ flexShrink: 0, pl: { xs: 2, md: 3 }, pr: 1.5, pt: 1.5, pb: 1 }}
        >
          <Typography
            id="titulo-da-fachada"
            component="h2"
            sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}
          >
            {titulo}
          </Typography>
          <IconButton
            aria-label="Fechar"
            onClick={onFechar}
            sx={{ width: { xs: 44, lg: 40 }, height: { xs: 44, lg: 40 } }}
          >
            <Close sx={{ fontSize: 20 }} />
          </IconButton>
        </Stack>
        <Box
          sx={{
            minHeight: 0,
            overflow: 'hidden auto',
            overscrollBehavior: 'contain',
            px: { xs: 2, md: 3 },
            pt: 0.5,
            pb: 2,
          }}
        >
          {children}
        </Box>
        <Stack
          component="footer"
          direction="row"
          justifyContent="flex-end"
          gap={1.5}
          sx={{
            flexShrink: 0,
            px: { xs: 2, md: 3 },
            pt: 1.5,
            pb: 2,
            borderTop: apagando ? 0 : '1px solid',
            borderColor: 'divider',
            '& > .MuiButton-root': { flex: { xs: 1, md: 'none' } },
          }}
        >
          {acoes}
        </Stack>
      </Stack>
    </Dialog>
  );
}

export { JanelaFachada };
