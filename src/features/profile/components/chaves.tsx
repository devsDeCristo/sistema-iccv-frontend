import { useId } from 'react';
import { Box, keyframes, SxProps, Theme } from '@mui/material';
import Coroa from '../../../assets/purim-coroa.svg?react';
import { LogoDoGoogle } from '../../../components/botaoDoGoogle';

/** A do Purim é de latão; a do Google, de aço */
const METAL = {
  purim: ['#FBE3A4', '#D9A43A', '#93650F'],
  google: ['#F7F8FC', '#B9BFCD', '#737A8D'],
};

type DeQuem = keyof typeof METAL;

function Metal({ de, id }: { de: DeQuem; id: string }) {
  const [claro, meio, escuro] = METAL[de];

  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={claro} />
      <stop offset=".45" stopColor={meio} />
      <stop offset="1" stopColor={escuro} />
    </linearGradient>
  );
}

/** A lâmina com os oito cortes, da ponta para a cabeça; 0 é ainda lisa */
const lamina = (cortes: number[]) => {
  let caminho = 'M80 34H300L313 47L303 60L300 64';
  for (let i = 7; i >= 0; i--) {
    const x = 118 + i * 22;
    const y = 64 - (cortes[i] ?? 0);
    caminho += `L${x + 22} 64L${x + 16} ${y}L${x + 6} ${y}L${x} 64`;
  }
  return `${caminho}H80z`;
};

const brilha = keyframes({
  '0%': { opacity: 0, transform: 'translateX(-60px)' },
  '25%': { opacity: 0.7 },
  '80%': { opacity: 0.5 },
  '100%': { opacity: 0, transform: 'translateX(210px)' },
});

interface ChaveDeitadaProps {
  de: DeQuem;
  /** A fundura de cada dente já cortado, em até 8 posições */
  cortes: number[];
  /** Ficou pronta: um brilho passa por ela */
  pronta: boolean;
  sx?: SxProps<Theme>;
}

/** A chave na bancada: cada caractere ou dígito corta um dente */
function ChaveDeitada({ de, cortes, pronta, sx }: ChaveDeitadaProps) {
  const metal = useId();

  return (
    <Box
      component="svg"
      viewBox="0 0 320 92"
      aria-hidden
      sx={[
        {
          position: 'relative',
          display: 'block',
          width: '100%',
          filter: 'drop-shadow(0 6px 8px rgba(0, 0, 0, .4))',
          '& .lamina': { transition: 'd .35s cubic-bezier(.3,1.3,.5,1)' },
          '& .brilho': {
            opacity: 0,
            ...(pronta && { animation: `${brilha} 1s .1s ease-in-out` }),
          },
          '@media (prefers-reduced-motion: reduce)': {
            '& .lamina': { transition: 'none' },
            '& .brilho': { animation: 'none' },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <defs>
        <Metal de={de} id={metal} />
      </defs>
      <g fill={`url(#${metal})`} stroke="rgb(20 10 20 / .34)">
        <path className="lamina" d={lamina(cortes)} />
        {de === 'google' ? (
          <circle cx="46" cy="46" r="40" />
        ) : (
          <path d="M46 6c14 0 24 6 31 15 5 7 9 16 9 25s-4 18-9 25c-7 9-17 15-31 15C22 86 6 69 6 46S22 6 46 6z" />
        )}
      </g>
      <g strokeLinecap="round">
        <path d="M96 45H292" stroke="rgb(20 10 20 / .26)" strokeWidth="4" />
        <path
          d="M96 41.5H292"
          stroke="rgb(255 255 255 / .5)"
          strokeWidth="1.5"
        />
      </g>
      <circle
        cx="46"
        cy="46"
        r="33"
        fill="none"
        stroke="rgb(255 255 255 / .45)"
        strokeWidth="1.5"
      />
      <circle cx="46" cy="46" r="27" fill="#fff" />
      {de === 'google' ? (
        <LogoDoGoogle x={30} y={30} width={32} height={32} />
      ) : (
        <Coroa x={28} y={29.5} width={36} height={30} />
      )}
      <path className="brilho" d="M100 20L116 20L92 92L76 92z" fill="#fff" />
    </Box>
  );
}

interface ChavePenduradaProps {
  de: DeQuem;
  /** Só o contorno: o lugar da chave que ainda não existe */
  vaga?: boolean;
  sx?: SxProps<Theme>;
}

/** A chave em pé, pendurada na argola */
function ChavePendurada({ de, vaga = false, sx }: ChavePenduradaProps) {
  const metal = useId();
  const contorno = (
    <>
      <path d="M17 40H27V96L22 102L17 96V90L20 87L17 84V80L21 76L17 72V68L19.5 65L17 62z" />
      <circle cx="22" cy="22" r="19" />
    </>
  );

  return (
    <Box
      component="svg"
      viewBox="0 0 44 104"
      aria-hidden
      sx={[
        {
          display: 'block',
          transformOrigin: '50% 8px',
          ...(vaga
            ? { opacity: 0.6 }
            : { filter: 'drop-shadow(0 4px 5px rgba(0, 0, 0, .35))' }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {vaga ? (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        >
          {contorno}
        </g>
      ) : (
        <>
          <defs>
            <Metal de={de} id={metal} />
          </defs>
          <g
            fill={`url(#${metal})`}
            stroke="rgb(20 10 20 / .4)"
            strokeWidth=".8"
          >
            {contorno}
          </g>
          <path
            d="M24.5 44V92"
            stroke="rgb(20 10 20 / .3)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="22" cy="7.5" r="3" fill="#2a0f18" />
          <circle cx="22" cy="25" r="11" fill="#fff" />
          {de === 'google' ? (
            <LogoDoGoogle x={15} y={18} width={14} height={14} />
          ) : (
            <Coroa x={14.5} y={18.5} width={15} height={12.5} />
          )}
        </>
      )}
    </Box>
  );
}

export { ChaveDeitada, ChavePendurada };
