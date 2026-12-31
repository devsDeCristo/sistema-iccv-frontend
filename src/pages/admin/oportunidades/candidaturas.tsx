import { useMemo } from 'react';
import { useParams } from 'react-router-dom';

import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Buscando } from '../../../components/loading/buscando';
import { Voltar } from '../../../features/admin/users/components/voltar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import {
  caminhoNoPainel,
  useOportunidadesDaIgreja,
} from '../../../features/oportunidades/api';
import { CandidaturasCarregando } from '../../../features/oportunidades/components/candidaturasCarregando';
import { PaginaDeCandidaturas } from '../../../features/oportunidades/components/paginaDeCandidaturas';

/** As candidaturas de uma vaga da igreja escolhida no painel */
function CandidaturasDaVaga() {
  const { id } = useParams();
  const { churchId } = useIgrejaSelecionada();
  const { data: vagas, isLoading } = useOportunidadesDaIgreja(churchId);
  const vaga = useMemo(() => vagas?.find((v) => v.id === id), [vagas, id]);

  return (
    <PageStyle>
      <Header
        title="Candidaturas"
        modulo="oportunidades"
        description={
          vaga ? [vaga.title, vaga.company].join(' · ') : 'Vaga da igreja'
        }
        resumo={isLoading && <Buscando>Buscando as candidaturas</Buscando>}
        lugarDaMarcaDagua={{ left: 460 }}
        acimaDoTitulo={
          <Voltar semHistorico="/admin/oportunidades">Oportunidades</Voltar>
        }
      />
      {isLoading ? (
        <CandidaturasCarregando />
      ) : !churchId || !vaga ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo="Vaga não encontrada na igreja escolhida"
        />
      ) : (
        <PaginaDeCandidaturas
          vaga={vaga}
          caminho={caminhoNoPainel(churchId, vaga.id)}
        />
      )}
    </PageStyle>
  );
}

export { CandidaturasDaVaga };
