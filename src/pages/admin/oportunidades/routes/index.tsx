import { Route } from 'react-router-dom';
import { RequireRole } from '../../../../components/requireRole';
import { ADMIN_ROLES } from '../../../../constants/roles';
import { TemaDoModulo } from '../../../../components/temaDoModulo';
import { sobDemanda } from '../../../../utils/sobDemanda';

const OportunidadesAdmin = sobDemanda(() => import('..'), 'OportunidadesAdmin');
const EditarOportunidade = sobDemanda(
  () => import('../editar'),
  'EditarOportunidade'
);
const CandidaturasDaVaga = sobDemanda(
  () => import('../candidaturas'),
  'CandidaturasDaVaga'
);

const doAdmin = (tela: JSX.Element) => (
  <RequireRole allowedRoles={ADMIN_ROLES} modulo="OPPORTUNITIES">
    {tela}
  </RequireRole>
);

/** Publicar vaga é do admin da igreja; a tesouraria não entra */
function RoutesOportunidadesAdmin() {
  return (
    <Route element={<TemaDoModulo modulo="oportunidades" />}>
      <Route
        path="/admin/oportunidades"
        element={doAdmin(<OportunidadesAdmin />)}
      />
      <Route
        path="/admin/oportunidades/nova"
        element={doAdmin(<EditarOportunidade />)}
      />
      <Route
        path="/admin/oportunidades/:id/candidaturas"
        element={doAdmin(<CandidaturasDaVaga />)}
      />
      <Route
        path="/admin/oportunidades/:id"
        element={doAdmin(<EditarOportunidade />)}
      />
    </Route>
  );
}

export { RoutesOportunidadesAdmin };
