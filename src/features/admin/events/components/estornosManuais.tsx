import { useState } from 'react';
import { Alert, Box, Button, Stack } from '@mui/material';
import { ConfirmModal } from '../../../../components/ConfirmModal';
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
        .join(', '),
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
  const { data: estornos } = useGetManualRefunds(eventId);
  const { mutate: marcar, isLoading } = useMarcarEstornado();
  const [conferindo, setConferindo] = useState<EstornoManual | null>(null);

  if (!estornos?.length) return null;

  return (
    <Alert
      severity="warning"
      sx={{ borderRadius: 3, '& .MuiAlert-message': { flex: 1 } }}
    >
      A vaga ou o estoque acabou antes de o pagamento ser confirmado, e o
      gateway não devolveu sozinho. Estas pessoas já receberam um e-mail dizendo
      que a organização vai devolver.
      {estornos.map((estorno) => (
        <Stack
          key={estorno.id}
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ sm: 'center' }}
          gap={1}
          sx={{ mt: 1 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box component="b" sx={{ fontWeight: 600, color: 'warning.main' }}>
              Estorno a fazer: {estorno.user?.fullName ?? 'pessoa sem cadastro'}
              , {formatCurrency(estorno.amount)}
            </Box>
            <Box sx={{ fontSize: 13, color: 'text.secondary' }}>
              {[
                oQueFoiPago(estorno),
                estorno.user?.cpf && `CPF ${formatCPF(estorno.user.cpf)}`,
                estorno.user?.email,
              ]
                .filter(Boolean)
                .join('; ')}
            </Box>
          </Box>
          <Button
            variant="outlined"
            disabled={isLoading}
            onClick={() => setConferindo(estorno)}
            sx={{ flexShrink: 0, minHeight: { xs: 44, lg: 36 } }}
          >
            Já estornei
          </Button>
        </Stack>
      ))}
      <ConfirmModal
        open={!!conferindo}
        onClose={() => setConferindo(null)}
        title="Já devolveu o valor?"
        message={
          conferindo && (
            <>
              Marque como estornado só depois de devolver{' '}
              <strong>{formatCurrency(conferindo.amount)}</strong> a{' '}
              {conferindo.user?.fullName ?? 'esta pessoa'}.
            </>
          )
        }
        confirmLabel="Marcar como estornado"
        cancelLabel="Voltar"
        onConfirm={() => {
          if (conferindo) marcar(conferindo.id);
          setConferindo(null);
        }}
      />
    </Alert>
  );
}

export { EstornosManuais };
