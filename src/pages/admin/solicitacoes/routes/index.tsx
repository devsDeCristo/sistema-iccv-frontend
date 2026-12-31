import { Route } from 'react-router-dom';
import { RequireRole } from '../../../../components/requireRole';
import { ADMIN_AREA_ROLES } from '../../../../constants/roles';
import { TemaDoModulo } from '../../../../components/temaDoModulo';
import { sobDemanda } from '../../../../utils/sobDemanda';

const SolicitacoesAdmin = sobDemanda(() => import('..'), 'SolicitacoesAdmin');

/** Quem responde as solicitações é o admin ou a tesouraria da igreja */
function RoutesSolicitacoesAdmin() {
  return (
    <Route element={<TemaDoModulo modulo="solicitacoes" />}>
      <Route
        path="/admin/solicitacoes"
        element={
          <RequireRole allowedRoles={ADMIN_AREA_ROLES} modulo="REQUESTS">
            <SolicitacoesAdmin />
          </RequireRole>
        }
      />
    </Route>
  );
}

export { RoutesSolicitacoesAdmin };
