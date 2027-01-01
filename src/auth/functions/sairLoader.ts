import { redirect } from 'react-router-dom';
import { apiClient } from '../../config/lib/axios/api-client';
import { clearSession } from '../session';

/**
 * O "Sair" é uma rota para passar pelos avisos de saída das telas: a sessão só
 * acaba depois que a pessoa confirma que pode perder (ou salvou) o que editava.
 */
export function sairLoader() {
  // encerra a sessão no servidor: sem isto o token seguiria valendo até
  // vencer. O token vai à mão porque o `clearSession` abaixo roda antes do
  // interceptor ler o localStorage; se falhar, a saída local segue igual
  const token = localStorage.getItem('access_token');
  if (token) {
    apiClient
      .post('/auth/logout', null, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .catch(() => undefined);
  }
  // só as chaves da sessão: o `clear()` daqui também apagava o tema escolhido
  clearSession();
  return redirect('/login');
}
