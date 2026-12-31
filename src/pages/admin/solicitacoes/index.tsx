import { useEffect, useState } from 'react';
import { AllInbox, HowToReg } from '@mui/icons-material';

import { PageStyle } from '../../../components/pageStyle';
import { NavTabs } from '../../../components/navTabs';
import { Header } from '../../../components/header';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Buscando } from '../../../components/loading/buscando';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import {
  usePapelNasSolicitacoes,
  useSolicitacoesDaIgreja,
} from '../../../features/solicitacoes/api';
import { ETAPAS } from '../../../features/solicitacoes/constants';
import { ListaDaIgreja } from '../../../features/solicitacoes/components/listaDaIgreja';
import { ModalDaSolicitacao } from '../../../features/solicitacoes/components/modalDaSolicitacao';
import { FiltrosDaIgreja } from '../../../features/solicitacoes/types';

/**
 * O que os membros pedem à igreja (módulo Solicitações). O painel dela vê
 * tudo, filtra pela etapa do trâmite (`ETAPAS`) e abre cada uma para ler
 * inteira, decidir (pastor e tesouraria) e responder.
 *
 * A lista vem paginada da API, já filtrada pela aba e pelo ministério, com a
 * contagem de cada aba.
 */
function SolicitacoesAdmin() {
  // a tesouraria da igreja também responde as solicitações
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;
  const [aba, setAba] = useState('todas');
  const [filtros, setFiltros] = useState<Omit<FiltrosDaIgreja, 'etapa'>>({
    ordem: 'desc',
    page: 1,
    limit: 25,
  });
  const mudarFiltros = (mudou: Partial<FiltrosDaIgreja>) =>
    setFiltros((atual) => ({ ...atual, ...mudou }));
  // só o id: a solicitação aberta sai da lista, e o refetch traz para a
  // janela a decisão que alguém deu enquanto ela estava aberta
  const [abertaId, setAbertaId] = useState<string | null>(null);

  // o papel é da igreja, não da solicitação: busca uma vez aqui, e a janela
  // já abre sabendo se a pessoa decide
  const { data: papel } = usePapelNasSolicitacoes(churchId);
  // a vez de quem está logado (pastor ou tesouraria): o que ele precisa
  // decidir. Trocou para uma igreja em que não decide: a aba some
  const lado = papel?.lado ?? null;
  const abaAtual = aba === 'sua-vez' && !lado ? 'todas' : aba;

  // outra igreja: volta para a primeira página
  useEffect(() => mudarFiltros({ page: 1 }), [churchId]);

  const { data, isError, isFetching, refetch } = useSolicitacoesDaIgreja(
    churchId,
    {
      ...filtros,
      ...(abaAtual !== 'todas' && { etapa: abaAtual }),
    }
  );
  const carregando = isFetching && !data;
  // enquanto carrega, a aba fica sem número em vez de dizer zero
  const contagem = (valor: string) =>
    data ? (data.contagens[valor] ?? 0) : undefined;
  const aberta = data?.items.find((s) => s.id === abertaId) ?? null;

  return (
    <PageStyle>
      <Header
        title="Solicitações"
        modulo="solicitacoes"
        description="O que os ministérios pedem à igreja"
        lugarDaMarcaDagua={{ left: 460 }}
        resumo={
          churchId &&
          carregando && <Buscando>Buscando as solicitações</Buscando>
        }
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="as solicitações" />
      </Header>

      {!churchId ? (
        <EstadoVazio
          modulo="solicitacoes"
          titulo={
            escopo.semIgreja
              ? 'Você não é admin nem tesouraria de nenhuma igreja'
              : 'Escolha a igreja'
          }
        >
          {escopo.semIgreja
            ? 'As solicitações são por igreja, e quem decide é o pastor e a tesouraria dela.'
            : 'Escolha no topo da página de qual igreja são as solicitações: cada igreja recebe as dos seus membros.'}
        </EstadoVazio>
      ) : (
        <>
          <ListaDaIgreja
            abas={
              <NavTabs
                value={abaAtual}
                onChange={(valor) => {
                  setAba(valor);
                  mudarFiltros({ page: 1 });
                }}
                sx={{
                  '& .MuiTab-root': { px: { xs: 1.5, lg: 1.25 }, gap: 0.75 },
                  '& .MuiTab-iconWrapper': { m: 0, fontSize: 18 },
                  // onde não cabe tudo, só o nome e o número
                  '@media (max-width: 1535.95px)': {
                    '& .MuiTab-iconWrapper': { display: 'none' },
                  },
                  '& .MuiTabs-scrollButtons.Mui-disabled': { display: 'none' },
                }}
                options={[
                  {
                    value: 'todas',
                    label: 'Todas',
                    icon: <AllInbox />,
                    contagem: contagem('todas'),
                  },
                  // só para quem decide: o admin que acompanha não tem vez
                  ...(lado
                    ? [
                        {
                          value: 'sua-vez',
                          label: 'Sua vez',
                          icon: <HowToReg />,
                          contagem: contagem('sua-vez'),
                        },
                      ]
                    : []),
                  ...ETAPAS.map(({ valor, rotulo, Icone }) => ({
                    value: valor,
                    label: rotulo,
                    icon: <Icone />,
                    contagem: contagem(valor),
                  })),
                ]}
              />
            }
            solicitacoes={data?.items ?? []}
            total={data?.total ?? 0}
            carregando={carregando}
            erro={isError}
            onTentar={refetch}
            filtros={filtros}
            onFiltros={mudarFiltros}
            onAbrir={(s) => setAbertaId(s.id)}
          />
          <ModalDaSolicitacao
            churchId={churchId}
            solicitacao={aberta}
            papel={papel}
            onClose={() => setAbertaId(null)}
          />
        </>
      )}
    </PageStyle>
  );
}

export { SolicitacoesAdmin };
