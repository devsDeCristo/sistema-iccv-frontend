import { MutableRefObject, useEffect, useRef } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * Sair da oferta de produtos sem seguir perde o pagamento combinado: o que foi
 * escolhido ali iria no mesmo link do ingresso. Dá para comprar depois pela
 * página do evento, mas como compra separada — então qualquer saída antes de
 * seguir para o pagamento é confirmada: menu, voltar do navegador, seta da
 * faixa.
 *
 * @param naOferta a oferta de produtos está na tela
 * @param esperando o pagamento foi para outra aba; não há saída pelo roteador
 */
export function useSaidaDaOferta(
  naOferta: boolean,
  esperando: MutableRefObject<boolean>
) {
  /**
   * Ref, e não estado: quem libera a saída é o próprio fluxo, que navega logo
   * em seguida, e o bloqueador precisa ler o valor já atualizado nesse
   * instante, sem esperar outro render.
   */
  const liberada = useRef(false);
  const segurar = () => esperando.current || (naOferta && !liberada.current);

  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      segurar() && currentLocation.pathname !== nextLocation.pathname
  );

  // recarregar ou fechar a aba não passa pelo roteador: o navegador só deixa
  // mostrar o aviso genérico dele
  useEffect(() => {
    const avisar = (evento: BeforeUnloadEvent) => {
      if (!segurar()) return;
      evento.preventDefault();
      evento.returnValue = '';
    };

    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
    // `segurar` lê as refs na hora; só `naOferta` vem do render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naOferta]);

  // esperando o pagamento, a janela de espera tem o "Desistir", e o aviso de
  // saída da oferta não caberia aqui
  useEffect(() => {
    if (bloqueio.state === 'blocked' && esperando.current) bloqueio.reset?.();
  }, [bloqueio, esperando]);

  return {
    liberar: () => {
      liberada.current = true;
    },
    perguntando: bloqueio.state === 'blocked' && !esperando.current,
    ficar: () => bloqueio.reset?.(),
    sair: () => bloqueio.proceed?.(),
  };
}
