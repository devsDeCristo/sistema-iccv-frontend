import { Box, Typography } from '@mui/material';
import { formatCurrency } from '../../../utils';
import { temDisponivel } from '../../admin/events/products';
import { EventProduct } from '../../admin/events/types';
import { emUnidades } from '../sacola';
import { Sacola } from '../useSacola';

interface OpcoesNoCartaoProps {
  produto: EventProduct;
  sacola: Sacola;
}

/**
 * As opções do produto no cartão: todas, enquanto nada foi escolhido; depois,
 * só as escolhidas, com o subtotal. Quem muda é a janela de escolha.
 */
function OpcoesNoCartao({ produto, sacola }: OpcoesNoCartaoProps) {
  const { escolhidas, unidades, subtotal } = sacola.doProduto(produto);

  const styles = {
    opcoes: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.75,
      my: 1.25,
      '& span': {
        px: 1,
        py: '1px',
        borderRadius: '7px',
        border: '1px solid',
        borderColor: 'border',
        fontSize: 13,
        lineHeight: '22px',
        overflowWrap: 'anywhere',
      },
      '& .esgotada': {
        borderStyle: 'dashed',
        color: 'text.secondary',
        textDecoration: 'line-through',
      },
      '& .escolhida': {
        borderColor: 'var(--escolhido)',
        backgroundColor:
          'color-mix(in srgb, var(--escolhido) 11%, transparent)',
        color: 'var(--textoDoEscolhido)',
        fontWeight: 600,
      },
    },
    subtotal: {
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 1,
      mb: 1.25,
      pt: 1,
      borderTop: '1px dashed',
      borderColor: 'border',
      '& p': { fontSize: { xs: 13, sm: 14 }, color: 'text.secondary' },
      '& b': {
        fontSize: { xs: 14, sm: 16 },
        fontWeight: 700,
        whiteSpace: 'nowrap',
      },
    },
  };

  return (
    <>
      <Box sx={styles.opcoes}>
        {unidades > 0
          ? escolhidas.map(({ variante, quantidade }) => (
              <span key={variante.id} className="escolhida">
                {variante.name} × {quantidade}
              </span>
            ))
          : produto.variants.map(({ id, name, available }) => (
              <span
                key={id ?? name}
                className={temDisponivel(available) ? undefined : 'esgotada'}
              >
                {name}
              </span>
            ))}
      </Box>
      {unidades > 0 && (
        <Box sx={styles.subtotal}>
          <Typography>{emUnidades(unidades)}</Typography>
          <b>{formatCurrency(subtotal)}</b>
        </Box>
      )}
    </>
  );
}

export { OpcoesNoCartao };
