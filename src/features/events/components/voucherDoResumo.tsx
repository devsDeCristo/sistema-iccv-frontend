import { useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Close, LocalOfferOutlined } from '@mui/icons-material';
import { formatCurrency } from '../../../utils';
import { VoucherConferido } from '../../admin/events/api/vouchers';

interface VoucherDoResumoProps {
  voucher?: VoucherConferido | null;
  desconto: number;
  /** O grupo do ingresso que leva o desconto, quando há mais de um pago */
  grupo?: string;
  /** Sem ela, o campo não aparece; rejeita com a mensagem do erro */
  onAplicar?: (codigo: string) => Promise<void>;
  /** Sem ela, o voucher aplicado não tem o ✕ */
  onRemover?: () => void;
}

/** O voucher no resumo: o convite, o campo do código e o desconto aplicado */
function VoucherDoResumo({
  voucher,
  desconto,
  grupo,
  onAplicar,
  onRemover,
}: VoucherDoResumoProps) {
  const [aberto, setAberto] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [conferindo, setConferindo] = useState(false);
  const [erro, setErro] = useState('');

  const aplicar = async () => {
    setConferindo(true);
    setErro('');
    try {
      await onAplicar!(codigo);
      setCodigo('');
      setAberto(false);
    } catch (falha: any) {
      setErro(
        falha?.response?.data?.message ?? 'Não foi possível conferir o voucher'
      );
    } finally {
      setConferindo(false);
    }
  };

  if (voucher) {
    return (
      <Box
        sx={{
          mt: 2,
          p: '8px 8px 10px 12px',
          borderRadius: '10px',
          border: '1px dashed',
          borderColor: 'success.main',
          backgroundColor: (theme) =>
            `color-mix(in srgb, ${theme.palette.success.main} 9%, ${theme.palette.background.paper})`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LocalOfferOutlined sx={{ fontSize: 18, color: 'success.main' }} />
          <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
            Voucher <b>{voucher.code}</b>
          </Typography>
          {onRemover && (
            <Tooltip title="Remover voucher">
              <IconButton
                aria-label="Remover voucher"
                onClick={onRemover}
                sx={{
                  my: -1,
                  width: { xs: 44, lg: 36 },
                  height: { xs: 44, lg: 36 },
                }}
              >
                <Close sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1,
            mt: 0.5,
            pr: 1,
          }}
        >
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Desconto{grupo ? ` no ingresso de ${grupo}` : ''}
          </Typography>
          <Typography
            sx={{
              fontWeight: 600,
              whiteSpace: 'nowrap',
              color: 'success.main',
            }}
          >
            − {formatCurrency(desconto)}
          </Typography>
        </Box>
      </Box>
    );
  }

  // a inscrição já foi feita, e o voucher só vale antes dela
  if (!onAplicar) return null;

  if (!aberto) {
    return (
      <Button
        startIcon={<LocalOfferOutlined />}
        onClick={() => setAberto(true)}
        sx={{ mt: 1, ml: -1, minHeight: { xs: 44, lg: 36 }, fontSize: 14 }}
      >
        Tenho um voucher de desconto
      </Button>
    );
  }

  return (
    <Box sx={{ mt: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
        <TextField
          label="Código do voucher"
          autoFocus
          autoComplete="off"
          value={codigo}
          onChange={(e) => {
            setCodigo(e.target.value.toUpperCase());
            setErro('');
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            // o Enter aqui não pode enviar a inscrição
            e.preventDefault();
            if (codigo.trim() && !conferindo) aplicar();
          }}
          error={!!erro}
          sx={{ flex: 1 }}
        />
        <Button
          variant="outlined"
          disabled={!codigo.trim() || conferindo}
          onClick={aplicar}
          sx={{ flexShrink: 0, height: { xs: 44, lg: 40 }, px: 1.5 }}
        >
          {conferindo ? 'Conferindo...' : 'Aplicar'}
        </Button>
      </Box>
      {/* fora do campo: embaixo dele, empurraria o "Aplicar" */}
      {erro && (
        <Typography
          role="alert"
          sx={{ mt: 0.75, fontSize: 14, lineHeight: 1.35, color: 'error.main' }}
        >
          {erro}
        </Typography>
      )}
    </Box>
  );
}

export { VoucherDoResumo };
