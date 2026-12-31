import { Box, Tooltip, useTheme } from '@mui/material';
import CustomChip from '../../../../components/customChip';
import { PAYMENT_METHOD_LABEL } from '../types';

/** A integração é recente: vale igual antes e depois de configurar */
export const SeloEmTeste = () => (
  <Tooltip title="Integração recente, ainda em acompanhamento. Funciona normalmente — vale conferir no painel do gateway se os primeiros pagamentos deram baixa sozinhos.">
    <CustomChip
      size="small"
      label="Em teste"
      customColor={useTheme().palette.warning.main}
      sx={{ height: 20, fontSize: 12, '& .MuiChip-label': { px: 0.875 } }}
    />
  </Tooltip>
);

/** O que a integração oferece pela API (vem do servidor) */
export const FormasAceitas = ({ formas }: { formas: string[] }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
    {formas.map((forma) => (
      <Box
        key={forma}
        component="span"
        sx={{
          px: 0.875,
          border: 1,
          borderColor: 'border',
          borderRadius: 99,
          fontSize: 12,
          lineHeight: '20px',
          whiteSpace: 'nowrap',
        }}
      >
        {PAYMENT_METHOD_LABEL[forma] ?? forma}
      </Box>
    ))}
  </Box>
);
