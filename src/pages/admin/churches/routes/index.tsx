import { Route } from 'react-router-dom';
import { TemaDoModulo } from '../../../../components/temaDoModulo';
import { RequireRole } from '../../../../components/requireRole';
import {
  ADMIN_AREA_ROLES,
  SUPER_ADMIN_ROLES,
} from '../../../../constants/roles';
import { sobDemanda } from '../../../../utils/sobDemanda';

const Churches = sobDemanda(
  () => import('../../../../features/admin/churches'),
  'Churches'
);
const ChurchHome = sobDemanda(
  () => import('../../../../features/admin/churchHome'),
  'ChurchHome'
);
const Planos = sobDemanda(
  () => import('../../../../features/admin/planos'),
  'Planos'
);
const MeusPlanos = sobDemanda(
  () => import('../../../../features/admin/planos/meusPlanos'),
  'MeusPlanos'
);

/**
 * A igreja é o tenant: criar, renomear ou apagar uma delas mexe no recorte de
 * todos os painéis, então a tela é só de quem tem poder de super admin — o
 * backend recusa o restante em `/churches`.
 *
 * `SUPER_ADMIN_ROLES` e não `Role.SUPER_ADMIN`: o dev é super admin com outro
 * rótulo, e é o que o `@Roles` da API e o item da régua lateral já dizem. Só
 * esta linha ficou para trás, e o dev que clicasse em "Igrejas" no menu era
 * devolvido para o painel.
 *
 * `:churchId` é a home daquela igreja — a mesma página que o admin dela abre
 * ao entrar. Ela mora debaixo da lista porque é de lá que se chega nela: o
 * admin não passa por aqui, ele já cai na home da igreja dele em
 * `/admin/inicio`.
 */
function RoutesChurchesAdmin() {
  return (
    <>
      <Route path="/admin/igrejas">
        <Route element={<TemaDoModulo modulo="igrejas" />}>
          <Route
            index
            element={
              <RequireRole allowedRoles={SUPER_ADMIN_ROLES}>
                <Churches />
              </RequireRole>
            }
          />
        </Route>
        <Route
          path=":churchId"
          element={
            <RequireRole allowedRoles={SUPER_ADMIN_ROLES}>
              <ChurchHome />
            </RequireRole>
          }
        />
      </Route>
      <Route element={<TemaDoModulo modulo="planos" />}>
        {/* o plano da igreja e os outros, para comparar: de quem trabalha nela */}
        <Route
          path="/admin/meus-planos"
          element={
            <RequireRole allowedRoles={ADMIN_AREA_ROLES}>
              <MeusPlanos />
            </RequireRole>
          }
        />
        {/* os planos (o que cada igreja pode usar): também só do super admin */}
        <Route
          path="/admin/planos"
          element={
            <RequireRole allowedRoles={SUPER_ADMIN_ROLES}>
              <Planos />
            </RequireRole>
          }
        />
      </Route>
    </>
  );
}

export { RoutesChurchesAdmin };
