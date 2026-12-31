import { Route } from 'react-router-dom';
import { sobDemanda } from '../../../utils/sobDemanda';

const Login = sobDemanda(() => import('..'), 'Login');
const ForgotPassword = sobDemanda(
  () => import('../forgotPassword'),
  'ForgotPassword'
);

function RoutesLogin() {
  return (
    <>
      <Route path="/login" element={<Login />} />
      <Route path="/esqueci-senha" element={<ForgotPassword />} />
    </>
  );
}

export { RoutesLogin };
