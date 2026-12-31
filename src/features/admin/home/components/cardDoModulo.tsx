import { Link } from 'react-router-dom';
import { ButtonBase, Box, Typography, useTheme } from '@mui/material';
import { ArrowOutward, LockOutlined } from '@mui/icons-material';
import {
  ChaveDoModulo,
  CORES_DO_MODULO,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { MiniaturaDoModulo } from './miniaturaDoModulo';

interface CardDoModuloProps {
  modulo: ChaveDoModulo;
  nome: string;
  descricao: string;
  link: string;
  /** O plano da igreja não tem o módulo: o que dizer e onde se resolve */
  foraDoPlano?: { link: string; texto: string; fora: string };
  onApontar: () => void;
}

/** O card de um módulo na home: a cor, o ícone e o objeto dele em miniatura */
export function CardDoModulo({
  modulo,
  nome,
  descricao,
  link,
  foraDoPlano,
  onApontar,
}: CardDoModuloProps) {
  const { palette } = useTheme();
  const escuro = palette.mode === 'dark';
  const cores = CORES_DO_MODULO[modulo][escuro ? 'escuro' : 'claro'];
  const Icone = ICONE_DO_MODULO[modulo];
  const mistura = (parte: number, com: string) =>
    `color-mix(in srgb, var(--cor) ${parte}%, ${com})`;
  // o crachá pende da fita, por cima; os outros objetos se apoiam embaixo
  const pende = modulo === 'oportunidades';

  const styles = {
    card: {
      '--cor': foraDoPlano ? palette.text.secondary : cores.secundaria,
      '--forte': cores.primaria,
      '--viva': cores.terciaria,
      '--fundo': mistura(escuro ? 13 : 10, palette.background.default),
      '--folha': escuro ? mistura(14, '#322B44') : '#FFFFFF',
      '--linha': escuro ? mistura(34, '#5A5170') : mistura(26, '#E6E0DC'),
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
      minHeight: { xs: 168, sm: 148 },
      p: { xs: 1.5, sm: 2 },
      borderRadius: '14px',
      textAlign: 'left',
      containerType: 'inline-size',
      transition: 'background-color .25s, border-color .25s',
      ...(foraDoPlano
        ? {
            border: `1px dashed ${palette.border}`,
            backgroundImage: `repeating-linear-gradient(135deg, color-mix(in srgb, ${palette.text.primary} 5%, transparent) 0 6px, transparent 6px 14px)`,
            '&:hover .planos': { textDecoration: 'underline' },
          }
        : {
            border: `1px solid ${mistura(26, 'transparent')}`,
            backgroundColor: 'var(--fundo)',
            '&:hover': {
              backgroundColor: mistura(17, palette.background.default),
              borderColor: mistura(48, 'transparent'),
            },
          }),
      '&.Mui-focusVisible': {
        outline: `2px solid ${palette.primary.main}`,
        outlineOffset: 2,
      },
      '&:hover .objeto, &.Mui-focusVisible .objeto': {
        transform: {
          xs: 'translateY(-4px)',
          sm: pende ? 'rotate(-4deg) translateY(3px)' : 'translateY(-5px)',
        },
      },
      '&:hover .abrir': { transform: 'translate(3px, -3px)', opacity: 1 },
      '@media (prefers-reduced-motion: reduce)': {
        '& .objeto, & .abrir': { transition: 'none' },
      },
    },
    icone: {
      display: 'grid',
      placeItems: 'center',
      width: 36,
      height: 36,
      borderRadius: '10px',
      color: 'var(--cor)',
      backgroundColor: mistura(18, 'transparent'),
      '& svg': { fontSize: 26 },
    },
    objeto: {
      position: 'absolute',
      zIndex: -1,
      top: { xs: pende ? 0 : 10, sm: pende ? 0 : 9 },
      right: { xs: 4, sm: pende ? -10 : -5 },
      width: { xs: 96, sm: pende ? 158 : 172 },
      transform: pende ? 'rotate(4deg)' : 'rotate(-4deg)',
      transformOrigin: pende ? '50% 0' : '60% 100%',
      filter: 'drop-shadow(0 6px 12px rgba(40, 24, 50, .2))',
      transition: 'transform .45s cubic-bezier(.34, 1.4, .64, 1)',
      '& svg': {
        display: 'block',
        width: '100%',
        overflow: 'visible',
        // no celular o objeto termina antes do nome do módulo
        clipPath: { xs: 'inset(-30px -20px 30%)', sm: 'none' },
      },
      // em card estreito a miniatura encolhe para o texto caber ao lado
      '@container (min-width: 200px) and (max-width: 290px)': {
        width: pende ? 132 : 142,
      },
    },
    marcaDagua: {
      position: 'absolute',
      zIndex: -1,
      right: { xs: -20, sm: -4 },
      top: { xs: -14, sm: '50%' },
      transform: { sm: 'translateY(-50%)' },
      display: 'flex',
      color: 'text.secondary',
      opacity: 0.13,
      '& svg': { fontSize: { xs: 112, sm: 158 } },
    },
    nome: {
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
      fontSize: { xs: 16, sm: 20 },
      lineHeight: 1.2,
      fontWeight: 700,
      letterSpacing: '-.01em',
      color: foraDoPlano ? 'text.secondary' : 'text.primary',
      '& svg': {
        fontSize: 18,
        color: 'var(--cor)',
        opacity: 0.75,
        transition: 'transform .25s, opacity .25s',
      },
    },
    descricao: {
      display: 'block',
      mt: 0.5,
      fontSize: { xs: 13, sm: 14 },
      lineHeight: 1.35,
      color: 'text.secondary',
    },
  };

  return (
    <ButtonBase
      component={Link}
      to={foraDoPlano?.link ?? link}
      onMouseEnter={onApontar}
      onFocus={onApontar}
      aria-label={
        foraDoPlano
          ? `Módulo ${nome}: ${foraDoPlano.fora.toLowerCase()}. ${foraDoPlano.texto}`
          : `Abrir o módulo ${nome}. ${descricao}`
      }
      sx={styles.card}
    >
      <Box aria-hidden sx={styles.icone}>
        <Icone umaCor={!!foraDoPlano} />
      </Box>
      {foraDoPlano ? (
        <Box aria-hidden sx={styles.marcaDagua}>
          <Icone umaCor />
        </Box>
      ) : (
        <Box className="objeto" sx={styles.objeto}>
          <MiniaturaDoModulo modulo={modulo} />
        </Box>
      )}

      <Box sx={{ pt: { xs: 6.5, sm: 2.5 }, maxWidth: { sm: '54%' } }}>
        <Typography component="span" sx={styles.nome}>
          {nome}
          {foraDoPlano ? <LockOutlined /> : <ArrowOutward className="abrir" />}
        </Typography>
        <Typography component="span" sx={styles.descricao}>
          {foraDoPlano ? foraDoPlano.fora : descricao}
        </Typography>
        {foraDoPlano && (
          <Typography
            component="span"
            className="planos"
            sx={{ fontSize: 14, fontWeight: 600, color: 'primary.main' }}
          >
            {foraDoPlano.texto}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  );
}
