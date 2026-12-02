import { useEffect, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery } from 'react-query';
import { conectarPresenca } from '../../../config/lib/presenca';
import { apiClient } from '../../../config/lib/axios/api-client';
import { queryClient } from '../../../config/lib/react-query/query-client';
import { handleResponseThrowError } from '../../../utils/service';
import { LoginAttempt, LogPerson } from '../logs/api/getLogs';

const GET_PAINEL_DE_SESSOES = 'GET_PAINEL_DE_SESSOES';
const GET_LINHA_DO_TEMPO = 'GET_LINHA_DO_TEMPO';

export type Nivel = 'alta' | 'media' | 'baixa';

export type Sessao = {
  id: string;
  userId: string;
  method: 'PASSWORD' | 'GOOGLE' | 'SIGNUP';
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
  /** requisição nos últimos 5 minutos */
  online: boolean;
  /** IP do login */
  ip: string | null;
  lastIp: string | null;
  ips: string[];
  /** a última tela do site; o app não informa */
  lastPath: string | null;
  /** as abas abertas agora (socket de presença), a mais recente primeiro */
  abas: {
    id: string;
    pagina: string | null;
    paginaDesde: string;
    conectadoEm: string;
    ip: string | null;
  }[];
  dispositivo: NonNullable<LoginAttempt['dispositivo']>;
  userAgent: string | null;
  /** navegador / sistema de cada `User-Agent` que a sessão usou */
  navegadores: string[];
  ipNovo: boolean;
  alertas: string[];
  /** a sessão de quem está vendo o painel */
  minha: boolean;
};

export type AlertaResumido = { nivel: Nivel; tipo: string; titulo: string };

export type PessoaComSessao = LogPerson & {
  role: number;
  bloqueada: boolean;
  online: boolean;
  ultimoAcesso: string | null;
  sessoes: Sessao[];
  alertas: AlertaResumido[];
};

export type Alerta = AlertaResumido & {
  detalhe: string;
  userId?: string;
  sessionId?: string;
  user: LogPerson | null;
};

export type PainelDeSessoes = {
  geradoEm: string;
  resumo: {
    online: number;
    sessoesAbertas: number;
    usuariosComSessao: number;
    alertas: Record<Nivel, number>;
  };
  usuarios: PessoaComSessao[];
  alertas: Alerta[];
  minhaSessao: string | null;
};

/**
 * Busca de novo mesmo com uma busca em andamento: o react-query 3 devolveria
 * a que já está a caminho, que saiu antes da mudança (no recarregar, a busca
 * da abertura ainda vinha sem a própria aba e engolia o aviso). Cancelar
 * descarta essa resposta e a invalidação começa outra.
 */
const atualizarPainel = () =>
  queryClient
    .cancelQueries(GET_PAINEL_DE_SESSOES)
    .then(() => queryClient.invalidateQueries(GET_PAINEL_DE_SESSOES));

/**
 * O painel em tempo real: a tela entra na sala do monitor do socket de
 * presença e busca de novo a cada aviso (aba abriu, fechou, trocou de tela,
 * login, senha errada, sessão encerrada ou vencida). Sem consulta periódica:
 * quando o socket volta de uma queda, busca uma vez o que perdeu.
 */
export const useGetPainelDeSessoes = (enabled = true) => {
  // o "Ao vivo" da tela: sem socket, o painel fica parado até ele voltar
  const [aoVivo, setAoVivo] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    // o efeito da tela roda antes do do layout: garante a conexão daqui
    const socket = conectarPresenca(window.location.pathname);
    if (!socket) return;
    const caiu = () => setAoVivo(false);
    const mudou = atualizarPainel;
    // busca de novo só quando o servidor confirma: aí a aba já está
    // identificada (conta como online) e na sala, sem perder aviso. Buscar no
    // `connect` chegava antes disso e, no recarregar, a própria aba aparecia
    // offline
    const entrar = () =>
      socket.emit('monitor:entrar', (r?: { ok?: boolean }) => {
        if (r?.ok) mudou();
      });
    const voltou = () => {
      setAoVivo(true);
      entrar();
    };
    if (socket.connected) {
      setAoVivo(true);
      entrar();
    }
    socket.on('connect', voltou);
    socket.on('disconnect', caiu);
    socket.on('sessoes:mudou', mudou);
    return () => {
      socket.off('connect', voltou);
      socket.off('disconnect', caiu);
      socket.off('sessoes:mudou', mudou);
    };
  }, [enabled]);

  const painel = useQuery<PainelDeSessoes>(
    [GET_PAINEL_DE_SESSOES],
    () =>
      apiClient
        .get<PainelDeSessoes>('/sessions')
        .then((r) => r.data)
        .catch(handleResponseThrowError()),
    { keepPreviousData: true, enabled }
  );
  return { ...painel, aoVivo };
};

export const useEncerrarSessoes = () =>
  useMutation({
    mutationFn: (ids: string[]) =>
      apiClient
        .post<{ encerradas: number }>('/sessions/end', { ids })
        .then((r) => r.data),
    onSuccess: atualizarPainel,
  });

/** Pânico: toda sessão em uso no sistema, menos a de quem pede */
export const useEncerrarTodasAsSessoes = () =>
  useMutation({
    mutationFn: (confirmacao: string) =>
      apiClient
        .post<{ encerradas: number }>('/sessions/end-all', { confirmacao })
        .then((r) => r.data),
    onSuccess: atualizarPainel,
  });

export const useEncerrarSessoesDaPessoa = () =>
  useMutation({
    mutationFn: (userId: string) =>
      apiClient
        .delete<{ encerradas: number }>(`/sessions/users/${userId}`)
        .then((r) => r.data),
    onSuccess: atualizarPainel,
  });

export type HistoricoDaSessao = {
  id: string;
  user: LogPerson;
  method: Sessao['method'];
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
  endedAt: string | null;
  endReason: 'LOGOUT' | 'ADMIN' | 'BLOCKED' | 'PASSWORD_CHANGED' | null;
  endedBy: string | null;
  estado: 'ativa' | 'encerrada' | 'expirada';
  ip: string | null;
  lastIp: string | null;
  ips: string[];
  dispositivo: Sessao['dispositivo'];
  userAgent: string | null;
  navegadores: string[];
  eventos: Evento[];
};

/** Uma sessão só, do login ao fim: aparelho, telas, ações e como terminou */
export const useGetHistoricoDaSessao = (id: string | null) =>
  useQuery<HistoricoDaSessao>(
    ['GET_HISTORICO_DA_SESSAO', id],
    () =>
      apiClient
        .get<HistoricoDaSessao>(`/sessions/${id}/history`)
        .then((r) => r.data)
        .catch(handleResponseThrowError()),
    { enabled: !!id }
  );

export type TipoDaLinha = 'acessos' | 'paginas' | 'acoes';

export type Evento = {
  id: string;
  em: string;
  tipo: 'login' | 'login_falha' | 'saida' | 'pagina' | 'acao';
  titulo: string;
  detalhe?: string | null;
  ip?: string | null;
  dispositivo?: string | null;
  /** ação: a chave do registro de atividades, para abrir o antes e o depois */
  logId?: string;
};

type PaginaDaLinha = { eventos: Evento[]; cursor: string | null };

/**
 * A linha do tempo vem em páginas por tempo: cada fonte traz até 200
 * eventos, e a próxima pede `ate = cursor`. O cursor se repete na página
 * seguinte; quem junta descarta os repetidos pelo id.
 */
export const useGetLinhaDoTempo = (
  userId: string | undefined,
  de: Date,
  ate: Date | null,
  tipos: TipoDaLinha[]
) =>
  useInfiniteQuery<PaginaDaLinha>(
    [GET_LINHA_DO_TEMPO, userId, de.toISOString(), ate?.toISOString(), tipos],
    ({ pageParam }) =>
      apiClient
        .get<PaginaDaLinha>(`/sessions/users/${userId}/timeline`, {
          params: {
            de: de.toISOString(),
            ate: pageParam ?? ate?.toISOString(),
            tipos: tipos.join(','),
          },
        })
        .then((r) => r.data)
        .catch(handleResponseThrowError()),
    {
      enabled: !!userId && tipos.length > 0,
      getNextPageParam: (ultima) => ultima.cursor ?? undefined,
    }
  );
