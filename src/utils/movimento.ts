const { deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Navigator & {
  deviceMemory?: number;
};

/**
 * Celular de entrada e computador antigo: as artes que se mexem sem parar
 * aparecem prontas e paradas, como para quem pede menos movimento.
 */
export const APARELHO_FRACO = deviceMemory <= 4 || hardwareConcurrency <= 4;
