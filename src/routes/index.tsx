import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
} from 'react-router-dom';
import { RoutesLogin } from '../pages/login/routes';
import { TemaDoModulo } from '../components/temaDoModulo';

import { RoutesHomeAdmin } from '../pages/admin/home/routes';
import { sairLoader } from '../auth/functions/sairLoader';
import { RoutesUsersAdmin } from '../pages/admin/users/routes';
import { RoutesUsers } from '../pages/users/routes';
import { RoutesEventsAdmin } from '../pages/admin/events/routes';
import { RoutesNewsAdmin } from '../pages/admin/news/routes';
import { RoutesTesourariaAdmin } from '../pages/admin/tesouraria/routes';
import { RoutesMembrosAdmin } from '../pages/admin/membros/routes';
import { RoutesSolicitacoesAdmin } from '../pages/admin/solicitacoes/routes';
import { RoutesSolicitacoes } from '../pages/solicitacoes/routes';
import { RoutesOportunidadesAdmin } from '../pages/admin/oportunidades/routes';
import { RoutesOportunidades } from '../pages/oportunidades/routes';
import { RoutesAcessoAdmin } from '../pages/admin/acesso/routes';
import { RoutesChurchesAdmin } from '../pages/admin/churches/routes';
import { authLoader, authLoaderOpcional } from '../auth/functions/authLoader';
import { RoutesEvents, RoutesEventoPublico } from '../pages/events/routes';
import { authLoaderAdmin } from '../auth/functions/authLoaderAdmin';
import { Layout, LayoutOpcional } from '../pages/layout';
import { UserProvider } from '../contexts/userContext';
import { RoutesMyRegisters } from '../pages/myRegisters/routers';
import { RoutesSettings } from '../pages/settings/routes';
import { sobDemanda } from '../utils/sobDemanda';
import { ErroNaTela } from '../components/erroNaTela';

const RegisterUser = sobDemanda(
  () => import('../pages/users/register'),
  'RegisterUser'
);
const Terms = sobDemanda(() => import('../pages/terms'), 'Terms');
const VerificarCertificado = sobDemanda(
  () => import('../pages/certificado'),
  'VerificarCertificado'
);
const Profile = sobDemanda(() => import('../pages/profile'), 'Profile');

const routers = (): ReturnType<typeof createBrowserRouter> => {
  return createBrowserRouter(
    createRoutesFromElements(
      <Route errorElement={<ErroNaTela />}>
        <Route path="*" element={<Navigate replace to="/login" />} />
        {RoutesLogin()}
        <Route path="/sair" loader={sairLoader} />
        <Route path="/usuario/cadastrar" element={<RegisterUser />} />
        {/* pública: o link sai do login e do cadastro, antes de haver conta */}
        <Route path="/termos" element={<Terms />} />
        {/* pública: o QR do certificado abre aqui, para quem for conferir */}
        <Route path="/certificado/:codigo" element={<VerificarCertificado />} />

        <Route
          loader={authLoaderAdmin}
          shouldRevalidate={({ currentUrl, nextUrl }) => {
            return currentUrl.pathname !== nextUrl.pathname;
          }}
          element={
            <UserProvider>
              <Layout isAdmin={true} />
            </UserProvider>
          }
        >
          {RoutesHomeAdmin()}
          {RoutesUsersAdmin()}
          {RoutesChurchesAdmin()}
          {RoutesEventsAdmin()}
          {RoutesNewsAdmin()}
          {RoutesTesourariaAdmin()}
          {RoutesMembrosAdmin()}
          {RoutesSolicitacoesAdmin()}
          {RoutesOportunidadesAdmin()}
          {RoutesAcessoAdmin()}
        </Route>
        {/*
          Configurações do sistema: mesma proteção da área administrativa, mas
          com régua lateral própria — entra pelo avatar da barra do topo.
        */}
        <Route
          loader={authLoaderAdmin}
          shouldRevalidate={({ currentUrl, nextUrl }) => {
            return currentUrl.pathname !== nextUrl.pathname;
          }}
          element={
            <UserProvider>
              <Layout isAdmin area="configuracoes" />
            </UserProvider>
          }
        >
          {RoutesSettings()}
        </Route>

        <Route
          loader={authLoader}
          shouldRevalidate={({ currentUrl, nextUrl }) => {
            return currentUrl.pathname !== nextUrl.pathname;
          }}
          element={
            <UserProvider>
              <Layout isAdmin={false} />
            </UserProvider>
          }
        >
          {RoutesUsers()}
          {RoutesEvents()}
          {RoutesMyRegisters()}
          {RoutesSolicitacoes()}
          {RoutesOportunidades()}
          {/* perfil de quem está logado — admin e usuário entram pelo mesmo menu */}
          <Route element={<TemaDoModulo modulo="perfil" />}>
            <Route path="/perfil" element={<Profile />} />
          </Route>
        </Route>

        {/* abre sem login: a sessão, se houver, só decide o layout */}
        <Route
          // a página do evento lê daqui se quem abriu está logado
          id="sessao-opcional"
          loader={authLoaderOpcional}
          /**
           * Também na ida para a mesma URL: o login pelo modal devolve a
           * pessoa a esta mesma página, e sem revalidar ela seguia como
           * visitante — só entrava no segundo login, que já caía na home.
           */
          shouldRevalidate={({
            currentUrl,
            nextUrl,
            defaultShouldRevalidate,
          }) => {
            return (
              currentUrl.pathname !== nextUrl.pathname ||
              (defaultShouldRevalidate && currentUrl.href === nextUrl.href)
            );
          }}
          element={<LayoutOpcional />}
        >
          {RoutesEventoPublico()}
        </Route>
      </Route>
    )
  );
};

export default routers;
