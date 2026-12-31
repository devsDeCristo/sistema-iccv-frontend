import { Box, Typography } from '@mui/material';
import { formatCurrency } from '../../../../utils';

/** O valor em destaque: "R$ 249,90" grande e "/mês" pequeno, ou "Grátis" */
function Preco({ valor, grande = false }: { valor: number; grande?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'baseline',
        gap: 0.5,
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <Typography
        sx={{
          fontSize: grande ? 30 : 20,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '-.01em',
        }}
      >
        {valor ? formatCurrency(valor) : 'Grátis'}
      </Typography>
      {!!valor && (
        <Typography
          sx={{ fontSize: grande ? 14 : 13, color: 'text.secondary' }}
        >
          /mês
        </Typography>
      )}
    </Box>
  );
}

export { Preco };
