import { Box, Switch, Tooltip, Typography, useTheme } from '@mui/material';
import { LockClock } from '@mui/icons-material';

import { useSetPaymentRequired } from '../api/paymentProviderActions';

interface Props {
  churchId: string;
  ligado: boolean;
  /** Sem gateway padrão ninguém consegue pagar: a chave fica sem efeito */
  temGateway: boolean;
}

/**
 * Inscrição só com pagamento (`Church.paymentRequired`), para a igreja toda.
 *
 * Ligada, quem se inscreve ou compra pela página do evento paga na hora: a
 * vaga só sai com o pagamento confirmado pelo gateway, e se ela acabar nesse
 * meio tempo o valor é estornado. O painel continua inscrevendo com "pagar
 * depois". Mesma caixa neutra do interruptor da cobrança online.
 */
function PagamentoNaHora({ churchId, ligado, temGateway }: Props) {
  const theme = useTheme();
  const { mutate: alternar, isLoading } = useSetPaymentRequired();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        p: 2,
        borderRadius: 2,
        border: `1px solid ${theme.palette.divider}`,
        backgroundColor: theme.palette.background.paperSecondary,
      }}
    >
      <LockClock sx={{ fontSize: 20, color: 'text.secondary', mt: 0.25 }} />

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={600}>Inscrição só com pagamento</Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          Quem se inscreve ou compra pela página do evento paga na hora, sem
          &quot;pagar depois&quot;. A vaga só é garantida quando o gateway
          confirma; se ela acabar enquanto a pessoa paga, o valor é estornado e
          ela recebe um e-mail. Inscrições feitas pelo painel continuam podendo
          ser pagas depois.
        </Typography>

        {ligado && !temGateway && (
          <Typography
            variant="body2"
            sx={{ mt: 0.75, color: theme.palette.chips.alert }}
          >
            Sem uma forma de pagamento ativa a chave não vale: as inscrições
            seguem como antes até uma integração ser ligada.
          </Typography>
        )}
      </Box>

      <Tooltip title={ligado ? 'Desligar' : 'Ligar'}>
        <Switch
          checked={ligado}
          disabled={isLoading}
          onChange={(evento) =>
            alternar({ churchId, enabled: evento.target.checked })
          }
          sx={{ mt: -0.5, mr: -1 }}
        />
      </Tooltip>
    </Box>
  );
}

export { PagamentoNaHora };
