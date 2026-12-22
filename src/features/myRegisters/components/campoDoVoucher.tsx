import { useState } from 'react';
import { Button, Link, Stack, TextField } from '@mui/material';
import { useAplicarVoucher } from '../../admin/events/api/vouchers';

/**
 * "Tenho um voucher de desconto": o link abre o campo, e o código vai para um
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
      <Link
        component="button"
        type="button"
        variant="body2"
        onClick={() => setAberto(true)}
        sx={{ alignSelf: 'flex-start', pt: 1 }}
      >
        Tenho um voucher de desconto
      </Link>
    );
  }
  return (
    <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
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
