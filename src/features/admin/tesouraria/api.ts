import { useMutation, useQuery } from 'react-query';
import { apiClient } from '../../../config/lib/axios/api-client';
import { queryClient } from '../../../config/lib/react-query/query-client';
import {
  handleResponseSuccess,
  handleResponseThrowError,
} from '../../../utils/service';
import { baixarPdfNaFila } from '../../../utils/pdfNaFila';
import { GET_PLUGGY } from '../../settings/integrations/api';
import { GET_MEMBROS } from '../membros/api';
import {
  GET_CAIXA,
  GET_CATEGORIAS,
  GET_CONCILIACAO,
  GET_CONTAS,
  GET_DIZIMISTAS,
  GET_GRUPOS,
  GET_LANCAMENTOS,
  GET_RELATORIO,
} from './constants';
import {
  ArquivoDeExtrato,
  CategoriaDaIgreja,
  Conciliacao,
  Conta,
  Contagem,
  DadosDaCategoria,
  DadosDaConta,
  FiltroDoRelatorio,
  FiltrosDeLancamento,
  GrupoDeCategorias,
  LancamentoPayload,
  ListaDeDizimistas,
  LinhaDaPrevia,
  ListaDeLancamentos,
  LivroDoCaixa,
  Relatorio,
  ResultadoDasCategorias,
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
    queryClient.invalidateQueries(GET_CATEGORIAS),
    queryClient.invalidateQueries(GET_GRUPOS),
    queryClient.invalidateQueries(GET_CAIXA),
    queryClient.invalidateQueries(GET_RELATORIO),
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

/** Dá a mesma categoria a um ou vários. O toast sai da tela */
export const useCategorizar = () =>
  useMutation({
    mutationFn: ({
      churchId,
      ...corpo
    }: {
      churchId: string;
      ids: string[];
      categoryId: string | null;
    }) =>
      apiClient
        .post<{ categorizados: number }>(
          `${rota(churchId)}/lancamentos/categorizar`,
          corpo
        )
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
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

// ---- categorias --------------------------------------------------------------

export const useGetCategorias = (churchId: string | null) =>
  useQuery(
    [GET_CATEGORIAS, churchId ?? ''],
    () =>
      apiClient
        .get<CategoriaDaIgreja[]>(`${rota(churchId as string)}/categorias`)
        .then((response) => response.data),
    { enabled: !!churchId }
  );

export const useSalvarCategoria = () =>
  useMutation({
    mutationFn: ({
      churchId,
      id,
      dados,
    }: {
      churchId: string;
      /** sem id, cria */
      id?: string;
      dados: Partial<DadosDaCategoria & { active: boolean }>;
    }) =>
      (id
        ? apiClient.patch<CategoriaDaIgreja>(
            `${rota(churchId)}/categorias/${id}`,
            dados
          )
        : apiClient.post<CategoriaDaIgreja>(
            `${rota(churchId)}/categorias`,
            dados
          )
      )
        .then((response) =>
          handleResponseSuccess(
            response.data,
            id ? 'Categoria atualizada' : 'Categoria cadastrada'
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

export const useRemoverCategoria = () =>
  useMutation({
    mutationFn: ({ churchId, id }: { churchId: string; id: string }) =>
      apiClient
        .delete(`${rota(churchId)}/categorias/${id}`)
        .then((response) =>
          handleResponseSuccess(response.data, 'Categoria apagada')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- grupos de categorias ----------------------------------------------------

export const useGetGrupos = (churchId: string | null) =>
  useQuery(
    [GET_GRUPOS, churchId ?? ''],
    () =>
      apiClient
        .get<GrupoDeCategorias[]>(`${rota(churchId as string)}/grupos`)
        .then((response) => response.data),
    { enabled: !!churchId }
  );

export const useSalvarGrupo = () =>
  useMutation({
    mutationFn: ({
      churchId,
      id,
      dados,
    }: {
      churchId: string;
      /** sem id, cria */
      id?: string;
      dados: Partial<Omit<GrupoDeCategorias, 'id' | 'categorias'>>;
    }) =>
      (id
        ? apiClient.patch<GrupoDeCategorias>(
            `${rota(churchId)}/grupos/${id}`,
            dados
          )
        : apiClient.post<GrupoDeCategorias>(`${rota(churchId)}/grupos`, dados)
      )
        .then((response) =>
          handleResponseSuccess(
            response.data,
            id ? 'Grupo atualizado' : 'Grupo cadastrado'
          )()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

export const useRemoverGrupo = () =>
  useMutation({
    mutationFn: ({ churchId, id }: { churchId: string; id: string }) =>
      apiClient
        .delete(`${rota(churchId)}/grupos/${id}`)
        .then((response) =>
          handleResponseSuccess(response.data, 'Grupo apagado')()
        )
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

/** `gravar` falso é a prévia: diz o que entraria e não muda nada */
export const useImportarCategorias = () =>
  useMutation({
    mutationFn: ({
      churchId,
      oQue,
      conteudo,
      gravar,
    }: {
      churchId: string;
      oQue: 'categorias' | 'grupos';
      conteudo: string;
      gravar: boolean;
    }) =>
      apiClient
        .post<ResultadoDasCategorias>(
          `${rota(churchId)}/${oQue}/importar${gravar ? '' : '/previa'}`,
          { conteudo }
        )
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: (_, { gravar }) => (gravar ? invalidar() : undefined),
  });

// ---- caixa -------------------------------------------------------------------

export const useGetCaixa = (
  churchId: string | null,
  filtro: { de: string; ate: string; contaId?: string }
) =>
  useQuery(
    [GET_CAIXA, churchId ?? '', filtro],
    () =>
      apiClient
        .get<LivroDoCaixa>(`${rota(churchId as string)}/caixa`, {
          params: filtro,
        })
        .then((response) => response.data),
    { enabled: !!churchId, keepPreviousData: true }
  );

/** O toast sai da janela, que sabe se bateu */
export const useContarCaixa = () =>
  useMutation({
    mutationFn: ({
      churchId,
      ...corpo
    }: {
      churchId: string;
      contaId: string;
      date: string;
      pecas: Record<string, number>;
      checkedBy?: string;
      note?: string;
    }) =>
      apiClient
        .post<Contagem>(`${rota(churchId)}/caixa/contagens`, corpo)
        .then((response) => response.data)
        .catch(handleResponseThrowError()),
    onSuccess: invalidar,
  });

// ---- relatório ---------------------------------------------------------------

export const useGetRelatorio = (
  churchId: string | null,
  filtro: FiltroDoRelatorio,
  ligado: boolean
) =>
  useQuery(
    [GET_RELATORIO, churchId ?? '', filtro],
    () =>
      apiClient
        .get<Relatorio>(`${rota(churchId as string)}/relatorio`, {
          params: filtro,
        })
        .then((response) => response.data),
    { enabled: !!churchId && ligado, keepPreviousData: true }
  );

/** Salva o PDF no computador; o erro, se houver, já sai num aviso */
export const baixarRelatorioEmPdf = (
  churchId: string,
  filtro: FiltroDoRelatorio
) =>
  baixarPdfNaFila(
    `${rota(churchId)}/relatorio/pdf?${new URLSearchParams(
      Object.entries(filtro).map(([campo, valor]) => [campo, String(valor)])
    )}`,
    'Relatorio financeiro.pdf'
  );

/** Os lançamentos do período, para a planilha do relatório */
export const buscarLancamentos = (
  churchId: string,
  filtros: FiltrosDeLancamento
) =>
  apiClient
    .get<ListaDeLancamentos>(`${rota(churchId)}/lancamentos`, {
      params: filtros,
    })
    .then((response) => response.data);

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
