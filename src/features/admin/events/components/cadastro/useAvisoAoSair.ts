import { useEffect } from 'react';

/** O navegador pergunta antes de fechar ou recarregar com algo por salvar */
export function useAvisoAoSair(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const segurar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', segurar);
    return () => window.removeEventListener('beforeunload', segurar);
  }, [ativo]);
}
