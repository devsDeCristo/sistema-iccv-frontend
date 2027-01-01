import { useEffect } from 'react';
import { hasSession } from '../../../../../auth/session';

/** O navegador pergunta antes de fechar ou recarregar com algo por salvar */
export function useAvisoAoSair(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const segurar = (e: BeforeUnloadEvent) => {
      // sessão vencida: ficar não salvaria nada, e seguraria a ida ao login
      if (!hasSession()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', segurar);
    return () => window.removeEventListener('beforeunload', segurar);
  }, [ativo]);
}
