import { useEffect, useState } from 'react';

/**
 * A marca abre a tela e, logo depois, dá lugar à figura do primeiro passo.
 * `encerrar` adianta a troca: a pessoa já começou a preencher.
 */
export function useAbertura() {
  const [abrindo, setAbrindo] = useState(true);
  useEffect(() => {
    if (!abrindo) return;
    const espera = setTimeout(() => setAbrindo(false), 4300);
    return () => clearTimeout(espera);
  }, [abrindo]);
  return { abrindo, encerrar: () => setAbrindo(false) };
}
