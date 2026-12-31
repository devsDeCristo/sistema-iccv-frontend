import { Box, keyframes } from '@mui/material';
import { Marca } from '../../components/marca';

const CANETA =
  'M6 78c8-16 16-20 15-6s6 8 12-2 9-8 9 1 6 6 12 0 10-10 14-2 8 6 26 0';

const escreve = keyframes`
  from { stroke-dashoffset: 1 }
`;
const QUIETO = '@media (prefers-reduced-motion: reduce)';

interface ArteDoAceiteProps {
  nome: string;
  /** Assina a folha */
  aceitou: boolean;
  /** A ficha dos dados de saúde e religião; sem ela, só a folha */
  dados?: 'autorizo' | 'apagar' | '';
}

/** A folha que a pessoa assina ao aceitar, e a ficha dos dados ao lado */
function ArteDoAceite({ nome, aceitou, dados }: ArteDoAceiteProps) {
  // o tracejado de quem apagou, a tarja de quem deixou guardado
  const guardado = dados !== 'apagar';

  return (
    <Box
      aria-hidden
      sx={{
        flexShrink: 0,
        display: 'flex',
        justifyContent: 'center',
        gap: 3,
        height: 152,
        pt: 0.75,
        overflow: 'hidden',
        fontSize: 12,
        color: '#2b2630',
        background:
          'radial-gradient(90% 120% at 50% 100%, #7a52a8, #4a2d6b 56%, #2c1a42)',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: 152,
          height: 160,
          pt: 1,
          textAlign: 'center',
          backgroundColor: '#fffaf0',
          boxShadow: '4px 3px 0 -1px #e6d6bd, 0 10px 20px rgb(0 0 0 / .35)',
        }}
      >
        <Marca soCoroa altura={20} sx={{ mx: 'auto' }} />
        <Box
          component="svg"
          viewBox="0 0 124 100"
          sx={{
            display: 'block',
            width: 124,
            height: 100,
            mx: 'auto',
            fill: 'none',
            strokeLinecap: 'round',
            overflow: 'visible',
            '& .assinatura': {
              animation: `${escreve} 1s ease-out`,
              [QUIETO]: { animation: 'none' },
            },
          }}
        >
          <path d="M34 8h56" stroke="#7a4a35" strokeWidth="4" />
          <path
            d="M4 22h116M4 32h110M4 42h84"
            stroke="#cdb9a2"
            strokeWidth="3"
          />
          <path d="M2 84h120" stroke="#8a6a4c" strokeDasharray="3 3" />
          {aceitou && (
            <path
              className="assinatura"
              d={CANETA}
              pathLength="1"
              strokeDasharray="1"
              stroke="#2f4a86"
              strokeWidth="2.4"
            />
          )}
          {/* a caneta */}
          <path
            d={aceitou ? 'M98 74l20-24' : 'M112 50l18-24'}
            stroke="#6b3a8c"
            strokeWidth="6"
          />
        </Box>
        <Box
          sx={{
            position: 'absolute',
            inset: 'auto 8px 10px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {nome}
        </Box>
      </Box>

      {dados !== undefined && (
        <Box
          component="svg"
          viewBox="0 0 140 120"
          sx={{ width: 140, height: 120, mt: 1.5, fontSize: 12 }}
        >
          <rect width="140" height="118" rx="6" fill="#fffaf0" />
          <path d="M0 18V6a6 6 0 016-6h128a6 6 0 016 6v12z" fill="#17766d" />
          <path
            d="M18 13l-5-5a3 3 0 014.300-4l.7.700.7-.7a3 3 0 014.300 4z"
            fill="#fff"
          />
          <g fill="#2b2630">
            <text x="14" y="40">
              Saúde
            </text>
            <text x="14" y="84">
              Religião
            </text>
          </g>
          <path
            d="M15 51h84M15 61h58M15 96h70"
            stroke={guardado ? '#7a4a35' : '#cdb9a2'}
            strokeWidth={guardado ? 4 : 2}
            strokeDasharray={guardado ? undefined : '3 4'}
          />
          {dados === 'autorizo' && (
            <g>
              <path
                d="M106 82v-7a9 9 0 0118 0v7"
                fill="none"
                stroke="#17766d"
                strokeWidth="5"
              />
              <rect
                x="98"
                y="80"
                width="34"
                height="28"
                rx="5"
                fill="#17766d"
              />
              <circle cx="115" cy="93" r="4" fill="#fffaf0" />
            </g>
          )}
        </Box>
      )}
    </Box>
  );
}

export { ArteDoAceite };
