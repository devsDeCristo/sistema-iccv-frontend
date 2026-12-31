import { alpha, Box, keyframes, SxProps, useTheme } from '@mui/material';

/** Três letras diferentes, para as assinaturas não parecerem carimbo */
const RABISCOS = [
  'M0 8c5-9 9-9 8-2s6 5 9-2 6-4 5 1 7 3 11-3 6 0 9 1',
  'M0 6c4 6 7 4 9-3s6-3 5 3 5 4 8-1 5-5 7 0 6 4 14-1',
  'M0 9c7-12 12-9 7-1s8 2 11-4 4 7 9 2 6-2 12 0',
];

/** Onde fica cada assinatura, dos dois lados da folha */
const LUGARES = [
  [14, 22],
  [74, 40],
  [14, 62],
  [74, 82],
  [206, 22],
  [266, 40],
  [206, 62],
  [266, 82],
];

const chega = keyframes`
  from { transform: translateY(-120px) rotate(7deg) }
`;

export const Assinatura = ({ sx }: { sx?: SxProps }) => (
  <Box
    component="svg"
    viewBox="0 0 46 14"
    aria-hidden
    sx={{ display: 'block', overflow: 'visible', ...sx }}
  >
    <path
      d={RABISCOS[1]}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Box>
);

/**
 * A nova versão e as assinaturas de quem já aceitou. Na mudança relevante elas
 * se apagam e sobram as linhas, à espera de todos.
 */
export function FolhaAssinada({
  relevante,
  sobreEscuro = false,
}: {
  relevante: boolean;
  /** Nas janelas, em cima da bancada marrom */
  sobreEscuro?: boolean;
}) {
  const { palette } = useTheme();
  const claro = sobreEscuro || palette.mode === 'light';
  const papel = claro ? '#fffaf0' : '#241f30';
  const traco = claro ? '#8a6a4c' : '#cbb095';
  const tinta = sobreEscuro
    ? '#bcd0ff'
    : palette.mode === 'light'
      ? '#3d5a9c'
      : '#9db4ee';
  const espera = sobreEscuro ? '#ffc56b' : palette.warning.main;

  return (
    <Box
      component="svg"
      viewBox="0 0 326 116"
      aria-hidden
      sx={{
        display: 'block',
        width: '100%',
        height: '100%',
        '& .linha': {
          stroke: relevante
            ? espera
            : sobreEscuro
              ? 'rgb(255 240 220 / .5)'
              : alpha(traco, 0.55),
          strokeWidth: 1.4,
          strokeDasharray: '3 3',
        },
        '& .rabisco': {
          fill: 'none',
          stroke: tinta,
          strokeWidth: 1.7,
          strokeDasharray: '1 1.2',
          strokeDashoffset: relevante ? 1.1 : 0,
          transition: 'stroke-dashoffset .7s cubic-bezier(.4,.1,.3,1)',
        },
        '& .nova': sobreEscuro
          ? {
              animation: `${chega} .7s .35s cubic-bezier(.3,.9,.3,1) backwards`,
            }
          : {},
        '@media (prefers-reduced-motion: reduce)': {
          '& .rabisco': { transition: 'none' },
          '& .nova': { animation: 'none' },
        },
      }}
    >
      {LUGARES.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path className="linha" d="M0 13h46" />
          <path
            className="rabisco"
            pathLength="1"
            d={RABISCOS[i % RABISCOS.length]}
            style={{ transitionDelay: `${i * 60}ms` }}
          />
        </g>
      ))}
      <path
        d="M133 14h56v90h-56z"
        transform="translate(-5 5) rotate(-4 161 60)"
        fill={papel}
        stroke={traco}
        opacity=".7"
      />
      <g className="nova" strokeLinecap="round">
        <path
          d="M133 14h44l12 12v78h-56z"
          fill={papel}
          stroke={traco}
          strokeWidth="1.2"
        />
        <path d="M177 14v12h12z" fill={traco} opacity=".45" />
        <path d="M142 28h26" stroke={traco} strokeWidth="3.6" />
        <path
          d="M142 40h22M142 49h36M142 58h33M142 76h30M142 85h34M142 94h24"
          stroke={traco}
          strokeWidth="2.4"
          opacity=".46"
        />
        {/* o que mudou */}
        <path
          d="M142 67h36"
          stroke={relevante ? '#c07a10' : '#1f8a63'}
          strokeWidth="3.2"
        />
      </g>
    </Box>
  );
}
