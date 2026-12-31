import { Box } from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { Impressora } from '../../../features/settings/payments/components/impressora';
import { PaymentProviders } from '../../../features/settings/payments/components/paymentProviders';
import { ProviderLogo } from '../../../features/settings/payments/components/providerLogo';
import { useGetPaymentProviders } from '../../../features/settings/payments/api/getPaymentProviders';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';

/**
 * Configurações de cobrança.
 *
 * Fica nas configurações e não no painel da igreja porque é ajuste de sistema,
 * feito uma vez e revisitado raramente — e porque a tela de pagamentos do
 * painel é da tesouraria, que dá baixa mas não escolhe a conta que recebe.
 */
function PaymentsSettings() {
  const escopo = useIgrejaSelecionada(false);
  const { data } = useGetPaymentProviders(escopo.churchId);

  const igreja = escopo.igrejas.find(({ id }) => id === escopo.churchId);
  const recebe = data?.modulePayment
    ? data.integracoes.find((integracao) => integracao.isDefault)
    : undefined;
  const pela = recebe && ['INFINITEPAY', 'TON'].includes(recebe.provider);

  return (
    <PageStyle>
      <Header
        title="Pagamentos"
        description="Por onde cada igreja cobra as inscrições"
        modulo="configuracoes"
        lugarDaMarcaDagua={{ left: 470 }}
      >
        {/* a borda de baixo da faixa é a boca da maquininha */}
        {igreja && data?.eventosNoPlano && data.cofreDisponivel && (
          <Impressora
            // outra igreja ou outro gateway: imprime de novo
            key={`${igreja.id}${recebe?.provider}`}
            sx={{
              display: { xs: 'none', sm: 'block' },
              flexShrink: 0,
              alignSelf: 'flex-end',
              width: { sm: 236, lg: 264 },
              my: -2,
            }}
          >
            <Box sx={{ textAlign: 'center' }}>
              <Box sx={{ fontSize: 12, lineHeight: 1.3 }}>
                {igreja.name}
                {recebe && ` recebe ${pela ? 'pela' : 'pelo'}`}
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  minHeight: 32,
                  fontSize: recebe ? 16 : 14,
                  fontWeight: 600,
                }}
              >
                {recebe ? (
                  <>
                    <ProviderLogo provider={recebe.provider} size={22} />
                    {recebe.label}
                  </>
                ) : data.modulePayment ? (
                  'Nenhum gateway recebendo'
                ) : (
                  'Cobrança online desligada'
                )}
              </Box>
            </Box>
          </Impressora>
        )}
      </Header>
      <ChurchScopeBar
        escopo={escopo}
        oQueMuda="a própria conta de recebimento"
      />

      <PaymentProviders escopo={escopo} />
    </PageStyle>
  );
}

export { PaymentsSettings };
