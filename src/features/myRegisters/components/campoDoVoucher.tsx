import { useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';
import { LocalOfferOutlined } from '@mui/icons-material';
import { SimboloCarregando } from '../../../components/loading';
import { useAplicarVoucher } from '../../admin/events/api/vouchers';

/**
 * "Tenho um voucher de desconto": o botão abre o campo, e o código vai para um
 * ingresso (o desconto mora na inscrição). Vale em qualquer configuração de
 * pagamento da igreja — no modal de pagamento e, onde a igreja não cobra pelo
 * site, no detalhe do ingresso.
 */
function CampoDoVoucher({
  eventId,
  userId,
  roleId,
  rotulo,
}: {
  eventId: string;
  userId: string;
  /** o ingresso que recebe o desconto */
  roleId: string;
  /** "Grupo — ingresso", para a pessoa saber onde o desconto entra */
  rotulo: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [codigo, setCodigo] = useState('');
  const aplicar = useAplicarVoucher(eventId, userId);

  if (!aberto) {
    return (
      <Button
        startIcon={<LocalOfferOutlined />}
        onClick={() => setAberto(true)}
        sx={{ ml: -1, mt: 0.5, fontSize: 14, minHeight: { xs: 44, lg: 36 } }}
      >
        Tenho um voucher de desconto
      </Button>
    );
  }
  return (
    <Stack direction="row" gap={1} alignItems="flex-start" sx={{ pt: 1.5 }}>
      <TextField
        size="small"
        label="Código do voucher"
        value={codigo}
        autoFocus
        onChange={(e) => setCodigo(e.target.value.toUpperCase())}
        helperText={`Vale para: ${rotulo || 'Inscrição'}`}
        sx={{ flex: 1 }}
      />
      <Button
        variant="outlined"
        disabled={!codigo.trim() || aplicar.isLoading}
        startIcon={
          aplicar.isLoading && <SimboloCarregando tamanho={20} umaCor />
        }
        onClick={() =>
          aplicar.mutate(
            { code: codigo, roleRegistrationId: roleId },
            { onSuccess: () => setCodigo('') }
          )
        }
        sx={{ height: 40 }}
      >
        {aplicar.isLoading ? 'Aplicando…' : 'Aplicar'}
      </Button>
    </Stack>
  );
}

export { CampoDoVoucher };
