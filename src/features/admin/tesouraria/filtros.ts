import { useCallback, useMemo } from 'react';
import { format, startOfMonth } from 'date-fns';

import { Intervalo } from '../../../components/seletorDeIntervalo';
import { useFiltroSalvo } from '../../../hooks/useFiltroSalvo';
import { ROTULO_DA_ORIGEM } from './constants';
import { OrigemDoLancamento, TipoDeLancamento } from './types';

/**
 * Os filtros da tesouraria administrativa, guardados no navegador: trocar de
 * aba ou recarregar a página não os perde.
 */

const emDia = (data: Date) => format(data, 'yyyy-MM-dd');

/** "2026-10-03" → Date à meia-noite local, sem passar por UTC */
const emData = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};

type Periodo = { de: string; ate: string };

const ehDia = (valor: unknown) =>
  typeof valor === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
  !Number.isNaN(emData(valor).getTime());

const ehPeriodo = (valor: unknown): valor is Periodo | null => {
  if (valor === null) return true;
  const periodo = valor as Partial<Periodo>;
  return (
    typeof valor === 'object' &&
    ehDia(periodo.de) &&
    ehDia(periodo.ate) &&
    (periodo.de as string) <= (periodo.ate as string)
  );
};

/**
 * O período, um só para Lançamentos, Caixa e Conciliação: quem olha dezembro numa aba
 * continua em dezembro na outra.
 *
 * Enquanto ninguém escolhe, nada é guardado, e a tela acompanha o calendário:
 * do dia 1º do mês corrente até hoje.
 */
export function usePeriodoDaTesouraria() {
  const [salvo, salvar] = useFiltroSalvo<Periodo | null>(
    'tesouraria:periodo',
    null,
    ehPeriodo
  );
  const hoje = emDia(new Date());
  const de = salvo?.de ?? emDia(startOfMonth(emData(hoje)));
  const ate = salvo?.ate ?? hoje;

  const periodo = useMemo(() => ({ de, ate }), [de, ate]);
  const intervalo = useMemo<Intervalo>(
    () => ({ de: emData(de), ate: emData(ate) }),
    [de, ate]
  );
  const setIntervalo = useCallback(
    (novo: Intervalo) =>
      salvar(
        novo.de && novo.ate
          ? { de: emDia(novo.de), ate: emDia(novo.ate) }
          : null
      ),
    [salvar]
  );
  return { periodo, intervalo, setIntervalo };
}

export interface FiltrosDaTabela {
  tipo: TipoDeLancamento | '';
  /** o id */
  categoria: string;
  origem: OrigemDoLancamento | '';
  /** o que ainda pede alguém: categoria, dízimo, hora ou o par no banco */
  pendencia: 'categoria' | 'dizimo' | 'hora' | 'par' | '';
  contaId: string;
  busca: string;
}

export const SEM_FILTRO: FiltrosDaTabela = {
  tipo: '',
  categoria: '',
  origem: '',
  pendencia: '',
  contaId: '',
  busca: '',
};

const ACEITOS: Partial<Record<keyof FiltrosDaTabela, string[]>> = {
  tipo: ['INCOME', 'EXPENSE'],
  origem: Object.keys(ROTULO_DA_ORIGEM),
  pendencia: ['categoria', 'dizimo', 'hora', 'par'],
};

/** Tudo presente, e nenhuma opção que deixou de existir */
const saoFiltros = (valor: unknown): valor is FiltrosDaTabela =>
  typeof valor === 'object' &&
  valor !== null &&
  (Object.keys(SEM_FILTRO) as (keyof FiltrosDaTabela)[]).every((campo) => {
    const escolhido = (valor as Record<string, unknown>)[campo];
    return (
      typeof escolhido === 'string' &&
      (escolhido === '' || (ACEITOS[campo]?.includes(escolhido) ?? true))
    );
  });

/** Os filtros e a busca da tabela de Lançamentos */
export const useFiltrosDosLancamentos = () =>
  useFiltroSalvo<FiltrosDaTabela>(
    // o número muda quando o formato muda: o filtro antigo não atrapalha
    'tesouraria:lancamentos:2',
    SEM_FILTRO,
    saoFiltros
  );
