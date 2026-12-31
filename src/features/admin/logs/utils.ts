import { EstadoDoCabo } from '../sessoes/components/cabos';
import { LogAction, LogEntry, LoginAttempt } from './api/getLogs';
import { ACTION_CHIP_TONE } from './constants';

export const quemTentou = ({ user, method }: LoginAttempt) =>
  user?.name ??
  (method === 'GOOGLE' ? 'Sem cadastro vinculado' : 'Documento não encontrado');

/** Por que não entrou */
export const resultadoDoLogin = ({ reason, method }: LoginAttempt) => {
  if (reason === 'WRONG_PASSWORD') return 'Senha incorreta';
  if (reason === 'BLOCKED') return 'Conta bloqueada';
  return method === 'GOOGLE'
    ? 'Conta Google sem cadastro vinculado'
    : 'Documento não encontrado';
};

const CABO_DO_TOM = {
  success: 'ligado',
  info: 'mudou',
  error: 'falha',
} as const;

/**
 * A cor do cabo da ação: criar, alterar e remover. Salvar sem mexer em nada não
 * é edição, e fora de sessão é alerta.
 */
export const caboDaAcao = (
  acao: Pick<LogEntry, 'action' | 'noChanges'> &
    Partial<Pick<LogAction, 'foraDeSessao'>>
): EstadoDoCabo => {
  if (acao.foraDeSessao) return 'falha';
  if (acao.noChanges) return 'solto';
  return CABO_DO_TOM[ACTION_CHIP_TONE[acao.action] ?? 'info'];
};
