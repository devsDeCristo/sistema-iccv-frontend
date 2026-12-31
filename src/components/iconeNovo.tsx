import { keyframes, SvgIcon, SvgIconProps } from '@mui/material';

// um quarto de volta deixa o "+" igual: o ciclo recomeça sem salto
const gira = keyframes`
  0%, 78% { transform: rotate(0) }
  88% { transform: rotate(108deg) }
  94%, 100% { transform: rotate(90deg) }
`;
const solta = keyframes`
  0%, 80% { opacity: 0; transform: scale(.55) }
  88% { opacity: 1 }
  98%, 100% { opacity: 0; transform: scale(1.1) }
`;
/** As mesmas, sem a espera, para quando o mouse chega */
const giraJa = keyframes`
  0% { transform: rotate(0) }
  60% { transform: rotate(108deg) }
  100% { transform: rotate(90deg) }
`;
const soltaJa = keyframes`
  0% { opacity: 0; transform: scale(.55) }
  50% { opacity: 1 }
  100% { opacity: 0; transform: scale(1.1) }
`;

/**
 * O "+" dos botões de criar ("Novo evento"): a cada 5 s, e na hora com o mouse
 * em cima, dá um quarto de volta e solta faíscas.
 */
export function IconeNovo(props: SvgIconProps) {
  return (
    <SvgIcon
      {...props}
      sx={{
        overflow: 'visible',
        '& path': {
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.25,
          strokeLinecap: 'round',
          transformOrigin: '12px 12px',
        },
        '& .mais': { animation: `${gira} 5s ease-in-out infinite` },
        '& .faiscas': {
          opacity: 0,
          animation: `${solta} 5s ease-out infinite`,
        },
        '.MuiButton-root:hover & .mais, .Mui-focusVisible & .mais': {
          animation: `${giraJa} .5s ease-out`,
        },
        '.MuiButton-root:hover & .faiscas, .Mui-focusVisible & .faiscas': {
          animation: `${soltaJa} .6s ease-out`,
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&& path': { animation: 'none !important' },
        },
      }}
    >
      <path className="mais" d="M12 5.5v13M5.5 12h13" />
      <path
        className="faiscas"
        d="M5.2 5.2 3.4 3.4M18.8 5.2l1.8-1.8M18.8 18.8l1.8 1.8M5.2 18.8l-1.8 1.8"
      />
    </SvgIcon>
  );
}
