import { io, Socket } from 'socket.io-client';
import { API_URL } from '../env';

/**
 * O socket de presença da aba (namespace `/presenca` da API): enquanto ele
 * está conectado, a aba conta como online no controle de sessões, com a tela
 * em que está. Um por aba, criado no layout das áreas logadas e fechado no
 * Sair. Ver `docs/controle-de-acesso.md`.
 */
let socket: Socket | null = null;
/** o token com que o socket conectou: outro login na mesma aba abre outro */
let tokenDoSocket: string | null = null;

function origem() {
  // o namespace sai da origem: se a API_URL ganhar um caminho, concatenar
  // direto criaria o namespace errado (igual ao socket do check-in)
  try {
    return new URL(API_URL).origin;
  } catch {
    return (API_URL || '').replace(/\/$/, '');
  }
}

export function desconectarPresenca() {
  socket?.disconnect();
  socket = null;
  tokenDoSocket = null;
}

export function conectarPresenca(pagina: string): Socket | null {
  const token = localStorage.getItem('access_token');
  if (!token) return null;
  if (socket && tokenDoSocket === token) return socket;
  // sessão nova na mesma aba (o loader limpa a sessão sem recarregar): o
  // socket antigo contaria a presença na sessão que acabou
  desconectarPresenca();
  tokenDoSocket = token;
  socket = io(`${origem()}/presenca`, {
    // a função é relida a cada reconexão: o token e a tela de agora
    auth: (cb) =>
      cb({
        token: localStorage.getItem('access_token'),
        pagina: window.location.pathname || pagina,
      }),
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export const presenca = () => socket;
