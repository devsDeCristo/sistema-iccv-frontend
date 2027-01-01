import { Box } from '@mui/material';
import { anima, comARolagem, LETRA_DE_CARTAZ } from './estilos';

/** Quantos textos cabem na fita com folga em qualquer tela */
const NA_FITA = 14;

/** Os textos se revezando até encher a fita */
const encher = (textos: string[]) =>
  Array.from({ length: NA_FITA }, (_, i) => textos[i % textos.length]);

/** A estrela entre um texto e outro */
const Estrela = () => (
  <svg viewBox="0 0 40 40">
    <path
      fill="currentColor"
      d="M20 0l3.6 11.3L34.1 5.9 28.7 16.4 40 20l-11.3 3.6 5.4 10.5-10.5-5.4L20 40l-3.6-11.3L5.9 34.1l5.4-10.5L0 20l11.3-3.6L5.9 5.9l10.5 5.4z"
    />
  </svg>
);

interface FitasProps {
  /** Os textos da fita da frente e os da de trás, que corre ao contrário */
  frente: string[];
  tras: string[];
  /** Troca as cores das duas */
  trocadas?: boolean;
}

/** Duas fitas nas cores do evento, cruzadas e correndo, entre uma parte e outra */
function Fitas({ frente, tras, trocadas = false }: FitasProps) {
  const cores = [
    { backgroundColor: 'var(--terciaria)', color: 'var(--sobreTerciaria)' },
    { backgroundColor: 'var(--primaria)', color: 'var(--sobrePrimaria)' },
  ];
  if (trocadas) cores.reverse();

  const styles = {
    fitas: {
      position: 'relative',
      // abaixo da barra do topo, que é 2
      zIndex: 1,
      height: { xs: 70, md: 102 },
      overflow: 'clip',
      // inclinadas, elas passam da altura do lugar delas
      overflowClipMargin: '90px',
    },
    fita: {
      position: 'absolute',
      top: { xs: 18, md: 32 },
      left: '-4%',
      width: '108%',
      height: { xs: 33, md: 40 },
      display: 'flex',
      alignItems: 'center',
      overflow: 'hidden',
      boxShadow: '0 10px 22px -10px rgba(0, 0, 0, .6)',
      fontFamily: LETRA_DE_CARTAZ,
      fontSize: { xs: 20, md: 24 },
      fontWeight: 800,
      lineHeight: 1,
      letterSpacing: '.01em',
      textTransform: 'uppercase',
      ...comARolagem('estender', 'entry 0% cover 45%'),
    },
    corre: {
      display: 'flex',
      width: 'max-content',
      '& span': {
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
      },
      '& svg': { width: { xs: 16, md: 20 }, mx: { xs: 1.5, md: 2 } },
      '@keyframes correrAFita': { to: { translate: '-50% 0' } },
    },
  };

  const fita = (textos: string[]) => {
    const cheia = encher(textos);
    // duas vezes: quando a primeira sai, a segunda está no lugar dela
    return [...cheia, ...cheia].map((texto, i) => (
      <span key={i}>
        {texto}
        <Estrela />
      </span>
    ));
  };

  return (
    <Box aria-hidden sx={styles.fitas}>
      <Box
        sx={{
          ...styles.fita,
          ...cores[1],
          rotate: { xs: '4deg', md: '2.9deg' },
          filter: 'brightness(.86)',
        }}
      >
        <Box
          sx={{
            ...styles.corre,
            ...anima('correrAFita 84s linear infinite reverse'),
          }}
        >
          {fita(tras)}
        </Box>
      </Box>
      <Box
        sx={{
          ...styles.fita,
          ...cores[0],
          rotate: { xs: '-2deg', md: '-1.7deg' },
        }}
      >
        <Box
          sx={{ ...styles.corre, ...anima('correrAFita 60s linear infinite') }}
        >
          {fita(frente)}
        </Box>
      </Box>
    </Box>
  );
}

export { Fitas };
