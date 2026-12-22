import { useState } from 'react';
import {
  Box,
  ButtonBase,
  Chip,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add } from '@mui/icons-material';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { ProviderLogo } from './providerLogo';
import { ProviderFees } from './providerFees';
import { PROVIDER_EM_TESTE, PROVIDER_PRICING } from '../constants';
import { PAYMENT_METHOD_LABEL, PaymentProviderIntegration } from '../types';

interface Props {
  /** Os gateways que a igreja ainda não cadastrou */
  disponiveis: PaymentProviderIntegration[];
  onEscolher: (integracao: PaymentProviderIntegration) => void;
}

/**
 * O último card da grade: abre a lista dos gateways ainda não cadastrados, e
 * escolher um abre o formulário de credenciais dele.
 *
 * A grade mostra só o que a igreja usa. Os não configurados ficavam lado a
 * lado com o que recebe, com o mesmo peso, e a tela parecia ter cinco coisas
 * para resolver quando quase sempre tem uma. A tabela de taxas vem junto na
 * lista, que é onde se compara um gateway com outro.
 */
function AdicionarGateway({ disponiveis, onEscolher }: Props) {
  const theme = useTheme();
  const [aberto, setAberto] = useState(false);

  if (!disponiveis.length) return null;

  return (
    <>
      <ButtonBase
        onClick={() => setAberto(true)}
        sx={{
          minHeight: 180,
          borderRadius: 2.5,
          border: `1.5px dashed ${theme.palette.divider}`,
          color: 'text.secondary',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          transition: 'border-color .15s, color .15s, background-color .15s',
          '&:hover': {
            borderColor: theme.palette.primary.main,
            color: theme.palette.primary.main,
            backgroundColor: alpha(theme.palette.primary.main, 0.04),
          },
        }}
      >
        <Add />
        <Typography fontWeight={600}>Adicionar gateway</Typography>
      </ButtonBase>

      <ResponsiveModal
        open={aberto}
        onClose={() => setAberto(false)}
        title="Adicionar gateway"
        maxWidth="sm"
      >
        <Stack spacing={1.5}>
          {disponiveis.map((integracao) => {
            const pricing = PROVIDER_PRICING[integracao.provider];
            const ambar = theme.palette.chips.alert;

            return (
              <Box
                key={integracao.provider}
                sx={{
                  borderRadius: 2,
                  border: `1px solid ${theme.palette.divider}`,
                  backgroundColor: theme.palette.background.paperSecondary,
                }}
              >
                <ButtonBase
                  onClick={() => {
                    setAberto(false);
                    onEscolher(integracao);
                  }}
                  sx={{
                    width: '100%',
                    p: 1.5,
                    gap: 1.5,
                    justifyContent: 'flex-start',
                    alignItems: 'flex-start',
                    textAlign: 'left',
                    borderRadius: 2,
                    '&:hover': {
                      backgroundColor: alpha(theme.palette.primary.main, 0.06),
                    },
                  }}
                >
                  <ProviderLogo provider={integracao.provider} size={40} />

                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography fontWeight={600}>
                        {integracao.label}
                      </Typography>
                      {PROVIDER_EM_TESTE[integracao.provider] && (
                        <Chip
                          size="small"
                          label="Em teste"
                          sx={{
                            height: 19,
                            fontSize: 10.5,
                            fontWeight: 600,
                            color: ambar,
                            backgroundColor: alpha(ambar, 0.14),
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                      )}
                    </Stack>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.25 }}
                    >
                      {integracao.summary}
                    </Typography>

                    <Stack
                      direction="row"
                      spacing={0.5}
                      flexWrap="wrap"
                      useFlexGap
                      sx={{ mt: 1 }}
                    >
                      {integracao.paymentMethods.map((metodo) => (
                        <Chip
                          key={metodo}
                          size="small"
                          variant="outlined"
                          label={PAYMENT_METHOD_LABEL[metodo] ?? metodo}
                          sx={{ height: 22, fontSize: 11 }}
                        />
                      ))}
                    </Stack>
                  </Box>
                </ButtonBase>

                {/* fora do botão: abrir a tabela não pode escolher o gateway */}
                {pricing && (
                  <Box sx={{ px: 1.5, pb: 1 }}>
                    <ProviderFees pricing={pricing} />
                  </Box>
                )}
              </Box>
            );
          })}
        </Stack>
      </ResponsiveModal>
    </>
  );
}

export { AdicionarGateway };
