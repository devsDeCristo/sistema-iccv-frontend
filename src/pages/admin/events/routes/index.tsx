import { Route } from 'react-router-dom';
import { Events } from '..';
import { Register } from '../register';
import { Details } from '../details';
import { Edit } from '../edit';
import {
  RequireEventRole,
  RequireRole,
} from '../../../../components/requireRole';
import { ADMIN_AREA_ROLES, ADMIN_ROLES } from '../../../../constants/roles';
import { Checkin } from '../../checkin';
import { Quadrante } from '../quadrante';
import { AbrindoEvento } from '../../../../features/admin/events/components/cadastro/abrindoEvento';
import { TemaDoModulo } from '../../../../components/temaDoModulo';

function RoutesEventsAdmin() {
  return (
    <Route element={<TemaDoModulo modulo="eventos" />}>
      {/* Eventos é módulo do plano: fora dele, a tela diz isso */}
      <Route
        path="/admin/eventos"
        element={
          <RequireRole
            allowedRoles={ADMIN_AREA_ROLES}
            modulo="EVENTS"
            aceitaTesoureiro="BASICO"
            aceitaAdminDeEvento
          >
            <Events />
          </RequireRole>
        }
      />
      {/* criar é de quem administra alguma igreja; editar depende da igreja
          do evento, então tem guarda própria */}
      <Route
        path="/admin/eventos/cadastro"
        element={
          <RequireRole allowedRoles={ADMIN_ROLES} modulo="EVENTS">
            <Register />
          </RequireRole>
        }
      />
      <Route
        path="/admin/eventos/:id/editar"
        element={
          <RequireEventRole carregando={<AbrindoEvento />}>
            <Edit />
          </RequireEventRole>
        }
      />
      <Route
        path="/admin/eventos/:id/detalhes/:subPage"
        element={
          <RequireRole
            allowedRoles={ADMIN_AREA_ROLES}
            modulo="EVENTS"
            aceitaTesoureiro="BASICO"
            aceitaAdminDeEvento
          >
            <Details />
          </RequireRole>
        }
      />
      {/* o check-in é de quem administra a igreja do evento: a tesouraria não
          opera, e admin de outra igreja também não */}
      <Route
        path="/admin/eventos/:id/checkin"
        element={
          <RequireEventRole>
            <Checkin />
          </RequireEventRole>
        }
      />
      {/* o quadrante lê as equipes do evento: mesma permissão da aba Equipes */}
      <Route
        path="/admin/eventos/:id/quadrante"
        element={
          <RequireEventRole>
            <Quadrante />
          </RequireEventRole>
        }
      />
    </Route>
  );
}

export { RoutesEventsAdmin };
