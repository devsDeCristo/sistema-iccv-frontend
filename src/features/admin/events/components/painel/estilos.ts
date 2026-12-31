import { GroupRole } from '../../types';
import { ItemDaRegua } from './reguaDeGrupos';

/** O `FiltroEmBotoes` com muitas opções, dentro das janelas: quebra a linha */
export const emVariasLinhas = {
  width: 1,
  flexWrap: 'wrap',
  '& > button': { flex: 'none', px: 1.5 },
} as const;

/** As opções lado a lado, tantas quantas couberem */
export const ladoALado = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))',
  gap: 1,
} as const;

/** Os inscritos do grupo, somadas as regras; sem capacidade é sem limite */
export function lotacaoDoGrupo({ roles, capacity }: GroupRole) {
  const inscritos = (roles ?? []).reduce(
    (total, regra) => total + (regra.registered ?? 0),
    0
  );
  return {
    inscritos,
    // zero é cheio, e não sem limite
    livres: capacity == null ? null : Math.max(0, capacity - inscritos),
  };
}

/** O grupo na régua: "26/30", com a barrinha */
export function grupoNaRegua(grupo: GroupRole): ItemDaRegua {
  const { inscritos, livres } = lotacaoDoGrupo(grupo);
  const item = { valor: grupo.name, nome: grupo.name };
  if (livres === null)
    return { ...item, conta: `${inscritos}`, resta: 'Sem limite' };
  return {
    ...item,
    conta: `${inscritos}/${grupo.capacity}`,
    parte: grupo.capacity ? inscritos / grupo.capacity : 1,
    resta: livres ? `${livres} ${livres === 1 ? 'livre' : 'livres'}` : 'Lotado',
  };
}
