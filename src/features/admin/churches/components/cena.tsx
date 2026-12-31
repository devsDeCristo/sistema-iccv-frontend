import { Box, SxProps, Theme } from '@mui/material';
import cenas from '../../../../assets/igrejas/cenas.svg';

type Desenho =
  | `cena-${number}`
  | `telhado-${number}`
  | 'fachadinha'
  | 'cidade'
  | 'quarteirao-e'
  | 'quarteirao-d';

interface CenaProps {
  desenho: Desenho;
  sx?: SxProps<Theme>;
}

/**
 * Um dos desenhos de `cenas.svg`. As cores e o que está aceso vêm das variáveis
 * de `fachadaSx`, postas em qualquer elemento em volta.
 */
function Cena({ desenho, sx }: CenaProps) {
  return (
    <Box
      component="svg"
      aria-hidden
      width="100%"
      height="100%"
      sx={[{ display: 'block' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <use href={`${cenas}#${desenho}`} />
    </Box>
  );
}

export { Cena };
