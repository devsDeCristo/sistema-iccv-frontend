import { useEffect, useState } from 'react';
import { FieldValues, useFormContext } from 'react-hook-form';

/**
 * Quais cartões da lista estão abertos, pela posição: a lista muda de tamanho
 * e de ordem, e quem muda avisa por `mudar`. No começo só
 * o primeiro; o cartão novo nasce aberto, e o que tem erro se abre quando o formulário é conferido.
 */
export function useAbertos(lista: string, total: number) {
  const {
    formState: { errors, submitCount },
  } = useFormContext<FieldValues>();
  const [marcados, setMarcados] = useState<boolean[]>(() =>
    Array.from({ length: total }, (_, i) => !i)
  );
  const abertos = Array.from({ length: total }, (_, i) => marcados[i] ?? true);

  useEffect(() => {
    const erros = errors[lista] as unknown as unknown[] | undefined;
    if (!submitCount || !erros) return;
    setMarcados((atual) =>
      Array.from({ length: total }, (_, i) => !!erros[i] || (atual[i] ?? true))
    );
  }, [submitCount]);

  return {
    abertos,
    alternar: (i: number) =>
      setMarcados(abertos.map((aberto, k) => (k === i ? !aberto : aberto))),
    mudar: (muda: (abertos: boolean[]) => boolean[]) =>
      setMarcados(muda(abertos)),
  };
}
