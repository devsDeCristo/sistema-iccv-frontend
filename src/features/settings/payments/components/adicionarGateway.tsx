import { useState } from 'react';
import { alpha, Box, ButtonBase, Stack, Typography } from '@mui/material';
import { Add, ChevronRight } from '@mui/icons-material';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { ProviderLogo } from './providerLogo';
import { BotaoDasTaxas, ProviderFees } from './providerFees';
import { Maquininha } from './maquininha';
import { FormasAceitas, SeloEmTeste } from './selos';
import { PROVIDER_EM_TESTE, PROVIDER_PRICING } from '../constants';
import { PaymentProviderIntegration } from '../types';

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
  const [aberto, setAberto] = useState(false);
  const [comTaxas, setComTaxas] = useState<string | null>(null);

  if (!disponiveis.length) return null;

  return (
    <>
      <ButtonBase
        onClick={() => setAberto(true)}
        sx={{
          display: 'flex',
          flexDirection: { xs: 'row', sm: 'column' },
          gap: { xs: 2, sm: 1.5 },
          minHeight: { xs: 84, sm: 198 },
          p: 2,
          borderRadius: '14px',
          border: '2px dashed',
          borderColor: ({ palette }) => alpha(palette.secondary.main, 0.46),
          color: 'primary.main',
          transition: 'background-color .25s, border-color .25s',
          '&:hover, &.Mui-focusVisible': {
            borderColor: 'secondary.main',
            bgcolor: ({ palette }) => alpha(palette.secondary.main, 0.08),
          },
        }}
      >
        {/* o lugar da próxima maquininha */}
        <Box
          aria-hidden
          sx={{
            position: 'relative',
            display: 'grid',
            justifyItems: 'center',
            width: { xs: 36, sm: 64 },
            height: { xs: 52, sm: 92 },
            pt: { xs: 1.75, sm: 2 },
            border: '2px solid',
            borderColor: ({ palette }) => alpha(palette.secondary.main, 0.5),
            borderRadius: { xs: '8px', sm: '12px 12px 15px 15px' },
            '& svg': { fontSize: 22 },
            '&::before, &::after': {
              content: '""',
              position: 'absolute',
              display: { xs: 'none', sm: 'block' },
            },
            '&::before': {
              inset: '12px 7px auto',
              height: 34,
              border: '2px solid',
              borderColor: ({ palette }) => alpha(palette.secondary.main, 0.34),
              borderRadius: '6px',
            },
            '&::after': {
              inset: 'auto 8px 10px',
              height: 18,
              background: ({ palette }) =>
                `radial-gradient(circle, ${alpha(palette.secondary.main, 0.5)} 2.5px, transparent 3px) 50% / 16px 9px`,
            },
          }}
        >
          <Add />
        </Box>
        <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'inherit' }}>
          Adicionar gateway
        </Typography>
      </ButtonBase>

      <ResponsiveModal
        open={aberto}
        onClose={() => setAberto(false)}
        title="Adicionar gateway"
        maxWidth="md"
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: 'repeat(2, minmax(0, 1fr))',
            },
            gap: 1.5,
            alignItems: 'start',
          }}
        >
          {disponiveis.map((integracao) => {
            const { provider, label } = integracao;
            const pricing = PROVIDER_PRICING[provider];
            const aTabela = comTaxas === provider;

            return (
              <Box
                key={provider}
                sx={{
                  p: 0.5,
                  pb: 1,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: '12px',
                  '&:hover': { borderColor: 'secondary.main' },
                }}
              >
                <ButtonBase
                  onClick={() => {
                    setAberto(false);
                    onEscolher(integracao);
                  }}
                  sx={{
                    display: 'flex',
                    width: '100%',
                    minHeight: 124,
                    p: 1,
                    gap: 1.75,
                    textAlign: 'left',
                    borderRadius: '10px',
                    '&:hover, &.Mui-focusVisible': {
                      bgcolor: ({ palette }) =>
                        alpha(palette.secondary.main, 0.08),
                    },
                  }}
                >
                  <Maquininha ligada largura={64}>
                    <ProviderLogo provider={provider} size={30} />
                  </Maquininha>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" gap={1} alignItems="center">
                      <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
                        {label}
                      </Typography>
                      {PROVIDER_EM_TESTE[provider] && <SeloEmTeste />}
                    </Stack>
                    <Typography
                      sx={{
                        mt: 0.25,
                        fontSize: 13,
                        lineHeight: 1.4,
                        color: 'text.secondary',
                      }}
                    >
                      {integracao.summary}
                    </Typography>
                    <FormasAceitas formas={integracao.paymentMethods} />
                  </Box>
                  <ChevronRight sx={{ color: 'text.secondary' }} />
                </ButtonBase>

                {/* fora do botão: abrir a tabela não pode escolher o gateway */}
                {pricing && (
                  <Box sx={{ px: 1 }}>
                    <BotaoDasTaxas
                      aberto={aTabela}
                      onClick={() => setComTaxas(aTabela ? null : provider)}
                    />
                    <ProviderFees pricing={pricing} aberto={aTabela} />
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      </ResponsiveModal>
    </>
  );
}

export { AdicionarGateway };
