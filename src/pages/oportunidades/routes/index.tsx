import { Route } from 'react-router-dom';
import { TemaDoModulo } from '../../../components/temaDoModulo';
import { sobDemanda } from '../../../utils/sobDemanda';

const Oportunidades = sobDemanda(() => import('..'), 'Oportunidades');
const Candidatura = sobDemanda(() => import('../candidatura'), 'Candidatura');
const Proposta = sobDemanda(() => import('../proposta'), 'Proposta');
const CandidaturasDaProposta = sobDemanda(
  () => import('../candidaturasDaProposta'),
  'CandidaturasDaProposta'
);

/** As telas do membro, na área do participante */
function RoutesOportunidades() {
  return (
    <Route element={<TemaDoModulo modulo="oportunidades" />}>
      <Route path="/oportunidades" element={<Oportunidades />} />
      <Route path="/oportunidades/:id/candidatura" element={<Candidatura />} />
      {/* propor e editar a proposta pendente (a vaga só vai ao ar aprovada) */}
      <Route path="/oportunidades/propor" element={<Proposta />} />
      <Route path="/oportunidades/propostas/:id" element={<Proposta />} />
      <Route
        path="/oportunidades/propostas/:id/candidaturas"
        element={<CandidaturasDaProposta />}
      />
    </Route>
  );
}

export { RoutesOportunidades };
