import { AxiosError } from 'axios';
import { User } from '../types/user';
import { queryClient } from '../config/lib/react-query/query-client';
import { desconectarPresenca } from '../config/lib/presenca';

/**
 * Fim de sessão em um só lugar. O interceptor do axios, os loaders de rota e o
 * botão "Sair" precisam limpar as mesmas chaves e mandar para o mesmo destino —
 * antes cada um fazia do seu jeito, e o `localStorage.clear()` do logout
 * levava embora até o tema escolhido.
 */

/** só o que é da sessão: `theme` é preferência do aparelho e sobrevive ao logout */
// `pagamentoEmAndamento`: a espera do pagamento na página do evento (ver
// `resultadoDoPagamento`); quem entra depois no mesmo computador não a herda
const SESSION_KEYS = ['access_token', 'user', 'cpf', 'pagamentoEmAndamento'];

/** O que o login guarda só para pré-preencher o cadastro, nesta aba */
const CHAVES_DO_CADASTRO = ['cadastro:cpf', 'cadastro:email', 'cadastro:nome'];

const REDIRECT_KEY = 'post_login_redirect';
const EXPIRED_KEY = 'session_expired';
const BLOQUEADA_KEY = 'conta_bloqueada';
const ENCERRADA_KEY = 'sessao_encerrada';

/** telas de quem não está logado: não são destino de volta depois do login */
const PUBLIC_PATHS = ['/login', '/usuario/cadastrar'];

/** rotas que só existem para quem entra no painel administrativo */
const ADMIN_PATHS = ['/admin', '/configuracoes'];

function isPublicPath(path: string) {
  return PUBLIC_PATHS.some((publicPath) => path.startsWith(publicPath));
}

export function isAdminPath(path: string) {
  return ADMIN_PATHS.some((adminPath) => path.startsWith(adminPath));
}

export function getStoredUser(): User | null {
  const storedUser = localStorage.getItem('user');

  try {
    return storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    console.error('Erro ao parsear o JSON do usuário:', error);
    return null;
  }
}

/**
 * O que a sessão guarda do usuário: só o que as telas leem dela. Identidade,
 * nome, e-mail e foto para a barra do topo, e os vínculos que decidem o que a
 * pessoa vê.
 *
 * O login, o cadastro e o `/auth/validate` devolvem o cadastro inteiro (CPF,
 * nascimento, celular, saúde, contato de emergência, endereço), e o
 * `localStorage` fica legível por qualquer script da página e por quem usar o
 * aparelho. Campo novo só entra aqui quando uma tela precisar lê-lo da sessão.
 * O resto se busca na API (`/users/me`).
 */
const CAMPOS_DA_SESSAO = [
  'id',
  'fullName',
  'email',
  'profilePhotoUrl',
  'role',
  'churchRoles',
  'eventTreasurers',
  'eventAdmins',
  'memberChurch',
] as const;

function soDaSessao(user: Partial<User>): Partial<User> {
  return Object.fromEntries(
    CAMPOS_DA_SESSAO.filter((campo) => campo in user).map((campo) => [
      campo,
      user[campo],
    ])
  );
}

/**
 * Grava o perfil da sessão. Os loaders de rota chamam isto com a resposta do
 * `/auth/validate`: é o que mantém `role` e `churchRoles` em dia sem obrigar a
 * pessoa a sair e entrar de novo quando o vínculo dela muda.
 *
 * Toda gravação passa pelo recorte, inclusive a do que já estava guardado:
 * a sessão gravada antes do recorte se limpa na primeira navegação.
 */
export function setStoredUser(user: Partial<User> | null) {
  if (!user) return;

  // mescla em vez de substituir: o `/auth/validate` não traz tudo o que o
  // login guardou, e trocar o objeto inteiro apagaria esses campos
  const atual = getStoredUser() ?? {};

  localStorage.setItem(
    'user',
    JSON.stringify(soDaSessao({ ...atual, ...user }))
  );
  // o CPF que o login guardava para pré-preencher o cadastro (versão antiga)
  localStorage.removeItem('cpf');
}

/**
 * Abre a sessão de quem acabou de entrar (login, Google ou cadastro). Troca o
 * usuário guardado em vez de mesclar: no mesmo aparelho, o que sobrou de
 * outra conta não pode passar para a nova.
 */
export function iniciarSessao(accessToken: string, user: Partial<User>) {
  CHAVES_DO_CADASTRO.forEach((key) => sessionStorage.removeItem(key));
  // o motivo da queda da sessão anterior não é desta: guardado, o login o
  // mostraria quando a pessoa saísse por conta própria
  [EXPIRED_KEY, BLOQUEADA_KEY, ENCERRADA_KEY].forEach((key) =>
    sessionStorage.removeItem(key)
  );
  // nada do que a conta anterior abriu nesta aba fica no cache
  queryClient.clear();
  localStorage.setItem('access_token', accessToken);
  localStorage.removeItem('user');
  setStoredUser(user);
}

export function hasSession() {
  return !!localStorage.getItem('access_token');
}

export function clearSession() {
  // a aba deixa de contar como online junto com a sessão local
  desconectarPresenca();
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
  CHAVES_DO_CADASTRO.forEach((key) => sessionStorage.removeItem(key));
  // O "Sair" não recarrega a página: sem isto, quem entrasse em seguida na
  // mesma aba via por um instante (ou de vez, se o refetch falhasse) os dados
  // que a pessoa anterior tinha aberto — inscritos, usuários, pagamentos.
  queryClient.clear();
}

/**
 * 401 e 403 são resposta do servidor sobre a sessão. Falha de rede e 5xx não
 * dizem nada sobre o token — tratar as duas coisas igual era o que derrubava a
 * sessão de quem só tinha pegado o backend fora do ar.
 */
export function isAuthError(error: unknown) {
  const status = (error as AxiosError)?.response?.status;

  return status === 401 || status === 403;
}

/** guarda onde a pessoa estava para o login devolvê-la ao mesmo lugar */
export function rememberRoute(route: string) {
  if (!route || isPublicPath(route)) return;

  sessionStorage.setItem(REDIRECT_KEY, route);
}

/** lê e consome a rota guardada: ela só vale para o próximo login */
export function takeRememberedRoute(): string | null {
  const route = sessionStorage.getItem(REDIRECT_KEY);
  sessionStorage.removeItem(REDIRECT_KEY);

  if (!route || isPublicPath(route)) return null;

  return route;
}

/**
 * A página do evento de onde a pessoa saiu para entrar ou se cadastrar: a
 * página pública guarda a inscrição dele (`/eventos/:id/inscricao`, com ou
 * sem o `?ingresso=` escolhido). Lê sem consumir — quem consome é o login ou
 * o cadastro, ao terminar.
 */
export function paginaDoEventoDeOrigem(): string | null {
  const id = sessionStorage
    .getItem(REDIRECT_KEY)
    ?.match(/^\/eventos\/([^/?#]+)\/inscricao(?:\?|$)/)?.[1];

  return id ? `/eventos/${id}` : null;
}

/** o login lê isso para explicar por que a pessoa voltou para lá */
export function takeSessionExpired() {
  const expired = sessionStorage.getItem(EXPIRED_KEY);
  sessionStorage.removeItem(EXPIRED_KEY);

  return expired === '1';
}

/**
 * A sessão caiu porque a conta foi bloqueada (o servidor manda o código
 * `CONTA_BLOQUEADA` no 401). O login lê isso para dizer o motivo certo, e não
 * "sua sessão expirou".
 */
export function marcarContaBloqueada() {
  sessionStorage.setItem(BLOQUEADA_KEY, '1');
}

export function takeContaBloqueada() {
  const bloqueada = sessionStorage.getItem(BLOQUEADA_KEY);
  sessionStorage.removeItem(BLOQUEADA_KEY);

  return bloqueada === '1';
}

/**
 * A sessão foi encerrada no servidor (painel de sessões, troca de senha): o
 * login diz isso, e não "sua sessão expirou".
 */
/** Guarda o motivo do servidor (`INATIVIDADE`, `ADMIN`...), ou `1` sem ele */
export function marcarSessaoEncerrada(motivo?: string | null) {
  sessionStorage.setItem(ENCERRADA_KEY, motivo || '1');
}

export function takeSessaoEncerrada() {
  const encerrada = sessionStorage.getItem(ENCERRADA_KEY);
  sessionStorage.removeItem(ENCERRADA_KEY);

  return encerrada;
}

let ending = false;

/**
 * Sessão vencida: limpa, guarda a rota e leva ao login.
 *
 * A trava existe porque uma tela dispara várias requisições ao mesmo tempo e
 * todas levam 401 juntas — sem ela seriam N redirects. Ela não precisa ser
 * desfeita: o `assign` recarrega a aplicação e o módulo nasce de novo.
 */
export function endSession() {
  if (ending) return;
  ending = true;

  const { pathname, search } = window.location;

  rememberRoute(`${pathname}${search}`);
  sessionStorage.setItem(EXPIRED_KEY, '1');
  clearSession();

  // recarga proposital: garante que cache do react-query, contexto de usuário
  // e estado das telas não atravessem a troca de sessão
  window.location.assign('/login');
}
