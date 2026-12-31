import { forwardRef, ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { CARVAO } from '../../../../themes/cores';
import { EventDetails } from '../../../admin/events/types';
import { coresNaCapa } from '../../coresDaPagina';
import { CapaDoEvento } from '../capaDoEvento';
import { comARolagem, naRegua, rasgado, tituloDaParte } from './estilos';

interface ChamadaFinalProps {
  event: EventDetails;
  titulo: string;
  texto: string;
  /** O botão, ou o aviso de que não dá para se inscrever */
  children: ReactNode;
}

/** O fim da página: a capa de novo e o último convite */
const ChamadaFinal = forwardRef<HTMLElement, ChamadaFinalProps>(
  function ChamadaFinal({ event, titulo, texto, children }, ref) {
    const { data } = event;
    const styles = {
      chamada: {
        ...coresNaCapa(data?.colors),
        ...naRegua,
        position: 'relative',
        py: { xs: 9, md: 12 },
        color: '#fff',
        textAlign: 'center',
        '& > .fundo': {
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          overflow: 'hidden',
          backgroundColor: CARVAO,
        },
        isolation: 'isolate',
        // o rasgo do papel, na cor do escuro, por cima da página
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: '100%',
          height: 18,
          mb: '-1px',
          backgroundColor: CARVAO,
          transform: 'scaleY(-1)',
          ...rasgado(720, 26, -4),
        },
      },
      foto: {
        objectPosition: '50% 70%',
        ...comARolagem('assentar', 'cover 0% cover 60%'),
      },
      veu: {
        position: 'absolute',
        inset: 0,
        backgroundImage: `linear-gradient(${CARVAO}, color-mix(in srgb, ${CARVAO} 72%, transparent) 50%, color-mix(in srgb, ${CARVAO} 62%, transparent))`,
      },
    };

    return (
      <Box component="section" ref={ref} sx={styles.chamada}>
        <Box aria-hidden className="fundo">
          {data?.coverUrl && (
            <CapaDoEvento
              url={data.coverUrl}
              cor="var(--fundo)"
              sx={styles.foto}
            />
          )}
          <Box sx={styles.veu} />
        </Box>
        <Typography
          component="h2"
          sx={{
            ...tituloDaParte,
            fontSize: { xs: 39, md: 62 },
            lineHeight: 0.92,
          }}
        >
          {titulo}
        </Typography>
        <Typography
          sx={{
            mt: 2,
            mb: 3,
            fontSize: { xs: 16, md: 18 },
            textWrap: 'balance',
            color: 'inherit',
          }}
        >
          {texto}
        </Typography>
        {children}
      </Box>
    );
  }
);

export { ChamadaFinal };
