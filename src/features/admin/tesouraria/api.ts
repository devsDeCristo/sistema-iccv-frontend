import { useMutation, useQuery } from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';
import { queryClient } from '../../../config/lib/react-query/query-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../utils/service';
import { GET_PLUGGY } from '../../settings/integrations/api';
import { GET_MEMBROS } from '../membros/api';
import {
  GET_CONCILIACAO,
  GET_CONTAS,
  GET_DIZIMISTAS,
  GET_LANCAMENTOS,
} from './constants';
import {
  ArquivoDeExtrato,
  Conciliacao,
  Conta,
  DadosDaConta,
  FiltrosDeLancamento,
  LancamentoPayload,
  ListaDeDizimistas,
  LinhaDaPrevia,
  ListaDeLancamentos,
  ResultadoDaPlanilha,
  ResultadoDaImportacao,
  ResultadoDoExtrato,
} from './types';

const rota = (churchId: string) => `/churches/${churchId}/tesouraria`;

/**
 * Lançamento e dizimista se cruzam: o total do ano do dizimista sai dos
 * lançamentos de dízimo. Mexeu num, as duas telas recarregam — e Membros,
 * que lista as mesmas pessoas.
 */
const invalidar = () =>
  Promise.all([
    queryClient.invalidateQueries(GET_DIZIMISTAS),
    queryClient.invalidateQueries(GET_LANCAMENTOS),
    queryClient.invalidateQueries(GET_MEMBROS),
    queryClient.invalidateQueries(GET_CONCILIACAO),
    queryClient.invalidateQueries(GET_CONTAS),
  ]);

// ---- dizimistas ------------------------------------------------------------

export const useGetDizimistas = (churchId: string | null, ano: number) =>
  useQuery(
    [GET_DIZIMISTAS, churchId ?? '', ano],
    () =>
      apiClient
        .get<ListaDeDizimistas>(`${rota(churchId as string)}/dizimistas`, {
          params: { ano },
        })
        .then((response) => response.data),
    { enabled: !!churchId, keepPreviousData: true }
  );

/** O valor do dízimo do membro; `null` tira (todo Pix dele vira dízimo) */
export const useDefinirValorDoDizimo = () =>
  useMutation({
    mutationFn: ({
      churchId,
      userId,
      titheAmount,
    }: {
      churchId: string;
      userId: string;
      titheAmount: number | null;
    }) =>
      apiClient
        .patch(`${rota(churchId)}/dizimistas/${userId}`, { titheAmount })
        .then((response) =>
          handleResponseSuccess(response.data, 'Valor do dízimo salvo')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- lançamentos -----------------------------------------------------------

export const useGetLancamentos = (
  churchId: string | null,
  filtros: FiltrosDeLancamento
) =>
  useQuery(
    [GET_LANCAMENTOS, churchId ?? '', filtros],
    () =>
      apiClient
        .get<ListaDeLancamentos>(`${rota(churchId as string)}/lancamentos`, {
          params: filtros,
        })
        .then((response) => response.data),
    { enabled: !!churchId, keepPreviousData: true }
  );

export const useSalvarLancamento = () =>
  useMutation({
    mutationFn: ({
      churchId,
      id,
      dados,
    }: {
      churchId: string;
      /** sem id, cria */
      id?: string;
      dados: Partial<LancamentoPayload>;
    }) =>
      (id
        ? apiClient.patch(`${rota(churchId)}/lancamentos/${id}`, dados)
        : apiClient.post(`${rota(churchId)}/lancamentos`, dados)
      )
        .then((response) =>
          handleResponseSuccess(
            response.data,
            id ? 'Lançamento atualizado' : 'Lançamento criado'
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

export const useRemoverLancamento = () =>
  useMutation({
    mutationFn: ({ churchId, id }: { churchId: string; id: string }) =>
      apiClient
        .delete(`${rota(churchId)}/lancamentos/${id}`)
        .then((response) =>
          handleResponseSuccess(response.data, 'Lançamento apagado')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

/** O toast com o resultado sai da tela, que sabe dizer quantas entraram */
export const useImportarDoBanco = () =>
  useMutation({
    mutationFn: (churchId: string) =>
      apiClient
        .post<ResultadoDaImportacao>(`${rota(churchId)}/lancamentos/importar`)
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: () =>
      Promise.all([invalidar(), queryClient.invalidateQueries(GET_PLUGGY)]),
  });

/** O toast sai da tela, que sabe quantos foram */
export const useConfirmarDizimos = () =>
  useMutation({
    mutationFn: ({ churchId, ids }: { churchId: string; ids: string[] }) =>
      apiClient
        .post<{ confirmados: number }>(
          `${rota(churchId)}/lancamentos/confirmar-dizimos`,
          { ids }
        )
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- contas ----------------------------------------------------------------

export const useGetContas = (churchId: string | null) =>
  useQuery(
    [GET_CONTAS, churchId ?? ''],
    () =>
      apiClient
        .get<Conta[]>(`${rota(churchId as string)}/contas`)
        .then((response) => response.data),
    { enabled: !!churchId }
  );

export const useSalvarConta = () =>
  useMutation({
    mutationFn: ({
      churchId,
      id,
      dados,
    }: {
      churchId: string;
      /** sem id, cria */
      id?: string;
      dados: Partial<DadosDaConta & { active: boolean }>;
    }) =>
      (id
        ? apiClient.patch(`${rota(churchId)}/contas/${id}`, dados)
        : apiClient.post(`${rota(churchId)}/contas`, dados)
      )
        .then((response) =>
          handleResponseSuccess(
            response.data,
            id ? 'Conta atualizada' : 'Conta cadastrada'
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

export const useRemoverConta = () =>
  useMutation({
    mutationFn: ({ churchId, id }: { churchId: string; id: string }) =>
      apiClient
        .delete(`${rota(churchId)}/contas/${id}`)
        .then((response) =>
          handleResponseSuccess(response.data, 'Conta apagada')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- extrato por arquivo ---------------------------------------------------

/** O que entraria; não grava nada */
export const usePreviaDoExtrato = () =>
  useMutation({
    mutationFn: ({
      churchId,
      arquivos,
    }: {
      churchId: string;
      arquivos: ArquivoDeExtrato[];
    }) =>
      apiClient
        .post<{ arquivos: ResultadoDoExtrato[] }>(
          `${rota(churchId)}/lancamentos/extrato/previa`,
          { arquivos }
        )
        .then((response) => response.data.arquivos)
        .catch(handleResponseThrowError()),
  });

/** O toast sai da janela, que sabe o que entrou */
export const useImportarExtrato = () =>
  useMutation({
    mutationFn: ({
      churchId,
      ...corpo
    }: {
      churchId: string;
      arquivos: ArquivoDeExtrato[];
      repetidosAceitos: string[];
    }) =>
      apiClient
        .post<{ arquivos: ResultadoDoExtrato[] }>(
          `${rota(churchId)}/lancamentos/extrato`,
          corpo
        )
        .then((response) => response.data.arquivos)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- planilha de dízimos ---------------------------------------------------

export const usePreviaDaPlanilha = () =>
  useMutation({
    mutationFn: ({ churchId, nomes }: { churchId: string; nomes: string[] }) =>
      apiClient
        .post<LinhaDaPrevia[]>(`${rota(churchId)}/dizimistas/planilha/previa`, {
          nomes,
        })
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
  });

/** O toast sai da janela, que sabe o que entrou e o que ficou de fora */
export const useImportarPlanilha = () =>
  useMutation({
    mutationFn: ({
      churchId,
      ...corpo
    }: {
      churchId: string;
      ano: number;
      linhas: { nome: string; userId?: string; valores: number[] }[];
    }) =>
      apiClient
        .post<ResultadoDaPlanilha>(
          `${rota(churchId)}/dizimistas/planilha`,
          corpo
        )
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- conciliação -----------------------------------------------------------

export const useGetConciliacao = (
  churchId: string | null,
  periodo: { de: string; ate: string }
) =>
  useQuery(
    [GET_CONCILIACAO, churchId ?? '', periodo],
    () =>
      apiClient
        .get<Conciliacao>(`${rota(churchId as string)}/conciliacao`, {
          params: periodo,
        })
        .then((response) => response.data),
    { enabled: !!churchId, keepPreviousData: true }
  );

export const useConciliar = () =>
  useMutation({
    mutationFn: ({
      churchId,
      bancoId,
      manualId,
    }: {
      churchId: string;
      bancoId: string;
      manualId: string;
    }) =>
      apiClient
        .post(`${rota(churchId)}/conciliacao`, { bancoId, manualId })
        .then((response) =>
          handleResponseSuccess(response.data, 'Conciliado')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

/** O toast sai da tela, que sabe quantos foram */
export const useConciliarSugeridos = () =>
  useMutation({
    mutationFn: ({
      churchId,
      ...periodo
    }: {
      churchId: string;
      de: string;
      ate: string;
    }) =>
      apiClient
        .post<{ conciliados: number }>(
          `${rota(churchId)}/conciliacao/sugeridos`,
          null,
          { params: periodo }
        )
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

/** O manual que nunca vai aparecer no extrato sai da fila (ou volta) */
export const useNaoConstaNoBanco = () =>
  useMutation({
    mutationFn: ({
      churchId,
      manualId,
      naoConsta,
    }: {
      churchId: string;
      manualId: string;
      naoConsta: boolean;
    }) =>
      (naoConsta
        ? apiClient.put(`${rota(churchId)}/conciliacao/${manualId}/nao-consta`)
        : apiClient.delete(
            `${rota(churchId)}/conciliacao/${manualId}/nao-consta`
          )
      )
        .then((response) =>
          handleResponseSuccess(
            response.data,
            naoConsta
              ? 'Marcado como não consta no banco'
              : 'De volta para a conciliação'
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

export const useDesfazerConciliacao = () =>
  useMutation({
    mutationFn: ({
      churchId,
      manualId,
    }: {
      churchId: string;
      manualId: string;
    }) =>
      apiClient
        .delete(`${rota(churchId)}/conciliacao/${manualId}`)
        .then((response) =>
          handleResponseSuccess(response.data, 'Conciliação desfeita')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });
