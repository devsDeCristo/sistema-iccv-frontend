// src/routes/authLoader.ts
import { LoaderFunctionArgs, redirect } from 'react-router-dom';
import { apiClient } from '../../config/lib/axios/api-client';
import {
  clearSession,
  getStoredUser,
  hasSession,
  isAuthError,
  rememberRoute,
  setStoredUser,
} from '../session';

async function validar(request: Request) {
  // a tela de destino: o loader roda antes de a URL mudar
  const { data } = await apiClient.get('/auth/validate', {
    headers: { 'X-Pagina': new URL(request.url).pathname },
    // sem teto, uma API travada deixava a tela em branco esperando para
    // sempre. Estourou: conta como rede fora (segue com o usuário guardado)
    timeout: 15_000,
  });
  // a resposta é a versão atual do perfil: guardá-la aqui é o que faz uma
  // mudança de vínculo valer na navegação seguinte, e não só no próximo login
  setStoredUser(data);
  return data;
}

export async function authLoader({ request }: LoaderFunctionArgs) {
  try {
    return await validar(request);
  } catch (error) {
    if (!isAuthError(error)) {
      // rede fora do ar ou 5xx não dizem que a sessão morreu: segue com o
      // usuário que já está no storage em vez de derrubar quem estava logado
      return getStoredUser();
    }

    const { pathname, search } = new URL(request.url);

    clearSession();
    rememberRoute(`${pathname}${search}`);

    // interrompe o carregamento e leva ao login
    return redirect('/login');
  }
}

/**
 * Para a página que também abre sem login (a do evento): com sessão, valida
 * como o `authLoader`; sem ela, ou com ela vencida, segue como visitante em
 * vez de mandar para o login. Devolve o usuário ou `null`.
 */
export async function authLoaderOpcional({ request }: LoaderFunctionArgs) {
  if (!hasSession()) return null;

  try {
    return await validar(request);
  } catch (error) {
    if (!isAuthError(error)) return getStoredUser();

    clearSession();
    return null;
  }
}
