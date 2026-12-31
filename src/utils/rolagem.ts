/**
 * Quem rola a página: nas telas com menu é a área do conteúdo, e não a janela
 * (ver `pages/layout`).
 */
export function areaQueRola(elemento: HTMLElement): HTMLElement {
  let atual = elemento.parentElement;
  while (atual) {
    if (/auto|scroll/.test(getComputedStyle(atual).overflowY)) return atual;
    atual = atual.parentElement;
  }
  return document.documentElement;
}

/** A rolagem animada, ou direta para quem pediu menos movimento no aparelho */
export const jeitoDeRolar = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
