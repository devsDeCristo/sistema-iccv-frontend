import { useCallback, useEffect, useRef, useState } from 'react';
import { areaQueRola, jeitoDeRolar } from '../../utils/rolagem';

/**
 * Qual seção de uma página longa está na tela, para os botões dos anos
 * acompanharem a rolagem — e o salto para uma delas.
 *
 * Cada seção se registra com `ref={registra(posicao)}`; a distância do topo ao
 * parar é o `scroll-margin-top` dela.
 */
export function useSecaoAtual(quantas: number) {
  const secoes = useRef<(HTMLElement | null)[]>([]);
  const [atual, setAtual] = useState(0);
  // depois de um clique vale a seção clicada, até a pessoa rolar por conta
  // própria: a última, curta, nunca chegaria sozinha ao alto da tela
  const escolhida = useRef<number | null>(null);

  useEffect(() => {
    const primeira = secoes.current[0];
    if (!primeira || quantas < 2) return;
    const area = areaQueRola(primeira);
    let pedido = 0;

    const confere = () => {
      pedido = 0;
      if (escolhida.current !== null) return setAtual(escolhida.current);
      const resto = area.scrollHeight - area.clientHeight;
      const linha =
        area.getBoundingClientRect().top +
        Math.min(area.clientHeight * 0.42, 420);
      const chegou = secoes.current
        .slice(0, quantas)
        .filter((secao) => secao && secao.getBoundingClientRect().top < linha);
      setAtual(
        area.scrollTop < 4
          ? 0
          : area.scrollTop > resto - 4
            ? quantas - 1
            : Math.max(0, chegou.length - 1)
      );
    };
    const aoRolar = () => {
      pedido = pedido || requestAnimationFrame(confere);
    };
    const solta = () => {
      escolhida.current = null;
    };
    area.addEventListener('scroll', aoRolar, { passive: true });
    area.addEventListener('wheel', solta, { passive: true });
    area.addEventListener('touchmove', solta, { passive: true });
    confere();
    return () => {
      cancelAnimationFrame(pedido);
      area.removeEventListener('scroll', aoRolar);
      area.removeEventListener('wheel', solta);
      area.removeEventListener('touchmove', solta);
    };
  }, [quantas]);

  const registra = useCallback(
    (posicao: number) => (elemento: HTMLElement | null) => {
      secoes.current[posicao] = elemento;
    },
    []
  );

  const vai = useCallback((posicao: number) => {
    const secao = secoes.current[posicao];
    if (!secao) return;
    escolhida.current = posicao;
    setAtual(posicao);
    if (posicao === 0) {
      areaQueRola(secao).scrollTo({ top: 0, behavior: jeitoDeRolar() });
    } else {
      secao.scrollIntoView({ block: 'start', behavior: jeitoDeRolar() });
    }
  }, []);

  return { atual, registra, vai };
}
