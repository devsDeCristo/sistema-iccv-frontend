import { Box, Typography, useTheme } from '@mui/material';
import { PixOutlined, ReceiptLong } from '@mui/icons-material';
import CustomChip from '../../../../components/customChip';
import { formatCurrency } from '../../../../utils';
import { ProviderLogo } from '../../../settings/payments/components/providerLogo';
import { PixCheckout } from '../../api/pixCheckout';
import { formatarPercentual } from '../../taxaDeServico';

/**
 * Quem recebe, em todos os estados da tela: é o nome que a pessoa vai ver no
 * app do banco. No Pix estático o dinheiro vai direto para a conta da igreja, e
 * nenhum gateway processa nada.
 */
function Recebedor({
  pix: { manual, provider, providerLabel },
}: {
  pix: PixCheckout;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        pb: { xs: 1.5, sm: 2 },
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {manual ? (
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            width: 40,
            height: 40,
            borderRadius: '11px',
            backgroundColor:
              'color-mix(in srgb, var(--modulo) 18%, transparent)',
            color: 'var(--moduloForte)',
          }}
        >
          <PixOutlined />
        </Box>
      ) : (
        <ProviderLogo provider={provider} size={40} />
      )}
      <Box>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>
          {manual
            ? 'Pix para a organização do evento'
            : `Processado pelo ${providerLabel}`}
        </Typography>
        <Typography
          sx={{ fontSize: 14, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {manual
            ? 'No app do seu banco, o recebedor aparece com o nome da conta da igreja.'
            : 'No app do seu banco, o recebedor pode aparecer com esse nome.'}
        </Typography>
      </Box>
    </Box>
  );
}

/** O valor cobrado e, com repasse, quanto dele é taxa de serviço */
function Valor({
  pix: { amountCents, serviceFeeCents },
  rotulo,
}: {
  pix: PixCheckout;
  rotulo: string;
}) {
  const theme = useTheme();
  if (amountCents === null && !serviceFeeCents) return null;

  const percentual =
    amountCents && serviceFeeCents
      ? ` (${formatarPercentual((serviceFeeCents / amountCents) * 100)})`
      : '';

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        columnGap: 2,
        rowGap: 0.75,
      }}
    >
      {amountCents !== null && (
        <Box>
          <Typography sx={{ lineHeight: 1.2, color: 'text.secondary' }}>
            {rotulo}
          </Typography>
          <Typography
            sx={{
              fontSize: 30,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: '-.025em',
            }}
          >
            {formatCurrency(amountCents / 100)}
          </Typography>
        </Box>
      )}
      {!!serviceFeeCents && (
        <CustomChip
          size="small"
          icon={<ReceiptLong color="inherit" sx={{ fontSize: 16 }} />}
          label={`inclui ${formatCurrency(serviceFeeCents / 100)} de taxa de serviço${percentual}`}
          customColor={theme.palette.chips.alert}
          sx={{ mb: 0.5 }}
        />
      )}
    </Box>
  );
}

export { Recebedor, Valor };
