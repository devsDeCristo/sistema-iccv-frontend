import { ComponentType, lazy, LazyExoticComponent } from 'react';

/**
 * `lazy` para o export nomeado: a tela vira um arquivo próprio, baixado só
 * quando alguém a abre.
 */
export const sobDemanda = <
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  M extends Record<N, ComponentType<any>>,
  N extends string,
>(
  carregar: () => Promise<M>,
  nome: N
) =>
  lazy(async () => ({
    default: (await carregar())[nome],
  })) as LazyExoticComponent<M[N]>;
