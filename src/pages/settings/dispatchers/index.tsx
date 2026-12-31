import { Alert, Stack } from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { useGetWhatsappStatus } from '../../../features/settings/whatsapp/api/getWhatsappStatus';
import { BalaoDoNumero } from '../../../features/settings/whatsapp/components/balaoDoNumero';
import { WhatsappConnection } from '../../../features/settings/whatsapp/components/whatsappConnection';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';

/**
 * O canal de WhatsApp da igreja.
 *
 * O número é por igreja: cada uma pareia o seu e a notícia sai pelo telefone de
 * quem publicou. Era um só para o sistema inteiro, e por isso a tela era do
 * super admin — parear ou desconectar atingia o aviso de todas. Agora quem
 * administra a igreja mexe na dela e não alcança ninguém.
 *
 * Isto já foi uma aba dentro de "Disparadores". Virou tela própria, listada na
 * régua como filha do grupo: aba esconde o que está atrás dela — quem abria
 * "Disparadores" via WhatsApp e não tinha como saber que era uma escolha entre
 * canais —, e não tem endereço próprio para favoritar ou mandar para alguém.
 * O segundo canal entra como outro arquivo ao lado deste, sem remexer aqui.
 */
function DispatcherWhatsapp() {
  const escopo = useIgrejaSelecionada(false);

  const { data: conexao } = useGetWhatsappStatus(escopo.churchId);
  const igreja =
    escopo.igrejas.find(({ id }) => id === escopo.churchId)?.name ?? '';

  return (
    <PageStyle>
      <Header
        title="WhatsApp"
        description="O número que avisa os inscritos desta igreja"
        modulo="configuracoes"
        lugarDaMarcaDagua={{ left: 430 }}
      >
        {igreja && conexao && (
          <BalaoDoNumero igreja={igreja} conexao={conexao} />
        )}
      </Header>
      <ChurchScopeBar escopo={escopo} oQueMuda="o próprio número de disparo" />

      <Stack spacing={2.5}>
        {escopo.precisaEscolher ? (
          <Alert severity="info">
            Escolha no topo da página qual igreja você quer configurar: cada
            igreja tem o próprio número de disparo.
          </Alert>
        ) : escopo.semIgreja ? (
          <Alert severity="info">
            Você não administra nenhuma igreja. O número de disparo é
            configurado por igreja, por quem administra ela.
          </Alert>
        ) : (
          escopo.churchId && (
            // `key` remonta o painel ao trocar de igreja: sem isso o QR, o código
            // e o número digitado para a anterior ficariam na tela da nova
            <WhatsappConnection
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

export { DispatcherWhatsapp };
