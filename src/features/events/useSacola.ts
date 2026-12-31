import { useMemo, useState } from 'react';
import { EventProduct, EventProductVariant } from '../admin/events/types';
import { ProdutoDoResumo } from './resumoDaInscricao';
import { maximoDaOpcao } from './sacola';

export interface OpcaoEscolhida {
  variante: EventProductVariant;
  quantidade: number;
}

/**
 * A sacola da loja e da inscrição. A quantidade é por opção, e não um "escolha
 * o tamanho": a pessoa leva uma camisa P para ela e uma G para o marido na
 * mesma compra. O que esgotou depois de escolhido sai dela sozinho.
 */
export function useSacola(products: EventProduct[]) {
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});

  const { porProduto, linhas } = useMemo(() => {
    const porProduto = new Map<string, OpcaoEscolhida[]>();
    const linhas: ProdutoDoResumo[] = [];
    products.forEach((produto) => {
      const escolhidas = produto.variants
        .map((variante) => ({
          variante,
          quantidade: Math.min(
            quantidades[variante.id!] ?? 0,
            maximoDaOpcao(variante)
          ),
        }))
        .filter(({ quantidade }) => quantidade > 0);
      porProduto.set(produto.id!, escolhidas);
      escolhidas.forEach(({ variante, quantidade }) =>
        linhas.push({
          variantId: variante.id!,
          produto: produto.name,
          variante: variante.name,
          quantidade,
          preco: produto.price,
        })
      );
    });
    return { porProduto, linhas };
  }, [products, quantidades]);

  /** O que já foi escolhido do produto */
  const doProduto = (produto: EventProduct) => {
    const escolhidas = porProduto.get(produto.id!) ?? [];
    const unidades = escolhidas.reduce((soma, o) => soma + o.quantidade, 0);
    return { escolhidas, unidades, subtotal: unidades * produto.price };
  };

  const alterar = (variante: EventProductVariant, delta: number) =>
    setQuantidades((atual) => {
      const maximo = maximoDaOpcao(variante);
      const antes = Math.min(atual[variante.id!] ?? 0, maximo);
      return {
        ...atual,
        [variante.id!]: Math.min(maximo, Math.max(0, antes + delta)),
      };
    });

  return {
    linhas,
    /** O corpo da compra */
    itens: linhas.map(({ variantId, quantidade }) => ({
      variantId,
      quantity: quantidade,
    })),
    unidades: linhas.reduce((soma, l) => soma + l.quantidade, 0),
    total: linhas.reduce((soma, l) => soma + l.preco * l.quantidade, 0),
    doProduto,
    alterar,
  };
}

export type Sacola = ReturnType<typeof useSacola>;
