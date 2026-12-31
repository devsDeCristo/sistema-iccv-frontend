import { useMemo } from 'react';
import { useParams } from 'react-router-dom';

import { PageStyle } from '../../components/pageStyle';
import { Header } from '../../components/header';
import { EstadoVazio } from '../../components/estadoVazio';
import { Buscando } from '../../components/loading/buscando';
import { Voltar } from '../../features/admin/users/components/voltar';
import { getStoredUser } from '../../auth/session';
import {
  caminhoDaProposta,
  useMinhasPropostas,
} from '../../features/oportunidades/api';
import { CandidaturasCarregando } from '../../features/oportunidades/components/candidaturasCarregando';
import { PaginaDeCandidaturas } from '../../features/oportunidades/components/paginaDeCandidaturas';

/**
 * As candidaturas de uma vaga que a pessoa propôs, depois de aprovada. A API
 * só entrega os candidatos enquanto ela for membro da igreja da vaga.
 */
function CandidaturasDaProposta() {
  const { id } = useParams();
  const igreja = getStoredUser()?.memberChurch;
  const podeVer = !!igreja?.modulos?.includes('OPPORTUNITIES');
  const { data: propostas, isLoading } = useMinhasPropostas(podeVer);
  const vaga = useMemo(
    () => propostas?.find((p) => p.id === id && p.status === 'APPROVED'),
    [propostas, id]
  );

  return (
    <PageStyle>
      <Header
        title="Candidaturas"
        modulo="oportunidades"
        description={
          vaga ? [vaga.title, vaga.company].join(' · ') : 'Sua vaga proposta'
        }
        resumo={isLoading && <Buscando>Buscando as candidaturas</Buscando>}
        lugarDaMarcaDagua={{ left: 460 }}
        acimaDoTitulo={
          <Voltar semHistorico="/oportunidades?aba=propostas">
            Minhas propostas
          </Voltar>
        }
      />
      {!podeVer ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo="As oportunidades são só para os membros da igreja"
        />
      ) : isLoading ? (
        <CandidaturasCarregando />
      ) : !vaga ? (
        <EstadoVazio
          modulo="oportunidades"
          titulo="Os candidatos aparecem aqui depois que o admin aprova a proposta"
        />
      ) : (
        <PaginaDeCandidaturas
          vaga={vaga}
          caminho={caminhoDaProposta(vaga.id)}
        />
      )}
    </PageStyle>
  );
}

export { CandidaturasDaProposta };
