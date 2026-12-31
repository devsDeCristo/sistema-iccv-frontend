import { Alert, Box, Stack } from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import { useGetPluggy } from '../../../features/settings/integrations/api';
import { situacaoDaPluggy } from '../../../features/settings/integrations/situacaoDaPluggy';
import { PluggyIntegrationCard } from '../../../features/settings/integrations/pluggyIntegration';

/**
 * Integrações da igreja com serviços de fora. Hoje só a Pluggy, que dá ao
 * tesouraria acesso aos bancos da igreja; a próxima entra como outro card aqui.
 */
function IntegrationsSettings() {
  // a tesouraria também configura: a Pluggy alimenta o módulo dela
  const escopo = useIgrejaSelecionada(true);

  const { data: pluggy } = useGetPluggy(escopo.churchId);
  const igreja =
    escopo.igrejas.find(({ id }) => id === escopo.churchId)?.name ?? '';
  const situacao = situacaoDaPluggy(pluggy);

  return (
    <PageStyle>
      <Header
        title="Integrações"
        description="Serviços externos ligados a cada igreja"
        modulo="configuracoes"
        lugarDaMarcaDagua={{ left: 470 }}
      >
        {/* a etiqueta do livro da tesouraria */}
        {igreja && pluggy && (
          <Box
            sx={{
              display: { xs: 'none', sm: 'block' },
              minWidth: 224,
              p: '12px 20px 12px 34px',
              borderRadius: '4px 12px 12px 4px',
              fontSize: 14,
              fontWeight: 600,
              lineHeight: '21px',
              color: '#2b2630',
              background: `linear-gradient(90deg, ${
                situacao.estado === 'ligada' ? '#7a4a12' : '#8a8590'
              } 10px, transparent 10px 22px, #c44a3c66 22px 23px, transparent 23px), repeating-linear-gradient(#fffaf0 0 20px, #e6dcc8 20px 21px)`,
              boxShadow: '0 8px 20px -12px rgb(30 20 40 / .5)',
              '& > span': { display: 'block', fontSize: 12, fontWeight: 400 },
            }}
          >
            <span>{igreja}</span>
            {situacao.resumo}
          </Box>
        )}
      </Header>
      <ChurchScopeBar escopo={escopo} oQueMuda="as próprias integrações" />

      <Stack spacing={2.5}>
        {escopo.precisaEscolher ? (
          <Alert severity="info">
            Escolha no topo da página qual igreja você quer configurar: cada
            igreja tem as próprias integrações.
          </Alert>
        ) : escopo.semIgreja ? (
          <Alert severity="info">
            Você não é admin nem tesouraria de nenhuma igreja. As integrações
            são configuradas por igreja.
          </Alert>
        ) : (
          escopo.churchId && (
            <PluggyIntegrationCard
              key={escopo.churchId}
              churchId={escopo.churchId}
              igreja={igreja}
            />
          )
        )}
      </Stack>
    </PageStyle>
  );
}

export { IntegrationsSettings };
