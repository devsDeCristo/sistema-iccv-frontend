import { useLocation, useNavigate } from 'react-router-dom';

import { useEffect } from 'react';
// import { setBearerToken } from '../../config/lib/axios/api-client';
import { usePermission } from '../../hooks/usePermission';
import {
  takeContaBloqueada,
  takeSessionExpired,
  takeSessaoEncerrada,
} from '../../auth/session';
import { toast } from 'react-toastify';
import { useRole } from '../../hooks/useRole';
import { GOOGLE_CLIENT_ID } from '../../components/botaoDoGoogle';
import { TelaDeEntrada } from '../../features/login/components/telaDeEntrada';

function Login() {
  const navigate = useNavigate();
  const { key } = useLocation();

  useEffect(() => {
    // quem chegou aqui por sessão vencida merece saber o motivo: o redirect
    // recarrega a aplicação, então o aviso viaja pelo sessionStorage
    // as duas chaves são lidas sempre, para nenhuma sobrar para o próximo login
    const bloqueada = takeContaBloqueada();
    const expirou = takeSessionExpired();
    const encerrada = takeSessaoEncerrada();
    if (bloqueada) {
      toast.error('Sua conta está bloqueada. Fale com a organização.');
    } else if (encerrada === 'INATIVIDADE') {
      toast.info(
        'Sua sessão expirou depois de 2 horas sem uso. Entre novamente para continuar.'
      );
    } else if (encerrada) {
      toast.info('Sua sessão foi encerrada. Entre novamente para continuar.');
    } else if (expirou) {
      toast.info('Sua sessão expirou. Entre novamente para continuar.');
    }
    // com um token vencido, o efeito de baixo sai daqui e o loader devolve para
    // cá sem remontar a tela: só a `key` da rota muda
  }, [key]);

  useEffect(() => {
    const permission = usePermission();
    const { canAccessAdminArea } = useRole();

    if (!permission) return;

    // os dois ifs eram independentes, então o segundo sempre vencia
    // e mandava o admin para a área de usuário
    navigate(canAccessAdminArea ? '/admin/inicio' : '/eventos');
  }, []);

  return (
    <TelaDeEntrada
      titulo="Bem-vindo de volta"
      subtitulo={
        <>
          Entre com seu CPF e senha
          {GOOGLE_CLIENT_ID ? ', ou com o Google,' : ''} para acompanhar seus
          eventos e inscrições.
        </>
      }
    />
  );
}

export { Login };
