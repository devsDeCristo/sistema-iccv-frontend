import { Route } from 'react-router-dom';
import { TemaDoModulo } from '../../../components/temaDoModulo';
import { sobDemanda } from '../../../utils/sobDemanda';

const MyRegisters = sobDemanda(() => import('..'), 'MyRegisters');

function RoutesMyRegisters() {
  return (
    <Route element={<TemaDoModulo modulo="eventos" />}>
      <Route path="/minhasInscricoes" element={<MyRegisters />} />
    </Route>
  );
}

export { RoutesMyRegisters };
