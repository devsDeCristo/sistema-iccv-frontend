import { Box, ButtonBase } from '@mui/material';

interface ReguaDosAnosProps {
  anos: { ano: string; quantidade: string }[];
  atual: number;
  onIr: (posicao: number) => void;
}

/**
 * Os anos do histórico numa coluna que acompanha a rolagem: o da vez cresce e
 * mostra quantos eventos teve, e o traço ao lado desce até ele.
 */
function ReguaDosAnos({ anos, atual, onIr }: ReguaDosAnosProps) {
  return (
    <Box
      component="nav"
      aria-label="Ir para o ano"
      sx={{ position: 'sticky', top: 24, alignSelf: 'start' }}
    >
      <Box
        component="ol"
        sx={(theme) => ({
          position: 'relative',
          display: 'grid',
          m: 0,
          p: 0,
          pl: 1.75,
          listStyle: 'none',
          '&::before, &::after': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: 6,
            bottom: 6,
            width: 3,
            borderRadius: 1,
            backgroundColor: 'primary.main',
          },
          '&::before': { opacity: 0.18 },
          '&::after': {
            transformOrigin: 'top',
            transform: `scaleY(${(atual + 1) / anos.length})`,
            transition: theme.transitions.create('transform', {
              duration: 450,
            }),
          },
          '@media (prefers-reduced-motion: reduce)': {
            '&::after, & *': { transition: 'none !important' },
          },
        })}
      >
        {anos.map(({ ano, quantidade }, posicao) => (
          <li key={ano}>
            <ButtonBase
              aria-current={posicao === atual}
              aria-label={`${ano}: ${quantidade}`}
              onClick={() => onIr(posicao)}
              sx={{
                display: 'grid',
                alignContent: 'center',
                justifyItems: 'start',
                width: '100%',
                minHeight: 36,
                borderRadius: 1,
                color: 'text.secondary',
                '& b': {
                  fontSize: 16,
                  lineHeight: 1.15,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  transition:
                    'font-size .45s cubic-bezier(.3, 1.3, .5, 1), color .3s',
                },
                '& small': {
                  maxHeight: 0,
                  overflow: 'hidden',
                  opacity: 0,
                  fontSize: 14,
                  transition: 'max-height .45s, opacity .3s',
                },
                '&:hover b': { color: 'primary.main' },
                '&[aria-current=true] b': {
                  fontSize: 30,
                  fontWeight: 700,
                  color: 'primary.main',
                },
                '&[aria-current=true] small': { maxHeight: 24, opacity: 1 },
              }}
            >
              <b>{ano}</b>
              <small>{quantidade}</small>
            </ButtonBase>
          </li>
        ))}
      </Box>
    </Box>
  );
}

export { ReguaDosAnos };
