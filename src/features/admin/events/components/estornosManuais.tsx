import {
  Box,
  Button,
  Paper,
  Stack,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import { Undo } from '@mui/icons-material';
import Swal from 'sweetalert2';

import { formatCPF, formatCurrency } from '../../../../utils';
import {
  EstornoManual,
  useGetManualRefunds,
  useMarcarEstornado,
} from '../api/inscricaoSoComPagamento';

const oQueFoiPago = (estorno: EstornoManual) =>
  [
    estorno.intentRole &&
      [estorno.intentRole.group?.name, estorno.intentRole.description]
        .filter(Boolean)
        .join(' · '),
    ...estorno.productItems.map(
      (item) =>
        `${item.quantity}× ${item.variant.product.name} (${item.variant.name})`
    ),
  ]
    .filter(Boolean)
    .join('; ');

/**
 * Inscrição só com pagamento: quem pagou e não coube (a vaga ou o estoque
 * acabou), sem estorno automático pelo gateway. Só aparece quando há o que
 * devolver; cada linha tem a própria ação.
 */
function EstornosManuais({ eventId }: { eventId: string }) {
  const theme = useTheme();
  const { data: estornos } = useGetManualRefunds(eventId);
  const { mutate: marcar, isLoading } = useMarcarEstornado();

  if (!estornos?.length) return null;

  const confirmar = (estorno: EstornoManual) =>
    Swal.fire({
      title: 'Já devolveu o valor?',
      text: `Marque como estornado só depois de devolver ${formatCurrency(
        estorno.amount
      )} a ${estorno.user?.fullName ?? 'esta pessoa'}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Marcar como estornado',
      cancelButtonText: 'Voltar',
    }).then(({ isConfirmed }) => isConfirmed && marcar(estorno.id));

  return (
    <Paper
      sx={{
        p: 2,
        border: `1px solid ${alpha(theme.palette.chips.alert, 0.4)}`,
        backgroundColor: alpha(theme.palette.chips.alert, 0.06),
      }}
    >
      <Typography fontWeight={700}>Estornos a fazer</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Estas pessoas pagaram, mas a vaga ou o estoque acabou antes da
        confirmação, e o gateway não devolveu o valor sozinho. Elas já receberam
        um e-mail dizendo que a organização vai devolver.
      </Typography>

      <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
        {estornos.map((estorno) => (
          <Stack
            key={estorno.id}
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ sm: 'center' }}
            gap={1}
            sx={{ py: 1 }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={600}>
                {estorno.user?.fullName ?? '—'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {[
                  estorno.user?.cpf && formatCPF(estorno.user.cpf),
                  estorno.user?.email,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {oQueFoiPago(estorno)}
              </Typography>
            </Box>
            <Typography fontWeight={700}>
              {formatCurrency(estorno.amount)}
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Undo />}
              disabled={isLoading}
              onClick={() => confirmar(estorno)}
            >
              Marcar como estornado
            </Button>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}

export { EstornosManuais };
