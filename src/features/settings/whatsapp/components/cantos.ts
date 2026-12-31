/** Os quatro cantos de uma mira, desenhados no fundo da caixa */
export const cantos = (cor: string) => ({
  background: ['0 0', '100% 0', '0 100%', '100% 100%']
    .flatMap((lugar) => [
      `linear-gradient(${cor} 0 0) ${lugar} / 22px 3px no-repeat`,
      `linear-gradient(${cor} 0 0) ${lugar} / 3px 22px no-repeat`,
    ])
    .join(', '),
});
