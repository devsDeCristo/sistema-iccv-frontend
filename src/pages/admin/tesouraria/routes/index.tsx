import { Navigate, Route } from 'react-router-dom';
import { RequireRole } from '../../../../components/requireRole';
import { ADMIN_AREA_ROLES } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { TemaDoModulo } from '../../../../components/temaDoModulo';
import { sobDemanda } from '../../../../utils/sobDemanda';

const Conciliacao = sobDemanda(() => import('../conciliacao'), 'Conciliacao');
const Dizimistas = sobDemanda(() => import('../dizimistas'), 'Dizimistas');
const Lancamentos = sobDemanda(() => import('../lancamentos'), 'Lancamentos');
const Caixa = sobDemanda(() => import('../caixa'), 'Caixa');
const Categorias = sobDemanda(() => import('../categorias'), 'Categorias');
const Contas = sobDemanda(() => import('../contas'), 'Contas');
const TesourariaDeEventos = sobDemanda(
  () => import('../eventos'),
  'TesourariaDeEventos'
);
const TesourariaDoEvento = sobDemanda(
  () => import('../eventos/tesouraria'),
  'TesourariaDoEvento'
);
const TesourariaDeCongregacoes = sobDemanda(
  () => import('../congregacoes'),
  'TesourariaDeCongregacoes'
);
const TesourariaDaCongregacao = sobDemanda(
  () => import('../congregacoes/tesouraria'),
  'TesourariaDaCongregacao'
);
const NaoAlocados = sobDemanda(() => import('../naoAlocados'), 'NaoAlocados');

/**
 * A tesouraria da igreja (o módulo de tesouraria): a administrativa, com
 * Lançamentos (a principal), Caixa, Dízimos e as outras em abas, a de cada evento e a de cada
 * congregação. Admin e tesouraria da igreja: `ADMIN_AREA_ROLES`. A de
 * eventos aceita também o tesoureiro(a) completo de um evento, que vê só os
 * dele; congregações é só da igreja.
 */
/** O grupo abre na Administrativa; o tesoureiro(a) de evento, em Eventos */
function EntradaDaTesouraria() {
  const { soTesoureiroDeEvento } = useRole();
  return (
    <Navigate
      replace
      to={
        soTesoureiroDeEvento
          ? '/admin/tesouraria/eventos'
          : '/admin/tesouraria/administrativa'
      }
    />
  );
}

function RoutesTesourariaAdmin() {
  const comPerfil = (tela: JSX.Element) => (
    <RequireRole allowedRoles={ADMIN_AREA_ROLES} modulo="TREASURY">
      {tela}
    </RequireRole>
  );
  const comTesoureiroCompleto = (tela: JSX.Element) => (
    <RequireRole
      allowedRoles={ADMIN_AREA_ROLES}
      modulo="TREASURY"
      aceitaTesoureiro="COMPLETO"
    >
      {tela}
    </RequireRole>
  );

  return (
    <Route element={<TemaDoModulo modulo="tesouraria" />}>
      {/* os grupos e as tesourarias abrem na primeira aba */}
      <Route path="/admin/tesouraria" element={<EntradaDaTesouraria />} />
      <Route
        path="/admin/tesouraria/administrativa"
        element={
          <Navigate replace to="/admin/tesouraria/administrativa/lancamentos" />
        }
      />
      <Route
        path="/admin/tesouraria/administrativa/conciliacao"
        element={comPerfil(<Conciliacao />)}
      />
      <Route
        path="/admin/tesouraria/administrativa/dizimos"
        element={comPerfil(<Dizimistas />)}
      />
      <Route
        path="/admin/tesouraria/administrativa/lancamentos"
        element={comPerfil(<Lancamentos />)}
      />
      <Route
        path="/admin/tesouraria/administrativa/caixa"
        element={comPerfil(<Caixa />)}
      />
      <Route
        path="/admin/tesouraria/administrativa/categorias"
        element={comPerfil(<Categorias />)}
      />
      <Route
        path="/admin/tesouraria/administrativa/contas"
        element={comPerfil(<Contas />)}
      />

      {/* tesourarias de evento — ver `features/admin/tesouraria/eventosECongregacoes` */}
      <Route
        path="/admin/tesouraria/eventos"
        element={comTesoureiroCompleto(<TesourariaDeEventos />)}
      />
      {/* o caminho fixo ganha do `:id` no roteador */}
      <Route
        path="/admin/tesouraria/eventos/nao-alocados"
        element={comPerfil(<NaoAlocados tipo="EVENT" />)}
      />
      <Route
        path="/admin/tesouraria/eventos/:id"
        element={<Navigate replace to="conciliacao" />}
      />
      <Route
        path="/admin/tesouraria/eventos/:id/:aba"
        element={comTesoureiroCompleto(<TesourariaDoEvento />)}
      />

      {/* tesourarias de congregação — ver docs/tesouraria-congregacoes.md */}
      <Route
        path="/admin/tesouraria/congregacoes"
        element={comPerfil(<TesourariaDeCongregacoes />)}
      />
      <Route
        path="/admin/tesouraria/congregacoes/nao-alocados"
        element={comPerfil(<NaoAlocados tipo="CONGREGATION" />)}
      />
      <Route
        path="/admin/tesouraria/congregacoes/:id"
        element={<Navigate replace to="conciliacao" />}
      />
      <Route
        path="/admin/tesouraria/congregacoes/:id/:aba"
        element={comPerfil(<TesourariaDaCongregacao />)}
      />
    </Route>
  );
}

export { RoutesTesourariaAdmin };
