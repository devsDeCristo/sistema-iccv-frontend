import { Box } from '@mui/material';
import { ReactNode, useEffect, useState } from 'react';
import {
  casarPontos,
  COR_DAS_PECAS,
  CRUZAMENTOS,
  Figura,
  FIGURAS,
  Ponto,
} from '../../components/coroa/figuras';
import { COR_DA_MARCA, PAPEL } from '../../themes/cores';
import { APARELHO_FRACO } from '../../utils/movimento';

const PARADO =
  APARELHO_FRACO || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Os contornos da figura, girados para sair de `de` sem torcer */
const casar = (de: Ponto[][], figura: Figura) =>
  FIGURAS[figura].map(({ pontos }, i) => casarPontos(de[i], pontos));

const coroa = FIGURAS.purim.map(({ pontos }) => pontos);
const celular = casar(coroa, 'celular');
const ingresso = casar(celular, 'ingresso');

/** O desenho cabe numa caixa de 360 × 310; em %, acompanha o tamanho dela */
const recorte = (pontos: Ponto[]) =>
  `polygon(${pontos
    .map(
      ([x, y]) =>
        `${((x + 180) / 3.6).toFixed(1)}% ${((y + 165) / 3.1).toFixed(1)}%`
    )
    .join(',')})`;

const INICIO = casar(coroa, 'giro').map(recorte);
/** Uma por etapa, com a força de cada facho de luz */
const CENAS = [
  { pecas: coroa.map(recorte), detalhes: 0, luz: [0.14, 0.14, 0.2] },
  { pecas: celular.map(recorte), detalhes: 1, luz: [0.3, 0.1, 0.08] },
  { pecas: ingresso.map(recorte), detalhes: 1, luz: [0.1, 0.28, 0.1] },
];

const FACHOS = ['M0 110V540H430Z', 'M440 110V540H10Z', 'M220-130 440 540H0Z'];
const TRIANGULO = 'polygon(50% 0%, 100% 100%, 0% 100%)';
const LOSANGO = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
/** Os confetes: posição em % do palco e tamanho em px */
const CONFETES = [
  [8, 12, 12],
  [24, 7, 8],
  [78, 9, 14],
  [90, 24, 9],
  [6, 38, 9],
  [14, 62, 15],
  [88, 48, 12],
  [93, 70, 8],
  [9, 84, 10],
  [30, 90, 13],
  [62, 86, 8],
  [80, 88, 15],
  [50, 6, 9],
  [68, 18, 7],
];
const CORES_DOS_CONFETES = [
  COR_DA_MARCA.lilas,
  COR_DA_MARCA.dourado,
  COR_DA_MARCA.laranja,
  PAPEL,
];

const styles = {
  palco: {
    position: 'relative',
    flexShrink: 0,
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    height: { xs: 264, md: 'auto' },
    // o painel sobe por cima do pé do palco no celular
    pb: { xs: 3, md: 0 },
    borderBottom: { md: `6px solid ${COR_DA_MARCA.dourado}` },
    backgroundColor: '#20152E',
    '@media (max-width: 899.95px) and (max-height: 740px)': { height: 204 },
    '& path': { transition: PARADO ? 'none' : 'fill-opacity .9s' },
  },
  fundo: { position: 'absolute', inset: 0, width: '100%', height: '100%' },
  confete: {
    position: 'absolute',
    '@keyframes vagar': {
      from: { transform: 'translate(0, 14px)' },
      to: { transform: 'translate(12px, -22px) rotate(70deg)' },
    },
    animation: PARADO ? 'none' : 'vagar 7s ease-in-out infinite alternate',
  },
  figura: {
    position: 'relative',
    width: { xs: 216, md: 300 },
    aspectRatio: '360 / 310',
    '@media (max-width: 899.95px) and (max-height: 740px)': { width: 176 },
    '@keyframes flutuar': {
      from: { transform: 'translateY(5px)' },
      to: { transform: 'translateY(-7px)' },
    },
    animation: PARADO ? 'none' : 'flutuar 4s ease-in-out infinite alternate',
    '& div': {
      position: 'absolute',
      inset: 0,
      transition: PARADO
        ? 'none'
        : 'clip-path .9s cubic-bezier(.65, 0, .2, 1), opacity .5s',
    },
  },
};

/**
 * O palco do aviso: a coroa da marca vira a figura de cada etapa, com as
 * mesmas peças das telas de entrada (`components/coroa/figuras`).
 */
function PalcoDaCoroa({ etapa }: { etapa: number }) {
  const [montada, setMontada] = useState(PARADO);
  useEffect(() => {
    const espera = setTimeout(() => setMontada(true), 350);
    return () => clearTimeout(espera);
  }, []);

  const cena = CENAS[etapa];
  const pecas = montada ? cena.pecas : INICIO;

  return (
    <Box aria-hidden sx={styles.palco}>
      <Box
        component="svg"
        viewBox="0 0 440 540"
        preserveAspectRatio="xMidYMid slice"
        sx={styles.fundo}
      >
        {FACHOS.map((d, i) => (
          <path
            key={d}
            d={d}
            fill={COR_DAS_PECAS[i]}
            fillOpacity={cena.luz[i]}
          />
        ))}
      </Box>
      {CONFETES.map(([x, y, lado], i) => (
        <Box
          key={i}
          sx={styles.confete}
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: lado,
            height: lado,
            opacity: i % 2 ? 0.55 : 0.9,
            background: CORES_DOS_CONFETES[i % 4],
            clipPath: i % 3 ? TRIANGULO : LOSANGO,
            animationDelay: `${-i * 1.3}s`,
          }}
        />
      ))}
      <Box sx={styles.figura}>
        {COR_DAS_PECAS.map((background, i) => (
          <div key={i} style={{ background, clipPath: pecas[i] }} />
        ))}
        {/* onde as peças se cruzam: uma recorta a outra, de fora para dentro */}
        {CRUZAMENTOS.map(([peca, cor, recortes]) => (
          <div key={cor} style={{ clipPath: pecas[peca] }}>
            {recortes.reduceRight<ReactNode>(
              (dentro, i) => (
                <div
                  style={{
                    clipPath: pecas[i],
                    background: dentro ? undefined : cor,
                  }}
                >
                  {dentro}
                </div>
              ),
              null
            )}
          </div>
        ))}
        {[3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              background: PAPEL,
              clipPath: pecas[i],
              opacity: montada ? cena.detalhes : 0,
            }}
          />
        ))}
      </Box>
    </Box>
  );
}

export { PalcoDaCoroa };
