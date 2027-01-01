import { Box, Typography } from '@mui/material';
import { EventoNoTopo, periodoDoEvento } from '../eventoNoTopo';
import { CapaDoEvento, FILTRO_DA_CAPA } from './capaDoEvento';
import { carimbo } from './carimbo';
import { furos, linhaDoPicote, sombraDoIngresso } from './ingresso';

interface IngressoCarimbadoProps {
  event: EventoNoTopo;
  /** "Inscrito!", "Na espera", "Pago!" */
  texto: string;
  /** A cor do carimbo: certo, ainda esperando ou não deu */
  tipo?: 'success' | 'info' | 'warning';
}

/** O ingresso do evento com o resultado carimbado: fim da inscrição e do Pix */
function IngressoCarimbado({
  event,
  texto,
  tipo = 'success',
}: IngressoCarimbadoProps) {
  const { name, data } = event;
  const styles = {
    figura: {
      position: 'relative',
      width: 'min(290px, 100%)',
      mt: 0.5,
      mb: 2,
      textAlign: 'left',
      '@keyframes subir': { from: { opacity: 0, translate: '0 34px' } },
      '@media (prefers-reduced-motion: no-preference)': {
        animation: 'subir .6s cubic-bezier(.2, .9, .3, 1)',
      },
    },
    capa: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      height: 86,
      px: 2.25,
      borderRadius: '12px 12px 0 0',
      backgroundColor: 'var(--fundo)',
    },
    logo: {
      maxWidth: '70%',
      maxHeight: 60,
      objectFit: 'contain',
      filter: 'drop-shadow(0 2px 8px #000)',
    },
    dados: {
      px: 2,
      pt: 1.25,
      pb: 1.5,
      borderTop: linhaDoPicote,
      borderRadius: '0 0 12px 12px',
      backgroundColor: 'background.paper',
      ...furos('cima', 9),
    },
  };

  return (
    <Box sx={styles.figura}>
      <Box sx={{ filter: sombraDoIngresso }}>
        <Box sx={styles.capa}>
          {data?.coverUrl && (
            <CapaDoEvento
              url={data.coverUrl}
              cor="var(--fundo)"
              sx={{
                zIndex: -1,
                objectPosition: '50% 72%',
                opacity: 0.75,
                ...(tipo === 'warning' && {
                  filter: `grayscale(1) ${FILTRO_DA_CAPA}`,
                }),
              }}
            />
          )}
          {data?.logoUrl && (
            <Box component="img" src={data.logoUrl} alt="" sx={styles.logo} />
          )}
        </Box>
        <Box sx={styles.dados}>
          <Typography sx={{ pr: 5, fontWeight: 600, overflowWrap: 'anywhere' }}>
            {name}
          </Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {periodoDoEvento(event)}
          </Typography>
        </Box>
      </Box>
      <Box component="span" sx={carimbo(`${tipo}.main`)}>
        {texto}
      </Box>
    </Box>
  );
}

export { IngressoCarimbado };
