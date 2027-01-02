import { useMemo } from 'react';

import { useGetCategorias } from './api';
import { veioDoBanco } from './constants';
import { CategoriaDaIgreja, Lancamento } from './types';

type Classificado = Pick<Lancamento, 'category' | 'categoryId'>;

/**
 * As categorias da igreja e o que se lê delas em cada lançamento.
 *
 * O dízimo e a oferta se conhecem por `category` (o sistema precisa deles); as
 * outras, pelo `categoryId`. Sem nenhum dos dois, ninguém classificou ainda.
 */
export function useCategoriasDaIgreja(churchId: string | null) {
  const { data, isError, refetch } = useGetCategorias(churchId);

  return useMemo(() => {
    const categorias = data ?? [];
    const porId = new Map(categorias.map((c) => [c.id, c]));

    const daEntrada = (l: Classificado): CategoriaDaIgreja | undefined =>
      l.categoryId
        ? porId.get(l.categoryId)
        : categorias.find((c) => c.system && c.system === l.category);

    /**
     * O que aparece na coluna "Descrição": o que a pessoa escreveu; senão, a
     * descrição da categoria; senão, o texto do extrato sem o nome, que tem a
     * coluna dele.
     */
    const descricaoDe = (
      l: Classificado &
        Pick<
          Lancamento,
          'source' | 'description' | 'customDescription' | 'payerName'
        >
    ) => {
      if (l.customDescription) return l.customDescription;
      if (!veioDoBanco(l.source)) return l.description;
      const daCategoria = daEntrada(l)?.description;
      if (daCategoria) return daCategoria;
      const nome = l.payerName && `${l.payerName} - `;
      return nome && l.description.startsWith(nome)
        ? l.description.slice(nome.length)
        : l.description;
    };

    return {
      categorias,
      carregando: !data && !isError,
      isError,
      refetch,
      daEntrada,
      descricaoDe,
    };
  }, [data, isError, refetch]);
}
