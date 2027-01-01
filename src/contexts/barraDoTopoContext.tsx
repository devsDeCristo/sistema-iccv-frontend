import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

type Vaga = HTMLElement | null;

/**
 * A página que começa por uma capa de ponta a ponta (a do evento) sobe por
 * trás da barra: transparente enquanto a capa está no topo e com o fundo de
 * sempre depois que a página rola. `clara` é a transparente em cima de uma capa
 * clara, com os ícones escuros. Nulo nas outras páginas.
 */
type BarraNaCapa = 'transparente' | 'clara' | 'cheia' | null;

const BarraDoTopoContext = createContext<{
  vaga: Vaga;
  setVaga: Dispatch<SetStateAction<Vaga>>;
  naCapa: BarraNaCapa;
  setNaCapa: Dispatch<SetStateAction<BarraNaCapa>>;
} | null>(null);

/**
 * O lugar que a barra do topo reserva para a página: é nele que o seletor de
 * igreja aparece. Cada página continua dona do seu seletor (qual escopo, o que
 * muda ao trocar) e o desenha ali por um portal.
 */
export const BarraDoTopoProvider = ({ children }: { children: ReactNode }) => {
  const [vaga, setVaga] = useState<Vaga>(null);
  const [naCapa, setNaCapa] = useState<BarraNaCapa>(null);
  const valor = useMemo(
    () => ({ vaga, setVaga, naCapa, setNaCapa }),
    [vaga, naCapa]
  );

  return (
    <BarraDoTopoContext.Provider value={valor}>
      {children}
    </BarraDoTopoContext.Provider>
  );
};

/** Fora do layout (telas sem a barra), `null` */
export const useBarraDoTopo = () => useContext(BarraDoTopoContext);

/** Quanto a página rola até a barra deixar de ser transparente */
const FOLGA = 8;

/** Põe a barra do topo por cima da página, enquanto ela estiver aberta */
export function useBarraNaCapa(ligada: boolean, clara = false) {
  const setNaCapa = useBarraDoTopo()?.setNaCapa;

  useEffect(() => {
    const area = document.getElementById('layout-scroll');
    if (!ligada || !setNaCapa || !area) return;

    const olhar = () =>
      setNaCapa(
        area.scrollTop > FOLGA ? 'cheia' : clara ? 'clara' : 'transparente'
      );
    olhar();
    area.addEventListener('scroll', olhar, { passive: true });
    return () => {
      area.removeEventListener('scroll', olhar);
      setNaCapa(null);
    };
  }, [ligada, clara, setNaCapa]);
}
