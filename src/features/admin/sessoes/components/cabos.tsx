import { SVGProps } from 'react';
import { Box, keyframes, SxProps, Theme, useTheme } from '@mui/material';
import { Sessao } from '../api';
import { APARELHO_FRACO } from '../../../../utils/movimento';

/** Cada aparelho conectado é um cabo ligado; encerrar é desplugar */
export type EstadoDoCabo = 'ligado' | 'meu' | 'falha' | 'solto' | 'mudou';

/** A cor do cabo, a sombra dele, e a tela e a tinta do aparelho na ponta */
const CORES: Record<EstadoDoCabo, [string, string, string, string]> = {
  ligado: ['#1FA07F', '#146d56', '#C9F2E4', '#4DB596'],
  meu: ['#8B5CF6', '#5d3da8', '#E6D8FB', '#9A6FD6'],
  falha: ['#D2453A', '#8f2a22', '#FBD9D3', '#DE6E60'],
  mudou: ['#2F8FE0', '#1d5f99', '#CFE4F8', '#5FA5E3'],
  solto: ['#A6A3B2', '#7d7a8c', '#5E6379', '#8A8FA5'],
};

/** As cores do cabo para tudo que estiver dentro do elemento */
export const doCabo =
  (estado: EstadoDoCabo) =>
  ({ palette }: Theme) => {
    const [cabo, sombra, tela, tinta] =
      estado === 'solto' && palette.mode === 'dark'
        ? ['#6A6480', '#4c4760', '#2A2539', '#575070']
        : CORES[estado];
    return {
      '--cabo': cabo,
      '--sombra': sombra,
      '--tela': tela,
      '--tinta': tinta,
    };
  };

/** Uma cor solta, fora dos estados (o resumo, o pânico) */
export const naCor = (cor: string) => ({
  '--cabo': cor,
  '--sombra': `color-mix(in srgb, ${cor} 68%, #120d1c)`,
});

/** Um cabo de cada cor: as sessões de uma pessoa, as letras do pânico */
export const CORES_DOS_CABOS = [
  '#8B5CF6',
  '#0FA58A',
  '#2F8FE0',
  '#EFA21F',
  '#E0508F',
  '#F26B4A',
  '#5B6BE0',
  '#7CA63A',
];

export const estadoDaSessao = (sessao: Sessao): EstadoDoCabo =>
  sessao.minha ? 'meu' : sessao.online ? 'ligado' : 'solto';

/** O plugue deitado, apontando para a direita: o cabo chega por trás */
export const Plugue = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 52 24" width="35" height="16" aria-hidden {...props}>
    <path d="M0 8.500h9v7H0zM3 7h2v10H3zM7 6h2v12H7z" fill="var(--sombra)" />
    <rect x="9" y="2" width="26" height="20" rx="5" fill="var(--cabo)" />
    <path d="M9 12h26v5a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="var(--sombra)" />
    <path
      d="M15 6h11"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      opacity=".45"
    />
    <path
      d="M35 5.500h12a1.500 1.500 0 0 1 0 3.500H35zM35 15h12a1.500 1.500 0 0 1 0 3.500H35z"
      fill="#B9BECD"
    />
  </svg>
);

export function Tomada(props: SVGProps<SVGSVGElement>) {
  const [espelho, fundo, furo] =
    useTheme().palette.mode === 'dark'
      ? ['#3B3550', '#282238', '#0F0C17']
      : ['#EEF0F6', '#D9DDE8', '#39415A'];

  return (
    <svg viewBox="0 0 30 40" width="30" height="40" aria-hidden {...props}>
      <rect width="30" height="40" rx="8" fill={espelho} />
      <rect x="4" y="6" width="22" height="28" rx="6" fill={fundo} />
      <path
        d="M11 16h8M11 24h8"
        stroke={furo}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** As faíscas de quem não conseguiu ligar */
export const Faisca = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 24" width="20" height="24" aria-hidden {...props}>
    <path
      d="M3 5l7-3M5 12h11M3 19l7 3"
      fill="none"
      stroke="#F0A020"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

interface AparelhoProps extends SVGProps<SVGSVGElement> {
  tipo: Sessao['dispositivo']['tipo'];
}

/** O desenho do aparelho, com a tela na cor do cabo que chega nele */
export function Aparelho({ tipo, width = 40, ...props }: AparelhoProps) {
  const [moldura, base] =
    useTheme().palette.mode === 'dark'
      ? ['#7780A0', '#4B5270']
      : ['#39415A', '#7C86A2'];

  return (
    <svg
      viewBox="0 0 48 36"
      width={width}
      height={Number(width) * 0.75}
      aria-hidden
      {...props}
    >
      {tipo === 'computador' && (
        <>
          <rect x="8" y="2" width="32" height="23" rx="3" fill={moldura} />
          <path d="M10.500 4.500h27v18h-27z" fill="var(--tela)" />
          <path
            d="M10.500 4.500h7v18h-7zM21 9h12v2.200H21zM21 13h7.400v2.200H21z"
            fill="var(--tinta)"
          />
          <path d="M3 26h42v1.800a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill={base} />
          <path d="M19 26h10a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z" fill={moldura} />
        </>
      )}
      {tipo === 'celular' && (
        <>
          <rect x="15" y="1" width="18" height="34" rx="4" fill={moldura} />
          <path d="M17.200 3.600h13.600v28.800H17.200z" fill="var(--tela)" />
          <path
            d="M17.200 3.600h13.600v7H17.200zM20 15h8v2.200h-8zM20 19h5v2.200h-5z"
            fill="var(--tinta)"
          />
        </>
      )}
      {tipo === 'tablet' && (
        <>
          <rect x="6" y="3" width="36" height="30" rx="4" fill={moldura} />
          <path d="M9 6h30v24H9z" fill="var(--tela)" />
          <path
            d="M9 6h30v6H9zM13 17h14v2.200H13zM13 21h8.700v2.200H13zM30 16h6v9h-6z"
            fill="var(--tinta)"
          />
        </>
      )}
      {tipo === 'desconhecido' && (
        <>
          <rect x="7" y="4" width="34" height="28" rx="5" fill={moldura} />
          <rect
            x="10"
            y="7"
            width="28"
            height="22"
            rx="2.5"
            fill="var(--tela)"
          />
          <path
            d="M20.500 15.500c.3-2 1.800-3 3.600-3 2 0 3.500 1.200 3.500 3 0 2.500-3.400 2.500-3.400 5M24.200 24v.1"
            fill="none"
            stroke="var(--tinta)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

const passaLuz = keyframes`
  0% { stroke-dashoffset: 7 }
  70%, 100% { stroke-dashoffset: -107 }
`;

/** O brilho que corre pelo cabo */
export const Luz = ({ d }: { d: string }) => (
  <Box
    component="path"
    d={d}
    pathLength={100}
    sx={{
      fill: 'none',
      stroke: '#fff',
      strokeWidth: 3,
      strokeLinecap: 'round',
      strokeDasharray: '7 193',
      opacity: 0.85,
      display: APARELHO_FRACO ? 'none' : undefined,
      animation: `${passaLuz} 3.6s linear infinite`,
      '@media (prefers-reduced-motion: reduce)': { display: 'none' },
    }}
  />
);

interface CaboProps {
  d: string;
  /** Sem a luz correndo: o cabo solto */
  parado?: boolean;
  grossura?: number;
  sx?: SxProps<Theme>;
}

/** O cabo, esticado no espaço que tiver (`d` numa grade de 100 por 100) */
export const Cabo = ({ d, parado, grossura = 7, sx }: CaboProps) => (
  <Box
    component="svg"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden
    sx={[
      {
        overflow: 'visible',
        '& path': {
          fill: 'none',
          strokeLinecap: 'round',
          vectorEffect: 'non-scaling-stroke',
        },
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    <path d={d} stroke="var(--cabo)" strokeWidth={grossura} />
    {!parado && <Luz d={d} />}
  </Box>
);

/** O cabo que não achou a tomada, ou que achou (`ligado`): listas vazias */
export const CaboSolto = ({ ligado }: { ligado?: boolean }) => (
  <Box
    component="svg"
    viewBox="0 0 160 72"
    aria-hidden
    sx={[
      { width: 160, height: 72, overflow: 'visible' },
      doCabo(ligado ? 'ligado' : 'solto'),
    ]}
  >
    <path
      d="M-20 60C20 60 10 36 44 36"
      fill="none"
      stroke="var(--cabo)"
      strokeWidth="7"
      strokeLinecap="round"
    />
    {ligado && <Luz d="M-20 60C20 60 10 36 44 36" />}
    <Tomada x={ligado ? 86 : 112} y={16} />
    <Plugue x={42} y={24} width={52} height={24} />
  </Box>
);
