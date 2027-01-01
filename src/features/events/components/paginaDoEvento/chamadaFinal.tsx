import { forwardRef, ReactNode, useState } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { CARVAO } from '../../../../themes/cores';
import { EventDetails } from '../../../admin/events/types';
import { coresNaCapa } from '../../coresDaPagina';
import { CapaDoEvento, FILTRO_DA_CAPA_COM_TEXTO } from '../capaDoEvento';
import {
  ALTURA_DO_RASGO,
  anima,
  comARolagem,
  naRegua,
  RASGO_DE_PAPEL,
  semParar,
  tituloDaParte,
} from './estilos';
import { LetreiroGigante } from './fundoVivo';

/** A foto com o rasgo em cima e inteira dali para baixo */
const FOTO_RASGADA = `${RASGO_DE_PAPEL.foto}, linear-gradient(#000 0 0) 0 ${ALTURA_DO_RASGO - 0.5}px no-repeat`;

interface ChamadaFinalProps {
  event: EventDetails;
  /** Com mais de um, eles se revezam */
  titulos: string[];
  texto: string;
  /** O botão, ou o aviso de que não dá para se inscrever */
  children: ReactNode;
}

/**
 * As frases se revezando: as letras sobem de trás da linha, uma a uma, esperam
 * e saem por cima. Quem puxa a próxima é o fim da animação da última letra, e
 * não um relógio: sem animação (`anima`), fica a primeira frase.
 */
function FrasesQueTrocam({ frases }: { frases: string[] }) {
  const [vez, setVez] = useState(0);
  const atual = vez % frases.length;
  const total = frases[atual].length;
  let letra = 0;

  return (
    <Box
      key={vez}
      component="span"
      aria-hidden
      sx={{
        color: atual % 2 ? '#fff' : 'inherit',
        // cada palavra é uma janela: a letra só aparece dentro dela
        '& > span': {
          display: 'inline-block',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          verticalAlign: 'top',
          // a letra passa da linha em cima (acentos) e embaixo (cedilha)
          py: '.2em',
          my: '-.2em',
        },
        '& b': {
          display: 'inline-block',
          fontWeight: 'inherit',
          ...anima('trocarALetra 3.8s both'),
        },
        '@keyframes trocarALetra': {
          '0%': {
            translate: '0 130%',
            rotate: '12deg',
            animationTimingFunction: 'cubic-bezier(.2, .8, .2, 1)',
          },
          '16%, 86%': { translate: '0 0', rotate: '0deg' },
          '86%': { animationTimingFunction: 'cubic-bezier(.6, 0, .8, .3)' },
          '100%': { translate: '0 -130%' },
        },
      }}
    >
      {frases[atual].split(' ').map((palavra, p) => {
        if (p) letra += 1;
        return [
          p > 0 && ' ',
          <span key={p}>
            {[...palavra].map((caractere) => {
              const ordem = letra++;
              return (
                <b
                  key={ordem}
                  style={{ animationDelay: `${ordem * 0.03}s` }}
                  onAnimationEnd={
                    ordem === total - 1 ? () => setVez(vez + 1) : undefined
                  }
                >
                  {caractere}
                </b>
              );
            })}
          </span>,
        ];
      })}
    </Box>
  );
}

/** O fim da página: a capa de novo e o último convite */
const ChamadaFinal = forwardRef<HTMLElement, ChamadaFinalProps>(
  function ChamadaFinal({ event, titulos, texto, children }, ref) {
    const { data } = event;
    const escuro = useTheme().palette.mode === 'dark';
    const styles = {
      chamada: {
        ...coresNaCapa(data?.colors),
        ...naRegua,
        position: 'relative',
        // o conteúdo fica no meio das duas linhas do letreiro, sem encostar
        py: { xs: '112px', md: '156px' },
        color: '#fff',
        textAlign: 'center',
        '& > .fundo': {
          position: 'absolute',
          zIndex: -1,
          inset: `-${ALTURA_DO_RASGO}px 0 0`,
          overflow: 'hidden',
          backgroundColor: CARVAO,
          WebkitMask: FOTO_RASGADA,
          mask: FOTO_RASGADA,
        },
        isolation: 'isolate',
      },
      // a sombra é de fora: na própria fibra, a máscara a cortaria
      fibra: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: '100%',
        height: ALTURA_DO_RASGO,
        filter: 'drop-shadow(0 -1px 2px rgba(0, 0, 0, .28))',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          backgroundColor: escuro ? '#CFC8BE' : '#fff',
          WebkitMask: RASGO_DE_PAPEL.fibra,
          mask: RASGO_DE_PAPEL.fibra,
        },
      },
      // a foto passeia devagar; sobra dos lados para a borda não aparecer
      passeio: {
        position: 'absolute',
        inset: '-7%',
        ...semParar('passear 26s ease-in-out infinite alternate'),
        '@keyframes passear': {
          from: { transform: 'translate(-2.5%, 2%) scale(1)' },
          to: { transform: 'translate(2.5%, -2%) scale(1.12)' },
        },
      },
      // um anel que se solta do botão, chamando o clique
      chama: {
        position: 'relative',
        isolation: 'isolate',
        display: { xs: 'block', md: 'inline-block' },
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          borderRadius: 99,
          border: '2px solid var(--primaria)',
          opacity: 0,
          ...semParar('soltarOAnel 2.4s ease-out infinite'),
        },
        '@keyframes soltarOAnel': {
          from: { transform: 'none', opacity: 0.9 },
          '75%, to': { transform: 'scale(1.14, 1.7)', opacity: 0 },
        },
      },
      foto: {
        objectPosition: '50% 70%',
        filter: FILTRO_DA_CAPA_COM_TEXTO,
        ...comARolagem('assentar', 'cover 0% cover 60%'),
      },
      veu: {
        position: 'absolute',
        inset: 0,
        // deixa o texto claro legível em cima da foto, nos dois temas
        backgroundColor: `color-mix(in srgb, ${CARVAO} 50%, transparent)`,
      },
    };

    return (
      <Box component="section" ref={ref} sx={styles.chamada}>
        <Box aria-hidden sx={styles.fibra} />
        <Box aria-hidden className="fundo">
          {data?.coverUrl && (
            <Box sx={styles.passeio}>
              <CapaDoEvento
                url={data.coverUrl}
                cor="var(--fundo)"
                sx={styles.foto}
              />
            </Box>
          )}
          <Box sx={styles.veu} />
          <LetreiroGigante nome={event.name} />
          <LetreiroGigante nome={event.name} volta />
        </Box>
        <Typography
          component="h2"
          aria-label={titulos[0]}
          sx={{
            ...tituloDaParte,
            fontSize: { xs: 39, md: 62 },
            lineHeight: 0.92,
          }}
        >
          {titulos.length > 1 ? (
            <FrasesQueTrocam frases={titulos} />
          ) : (
            titulos[0]
          )}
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
        {titulos.length > 1 ? (
          <Box sx={styles.chama}>{children}</Box>
        ) : (
          children
        )}
      </Box>
    );
  }
);

export { ChamadaFinal };
