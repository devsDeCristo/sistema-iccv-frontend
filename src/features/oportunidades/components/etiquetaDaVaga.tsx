import { alpha, Box } from '@mui/material';
import { Check } from '@mui/icons-material';

/** A situação no pé do contrato: uma pílula na cor dela, com ✓ quando pede */
export function EtiquetaDaVaga({
  rotulo,
  cor,
  check,
}: {
  rotulo: string;
  cor: string;
  check?: boolean;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        gap: 0.5,
        minHeight: 24,
        px: 1,
        borderRadius: 99,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: cor,
        backgroundColor: alpha(cor, 0.13),
        '& svg': { fontSize: 14 },
      }}
    >
      {check && <Check />}
      {rotulo}
    </Box>
  );
}
