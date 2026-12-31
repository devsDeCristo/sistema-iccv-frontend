import { alpha, Alert, Box, Stack, Typography, useTheme } from '@mui/material';
import { SupportAgentOutlined } from '@mui/icons-material';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading';
import CustomChip from '../../../components/customChip';
import { ChurchScopeBar } from '../../settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../settings/shared/useIgrejaSelecionada';
import { PlanoVisivel, useGetPlanoDaIgreja } from './api';
import { CartaoDoPlano } from './components/cartaoDoPlano';
import { EsqueletoDosPlanos } from './components/esqueletoDosPlanos';
import { gradeDosPlanos } from './components/estilos';
import { PlanoDaIgreja } from './components/planoDaIgreja';
import { SeloDoPlano } from './components/seloDoPlano';

/**
 * "Meus planos": o plano da igreja, em destaque, e todos os planos lado a lado
 * para comparar. Para quem trabalha na igreja (admin e tesouraria); trocar de
 * plano é com quem administra o sistema.
 */
function MeusPlanos() {
  const theme = useTheme();
  const escopo = useIgrejaSelecionada(true);
  const { data, isLoading } = useGetPlanoDaIgreja(escopo.churchId);
  const atual = data?.atual ?? null;
  const buscando = isLoading || escopo.carregando;

  const cartao = (plano: PlanoVisivel, ordem: number) => {
    const eOAtual = plano.id === atual?.id;
    // o que este plano tem e o seu não: é o que faz alguém querer trocar
    const aMais = plano.modules.filter((m) => !atual?.modules.includes(m));
    return (
      <CartaoDoPlano
        key={plano.id}
        plano={plano}
        ordem={ordem}
        emUso={eOAtual}
        comCadeado
        // sem plano, tudo seria "a mais": o selo do cartão basta
        aMais={atual ? aMais : []}
        selo={
          eOAtual ? (
            <SeloDoPlano>Atual</SeloDoPlano>
          ) : (
            aMais.length > 0 && (
              <CustomChip
                size="small"
                customColor={theme.palette.chips.success}
                label={`+${aMais.length} ${aMais.length === 1 ? 'módulo' : 'módulos'}`}
                sx={{ flexShrink: 0 }}
              />
            )
          )
        }
      />
    );
  };

  return (
    <PageStyle>
      <Header
        title="Meus planos"
        description="O que a sua igreja usa no sistema"
        modulo="planos"
        resumo={
          buscando &&
          !escopo.precisaEscolher && <Buscando>Buscando planos…</Buscando>
        }
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="o plano" />
      </Header>

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja quer ver o plano.
        </Alert>
      ) : buscando ? (
        <EsqueletoDosPlanos />
      ) : (
        <Stack spacing={2}>
          {atual ? (
            <PlanoDaIgreja plano={atual} />
          ) : (
            <Alert severity="warning">
              <b>Sua igreja ainda não tem plano.</b> Por enquanto ela usa só o
              básico: Início e Membros. Os planos abaixo mostram o que cada um
              libera.
            </Alert>
          )}

          {!!data?.planos.length && (
            <Box component="section" aria-label="Compare os planos">
              <Typography component="h2" sx={{ fontSize: 18, fontWeight: 600 }}>
                Compare os planos
              </Typography>
              <Typography
                sx={{ mb: 1.5, fontSize: 14, color: 'text.secondary' }}
              >
                Do mais em conta ao mais completo.
              </Typography>
              <Box sx={gradeDosPlanos}>{data.planos.map(cartao)}</Box>
            </Box>
          )}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderRadius: 3,
              color: 'text.secondary',
              backgroundColor: alpha(theme.palette.text.primary, 0.05),
            }}
          >
            <SupportAgentOutlined fontSize="small" />
            <Typography sx={{ fontSize: 14, color: 'inherit' }}>
              Para mudar de plano, fale com quem administra o sistema.
            </Typography>
          </Box>
        </Stack>
      )}
    </PageStyle>
  );
}

export { MeusPlanos };
