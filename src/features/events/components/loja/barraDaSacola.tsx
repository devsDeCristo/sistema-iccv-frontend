import { ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { LocalMallOutlined } from '@mui/icons-material';
import { formatCurrency } from '../../../../utils';
import { emItens } from '../../sacola';
import { Sacola } from '../../useSacola';
import { barraPresa } from '../barraPresa';
import { IconeDaSacola } from '../iconeDaSacola';
import { LETRA_DE_CARTAZ } from '../paginaDoEvento/estilos';

interface BarraDaSacolaProps {
  sacola: Sacola;
  /** A frase da taxa de serviço, quando há o que pagar pelo site */
  taxa: string | null;
  comprar: ReactNode;
  onVerSacola: () => void;
  onVoltarAoEvento: () => void;
}

/** A sacola sempre à vista no pé da loja */
function BarraDaSacola({
  sacola: { unidades, total },
  taxa,
  comprar,
  onVerSacola,
  onVoltarAoEvento,
}: BarraDaSacolaProps) {
  return (
    <Box
      component="section"
      aria-label="Sacola"
      sx={{
        ...barraPresa,
        borderRadius: '16px',
        p: { xs: 1.25, lg: '10px 14px' },
        '& > button': {
          flex: { xs: 1, sm: 'none' },
          minHeight: { xs: 44, lg: 40 },
          px: { xs: 1, sm: 2.5 },
          whiteSpace: 'nowrap',
        },
      }}
    >
      <IconeDaSacola
        Icone={LocalMallOutlined}
        unidades={unidades}
        sx={{
          backgroundColor: 'color-mix(in srgb, var(--c0) 15%, transparent)',
          color: 'var(--t0)',
        }}
      />
      <Box
        aria-live="polite"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: { xs: 'space-between', md: 'flex-start' },
          columnGap: 1.5,
          // no celular, os botões ficam na linha de baixo
          flex: { xs: '1 0 calc(100% - 60px)', sm: '1 1 0' },
          minWidth: 0,
          ml: { xs: 0.5, lg: 0 },
          '& > :first-of-type': { flexBasis: { md: '100%' } },
        }}
      >
        <Typography sx={{ fontSize: 14, lineHeight: 1.3 }}>
          {unidades ? emItens(unidades) : 'Sua sacola está vazia'}
        </Typography>
        <Typography
          sx={{
            fontFamily: LETRA_DE_CARTAZ,
            fontSize: { xs: 24, md: 30 },
            fontWeight: 900,
            lineHeight: 1,
          }}
        >
          {formatCurrency(total)}
        </Typography>
        {taxa && (
          <Typography
            sx={{
              flexBasis: { xs: '100%', md: 'auto' },
              fontSize: 13,
              lineHeight: 1.3,
              color: 'text.secondary',
            }}
          >
            {taxa}
          </Typography>
        )}
      </Box>
      <Button
        onClick={onVoltarAoEvento}
        sx={{ display: { xs: 'none', md: 'inline-flex' }, color: 'var(--t0)' }}
      >
        Voltar ao evento
      </Button>
      <Button
        variant="outlined"
        aria-haspopup="dialog"
        onClick={onVerSacola}
        sx={{ color: 'text.primary' }}
      >
        Ver sacola
      </Button>
      {comprar}
    </Box>
  );
}

export { BarraDaSacola };
