import { alpha, Box, keyframes, useTheme } from '@mui/material';
import { APARELHO_FRACO } from '../../../../utils/movimento';

/** Onde fica cada grupo e o caminho do celular até ele */
const GRUPOS = [
  { x: 236, y: 42, caminho: 'M6 112C96 112 126 42 212 42' },
  { x: 346, y: 54, caminho: 'M6 112C96 112 236 54 322 54' },
  { x: 418, y: 112, caminho: 'M6 112C96 112 308 112 394 112' },
  { x: 338, y: 174, caminho: 'M6 112C96 112 228 174 314 174' },
  { x: 228, y: 182, caminho: 'M6 112C96 112 118 182 204 182' },
];

const espera = keyframes`
  to { stroke-dashoffset: -18 }
`;
const viagem = keyframes`
  0% { offset-distance: 0%; opacity: 0 }
  1.5%, 11% { opacity: 1 }
  13%, 100% { offset-distance: 100%; opacity: 0 }
`;
const entregue = keyframes`
  0%, 12% { opacity: 0 }
  14%, 84% { opacity: 1 }
  90%, 100% { opacity: 0 }
`;

const Pessoa = () => (
  <>
    <circle cy="-5" r="4.6" />
    <path d="M-8.5 9a8.5 7.5 0 0117 0z" />
  </>
);

/** A notícia sai do número e chega a um grupo de cada vez */
function RedeDeGrupos({
  situacao,
}: {
  situacao: 'parada' | 'esperando' | 'ligada';
}) {
  const { palette } = useTheme();
  const ligada = situacao === 'ligada';
  const cor = ligada ? palette.secondary.main : palette.text.secondary;
  const verde = palette.success.main;
  const ciclo = (i: number) => `12.5s ${i * 2.5}s infinite`;

  return (
    <Box
      component="svg"
      viewBox="0 0 450 224"
      aria-hidden
      sx={{
        width: '100%',
        height: { xs: 140, sm: '100%' },
        overflow: 'visible',
        '& .fio': {
          fill: 'none',
          stroke: alpha(ligada ? verde : cor, ligada ? 0.6 : 0.34),
          strokeWidth: 1.6,
          strokeDasharray: '2 7',
          strokeLinecap: 'round',
          animation:
            situacao === 'esperando' && !APARELHO_FRACO
              ? `${espera} 1.2s linear infinite`
              : undefined,
        },
        '& .roda': {
          fill: alpha(cor, ligada ? 0.16 : 0.12),
          stroke: alpha(cor, ligada ? 0.42 : 0.26),
          strokeWidth: 1.5,
        },
        '& .pessoas': { fill: alpha(cor, ligada ? 0.72 : 0.5) },
        '& .certo circle': { fill: verde },
        '& .certo path': {
          fill: 'none',
          stroke: palette.background.paper,
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        '& .aviso': {
          offsetRotate: '0deg',
          fill: '#d9f5cb',
          stroke: '#1f8a63',
          strokeWidth: 1.4,
          strokeLinejoin: 'round',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '& .fio, & .certo': { animation: 'none !important' },
          '& .aviso': { display: 'none' },
        },
      }}
    >
      {GRUPOS.map(({ caminho }) => (
        <path key={caminho} className="fio" d={caminho} />
      ))}
      {GRUPOS.map(({ x, y }, i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle className="roda" r="24" />
          <g className="pessoas" transform="translate(0 2)">
            <g transform="translate(-10 1) scale(.72)">
              <Pessoa />
            </g>
            <g transform="translate(10 1) scale(.72)">
              <Pessoa />
            </g>
            <Pessoa />
          </g>
          {ligada && (
            <Box
              component="g"
              className="certo"
              transform="translate(17 -17)"
              sx={{ animation: `${entregue} ${ciclo(i)}` }}
            >
              <circle r="8.5" />
              <path d="M-3.6 .3l2.5 2.5 4.8-5.2" />
            </Box>
          )}
        </g>
      ))}
      {ligada &&
        GRUPOS.map(({ caminho }, i) => (
          <Box
            key={caminho}
            component="g"
            className="aviso"
            style={{ offsetPath: `path('${caminho}')` }}
            sx={{
              opacity: 0,
              animation: `${viagem} ${ciclo(i)}`,
              animationTimingFunction: 'cubic-bezier(.4,0,.3,1)',
            }}
          >
            <path d="M-13 -10h26a5 5 0 015 5v8a5 5 0 01-5 5h-19l-8 6v-19a5 5 0 011-5z" />
            <path
              d="M-7 -3.5h15M-7 2h9"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Box>
        ))}
    </Box>
  );
}

export { RedeDeGrupos };
