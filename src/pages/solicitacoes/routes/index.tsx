import { Route } from 'react-router-dom';
import { TemaDoModulo } from '../../../components/temaDoModulo';
import { sobDemanda } from '../../../utils/sobDemanda';

const Solicitacoes = sobDemanda(() => import('..'), 'Solicitacoes');

/** A tela do membro, na área do participante */
function RoutesSolicitacoes() {
  return (
    <Route element={<TemaDoModulo modulo="solicitacoes" />}>
      <Route path="/solicitacoes" element={<Solicitacoes />} />
    </Route>
  );
}

export { RoutesSolicitacoes };
