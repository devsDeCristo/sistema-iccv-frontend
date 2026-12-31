import { Box } from '@mui/material';

interface MarcaDeEscolhaProps {
  marcada: boolean;
  /** De escolha única: redonda, em vez de quadrada */
  redonda?: boolean;
}

/**
 * A marca de escolhido dentro de um cartão que é o próprio botão. Nas cores do
 * tom do cartão (`--p`, `--q`, `--c`); só desenho, quem diz se está marcado é o
 * `aria-checked` do cartão.
 */
function MarcaDeEscolha({ marcada, redonda = false }: MarcaDeEscolhaProps) {
  return (
    <Box
      component="span"
      aria-hidden
      className="marca"
      sx={{
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        width: 26,
        height: 26,
        borderRadius: redonda ? '50%' : '7px',
        border: '2px solid',
        borderColor: marcada
          ? 'var(--c)'
          : (theme) =>
              `color-mix(in srgb, ${theme.palette.text.secondary} 72%, transparent)`,
        backgroundColor: marcada ? 'var(--p)' : 'transparent',
        color: 'var(--q)',
        scale: marcada ? '1.06' : '1',
        transition:
          'background-color .2s, border-color .2s, scale .3s cubic-bezier(.3, 1.7, .5, 1)',
        '& path': {
          strokeDasharray: 24,
          strokeDashoffset: marcada ? 0 : 24,
          transition: 'stroke-dashoffset .35s .08s',
        },
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
          '& path': { transition: 'none' },
        },
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 12.5l4.7 4.7L19.5 7"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </Box>
  );
}

export { MarcaDeEscolha };
