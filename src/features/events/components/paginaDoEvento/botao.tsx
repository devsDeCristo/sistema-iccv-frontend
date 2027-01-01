import { ComponentType, ReactNode } from 'react';
import { Box, ButtonBase, SvgIconProps, SxProps, Theme } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import { CARVAO } from '../../../../themes/cores';
import { anima } from './estilos';

const VERDE_DO_WHATSAPP = '#25D366';

/** Fundo, texto, bolinha do ícone e ícone de cada botão */
const JEITOS = {
  cheio: {
    fundo: 'var(--primaria)',
    texto: 'var(--sobrePrimaria)',
    bola: 'var(--sobrePrimaria)',
    icone: 'var(--primaria)',
  },
  whatsapp: {
    fundo: `color-mix(in srgb, ${VERDE_DO_WHATSAPP} 13%, ${CARVAO})`,
    texto: '#fff',
    bola: VERDE_DO_WHATSAPP,
    icone: '#06210F',
    contorno: VERDE_DO_WHATSAPP,
  },
  vazado: {
    fundo: `color-mix(in srgb, #fff 10%, ${CARVAO})`,
    texto: '#fff',
    bola: '#fff',
    icone: CARVAO,
    contorno: 'rgba(255, 255, 255, .7)',
  },
};

interface BotaoDoEventoProps {
  Icone: ComponentType<SvgIconProps>;
  onClick: () => void;
  jeito?: keyof typeof JEITOS;
  /** Ocupa a largura toda também na tela grande */
  largo?: boolean;
  sx?: SxProps<Theme>;
  children: ReactNode;
}

/**
 * O botão da página do evento, nas cores dele. No hover, a bolinha do ícone
 * cresce até tomar o botão e o ícone dá lugar a uma seta.
 */
function BotaoDoEvento({
  Icone,
  onClick,
  jeito = 'cheio',
  largo = false,
  sx,
  children,
}: BotaoDoEventoProps) {
  const cores = JEITOS[jeito];
  const contorno = 'contorno' in cores ? cores.contorno : undefined;
  // o principal tem o ícone à direita; os outros, à esquerda
  const iconeNoFim = jeito === 'cheio';
  // o WhatsApp continua com o ícone dele: é o que diz para onde o botão leva
  const viraSeta = jeito !== 'whatsapp';

  const styles = {
    botao: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      flexDirection: iconeNoFim ? 'row-reverse' : 'row',
      gap: iconeNoFim ? 2 : 1.25,
      width: largo ? '100%' : { xs: '100%', md: 'auto' },
      minHeight: 50,
      py: 0.75,
      pl: iconeNoFim ? 3 : 0.75,
      pr: iconeNoFim ? 0.75 : 2.5,
      borderRadius: 99,
      backgroundColor: cores.fundo,
      color: cores.texto,
      boxShadow: contorno ? `inset 0 0 0 2px ${contorno}` : 'none',
      fontSize: 16,
      fontWeight: 700,
      lineHeight: 1.2,
      transition: 'color .3s .06s, transform .2s, box-shadow .3s',
      // um brilho que passa de tempos em tempos
      ...(iconeNoFim && {
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: '-20% auto -20% 0',
          width: 60,
          transform: 'translateX(-120px) skewX(-20deg)',
          backgroundImage:
            'linear-gradient(90deg, transparent, rgba(255, 255, 255, .5), transparent)',
          ...anima('brilhar 5.2s 1.4s ease-in-out infinite'),
        },
      }),
      '@keyframes brilhar': {
        '24%, to': { transform: 'translateX(760px) skewX(-20deg)' },
      },
      '&:hover, &.Mui-focusVisible': {
        color: cores.icone,
        transform: 'translateY(-2px)',
        // a bolinha cobre o fundo: sem o contorno, o botão some na capa escura
        ...(iconeNoFim && { boxShadow: `0 0 0 2px ${cores.fundo}` }),
      },
      '&.Mui-focusVisible': {
        outline: '3px solid',
        outlineColor: 'currentColor',
        outlineOffset: 3,
      },
      '&:hover .bola::before, &.Mui-focusVisible .bola::before': {
        transform: 'scale(19)',
      },
      ...(viraSeta && {
        '&:hover .icone, &.Mui-focusVisible .icone': {
          transform: 'translateX(18px)',
          opacity: 0,
        },
        '&:hover .seta, &.Mui-focusVisible .seta': {
          transform: 'none',
          opacity: 1,
        },
      }),
      '@media (prefers-reduced-motion: reduce)': {
        transition: 'none',
        '&:hover': { transform: 'none' },
      },
    },
    bola: {
      position: 'relative',
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      width: 38,
      height: 38,
      color: cores.icone,
      '&::before': {
        content: '""',
        position: 'absolute',
        zIndex: -1,
        inset: 0,
        borderRadius: '50%',
        backgroundColor: cores.bola,
        transition: 'transform .5s cubic-bezier(.3, .75, .25, 1)',
      },
      '& svg': {
        gridArea: '1 / 1',
        fontSize: 20,
        transition: 'transform .36s cubic-bezier(.3, .8, .2, 1), opacity .24s',
      },
      '& .seta': { transform: 'translateX(-18px)', opacity: 0 },
    },
    texto: {
      flex: 1,
      minWidth: 0,
      textAlign: 'center',
      textWrap: 'balance',
      // o texto fica no meio do botão, e não no meio do que o ícone deixa
      ...(iconeNoFim
        ? { pl: largo ? 3.75 : { xs: 3.75, md: 0 } }
        : { pr: largo ? 3.75 : { xs: 3.75, md: 0 } }),
    },
  };

  return (
    <ButtonBase
      focusRipple={false}
      disableRipple
      onClick={onClick}
      sx={[styles.botao, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Box component="span" aria-hidden className="bola" sx={styles.bola}>
        <Icone className="icone" />
        {viraSeta && <ArrowForward className="seta" />}
      </Box>
      <Box component="span" sx={styles.texto}>
        {children}
      </Box>
    </ButtonBase>
  );
}

export { BotaoDoEvento };
