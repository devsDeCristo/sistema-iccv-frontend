import { Route } from 'react-router-dom';
import { MyRegisters } from '..';
import { TemaDoModulo } from '../../../components/temaDoModulo';

function RoutesMyRegisters() {
  return (
    <Route element={<TemaDoModulo modulo="eventos" />}>
      <Route path="/minhasInscricoes" element={<MyRegisters />} />
    </Route>
  );
}

export { RoutesMyRegisters };
