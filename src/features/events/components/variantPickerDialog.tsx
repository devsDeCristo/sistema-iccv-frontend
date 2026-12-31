import { useRef } from 'react';
import { Box, Button, SxProps, Theme, Typography } from '@mui/material';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { formatCurrency } from '../../../utils';
import { temDisponivel } from '../../admin/events/products';
import { EventProduct } from '../../admin/events/types';
import { emUnidades } from '../sacola';
import { Sacola } from '../useSacola';
import { ContadorDaOpcao } from './contadorDaOpcao';
import { FotosDoProduto } from './fotosDoProduto';

/** Daqui para baixo, avisa que está acabando */
const ACABANDO = 5;

interface VariantPickerDialogProps {
  /** produto aberto; `null` fecha a janela */
  produto: EventProduct | null;
  sacola: Sacola;
  loading?: boolean;
  onClose: () => void;
  /** As cores do evento e o jeito dos botões: a janela fica fora da página */
  sx?: SxProps<Theme>;
}

/**
 * Escolha das opções de um produto, com o estoque à vista. Não tem "cancelar":
 * cada toque já vale, e o botão só fecha.
 */
function VariantPickerDialog({
  produto,
  sacola,
  loading,
  onClose,
  sx,
}: VariantPickerDialogProps) {
  // o último produto aberto segura o conteúdo enquanto a janela se fecha; sem
  // isso ela esvazia antes da animação terminar e pisca
  const ultimo = useRef<EventProduct | null>(produto);
  if (produto) ultimo.current = produto;
  const atual = produto ?? ultimo.current;
  if (!atual) return null;

  const { escolhidas, unidades, subtotal } = sacola.doProduto(atual);

  return (
    <ResponsiveModal
      open={!!produto}
      onClose={onClose}
      maxWidth="xs"
      title={atual.name}
      sx={sx}
      actions={
        <>
          <Box sx={{ flex: 1, minWidth: 0, alignSelf: 'center' }}>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {unidades ? emUnidades(unidades) : 'Nada escolhido'}
            </Typography>
            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.2,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatCurrency(subtotal)}
            </Typography>
          </Box>
          <Button
            variant="contained"
            onClick={onClose}
            autoFocus
            disableFocusRipple
            sx={{ minWidth: 132, minHeight: { xs: 44, lg: 40 } }}
          >
            Pronto
          </Button>
        </>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '112px minmax(0, 1fr)',
          alignItems: 'center',
          gap: 2,
          mb: 2,
        }}
      >
        <FotosDoProduto
          miniatura
          produto={atual}
          sx={{ height: 104, borderRadius: '12px' }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 20, fontWeight: 700 }}>
            {formatCurrency(atual.price)} cada
          </Typography>
          {atual.description && (
            <Typography
              color="text.secondary"
              sx={{ overflowWrap: 'anywhere' }}
            >
              {atual.description}
            </Typography>
          )}
        </Box>
      </Box>

      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: 'none',
          borderTop: 1,
          borderColor: 'divider',
          '& li': {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            minHeight: 52,
            borderBottom: 1,
            borderColor: 'divider',
          },
        }}
      >
        {atual.variants.map((variante) => {
          const { id, name, available } = variante;
          const ultimas =
            typeof available === 'number' &&
            available > 0 &&
            available <= ACABANDO;
          return (
            <li key={id ?? name}>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {name}
                </Typography>
                {ultimas && (
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: 600,
                      lineHeight: 1.3,
                      color: 'warning.main',
                    }}
                  >
                    {available === 1
                      ? 'Última unidade'
                      : `Últimas ${available}`}
                  </Typography>
                )}
              </Box>
              {temDisponivel(available) ? (
                <ContadorDaOpcao
                  produto={atual.name}
                  variante={variante}
                  quantidade={
                    escolhidas.find((o) => o.variante.id === id)?.quantidade ??
                    0
                  }
                  disabled={loading}
                  onAlterar={(delta) => sacola.alterar(variante, delta)}
                />
              ) : (
                <Typography color="text.secondary">Esgotado</Typography>
              )}
            </li>
          );
        })}
      </Box>
    </ResponsiveModal>
  );
}

export { VariantPickerDialog };
