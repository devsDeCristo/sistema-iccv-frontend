import { Navigate, Route } from 'react-router-dom';
import { RequireRole } from '../../../../components/requireRole';
import { Role, SUPER_ADMIN_ROLES } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { TemaDoModulo } from '../../../../components/temaDoModulo';
import type { AbaDoAcesso } from '..';
import { sobDemanda } from '../../../../utils/sobDemanda';

const ControleDeAcesso = sobDemanda(() => import('..'), 'ControleDeAcesso');

/** A entrada do menu: o dev começa nas sessões; o super admin só tem Atividades */
function EntradaDoAcesso() {
  const { isDev } = useRole();
  return (
    <Navigate
      replace
      to={isDev ? '/admin/acesso/sessoes' : '/admin/acesso/atividades'}
    />
  );
}

/**
 * Sessões, alertas e logins são só do dev: IP, aparelho e por onde cada
 * pessoa andou são investigação de segurança. Atividades é de dev e super
 * admin (o antes e o depois de qualquer tabela, de todas as igrejas). A API
 * confere o mesmo.
 */
const ABAS: { aba: AbaDoAcesso; perfis: Role[] }[] = [
  { aba: 'sessoes', perfis: [Role.DEV] },
  { aba: 'alertas', perfis: [Role.DEV] },
  { aba: 'logins', perfis: [Role.DEV] },
  { aba: 'atividades', perfis: SUPER_ADMIN_ROLES },
];

/** Endereços de antes da unificação (30/11/2026), para favoritos e links antigos */
const ANTIGOS: [string, AbaDoAcesso][] = [
  ['/admin/sessoes', 'sessoes'],
  ['/admin/sessoes/alertas', 'alertas'],
  ['/admin/logins', 'logins'],
  ['/admin/atividades', 'atividades'],
];

function RoutesAcessoAdmin() {
  return (
    <Route element={<TemaDoModulo modulo="acesso" />}>
      <Route
        path="/admin/acesso"
        element={
          <RequireRole allowedRoles={SUPER_ADMIN_ROLES}>
            <EntradaDoAcesso />
          </RequireRole>
        }
      />
      {ABAS.map(({ aba, perfis }) => (
        <Route
          key={aba}
          path={`/admin/acesso/${aba}`}
          element={
            <RequireRole allowedRoles={perfis}>
              <ControleDeAcesso aba={aba} />
            </RequireRole>
          }
        />
      ))}
      {ANTIGOS.map(([antigo, aba]) => (
        <Route
          key={antigo}
          path={antigo}
          element={<Navigate replace to={`/admin/acesso/${aba}`} />}
        />
      ))}
    </Route>
  );
}

export { RoutesAcessoAdmin };
