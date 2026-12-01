import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../../env';
import {
  endSession,
  hasSession,
  marcarContaBloqueada,
  marcarSessaoEncerrada,
} from '../../../auth/session';

const token = (): string | null => localStorage.getItem('access_token');

/**
 * As rotas de validação também respondem 401, mas quem decide o que fazer com
 * elas é o loader: `/auth/admin/validate` usa o mesmo 401 para "token vencido"
 * e para "não é admin", e o segundo caso não é motivo para deslogar ninguém.
 */
const VALIDATE_PATHS = ['/auth/validate', '/auth/admin/validate'];

/**
 * A última vez que a pessoa mexeu na tela. O servidor encerra a sessão depois
 * de 2h sem uso, e as chamadas que a tela faz sozinha (notificações a cada
 * minuto) não podem contar como uso: cada requisição diz há quantos segundos
 * ninguém mexe (`X-Inativo`).
 */
let ultimaInteracao = Date.now();
['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach((evento) =>
  window.addEventListener(
    evento,
    () => {
      ultimaInteracao = Date.now();
    },
    { capture: true, passive: true }
  )
);

const apiClient = axios.create({
  baseURL: API_URL,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = token();

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    // a tela em que a requisição nasceu, para o controle de sessões saber por
    // onde a pessoa anda. Os loaders mandam a tela de destino, porque rodam
    // antes de a URL mudar
    if (!config.headers['X-Pagina']) {
      config.headers['X-Pagina'] = window.location.pathname;
    }
    config.headers['X-Inativo'] = Math.floor(
      (Date.now() - ultimaInteracao) / 1000
    );

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * 401 em qualquer chamada autenticada significa sessão vencida — o token dura
 * 24h e não existe refresh. Antes disso só os loaders de rota derrubavam a
 * sessão, então quem estava com a tela aberta ficava preso nela colecionando
 * toast de erro até navegar para outra rota.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    const decidedByLoader = VALIDATE_PATHS.some((path) => url.includes(path));

    // conta bloqueada no meio da sessão: o login explica o motivo, venha o
    // 401 de uma tela ou de um loader de rota
    if (
      status === 401 &&
      (error.response?.data as { code?: string } | undefined)?.code ===
        'CONTA_BLOQUEADA'
    ) {
      marcarContaBloqueada();
    }

    // sessão encerrada pelo painel, por troca de senha ou vencida por
    // inatividade (o motivo muda o aviso do login). Sem sessão local
    // não marca: é o próprio Sair, que encerra no servidor depois de limpar
    if (
      status === 401 &&
      hasSession() &&
      (error.response?.data as { code?: string } | undefined)?.code ===
        'SESSAO_ENCERRADA'
    ) {
      marcarSessaoEncerrada(
        (error.response?.data as { motivo?: string } | undefined)?.motivo
      );
    }

    // sem token não há sessão para encerrar: o 401 aí é resposta de negócio
    // (credencial errada, ticket vencido) e quem trata é a própria tela
    if (status === 401 && hasSession() && !decidedByLoader) {
      endSession();
    }

    return Promise.reject(error);
  }
);

export const setBearerToken = (token: string | null) => {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
};

export { apiClient };
