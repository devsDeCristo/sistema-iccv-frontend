import { useFormContext } from 'react-hook-form';
import { formatPhoneNumber } from '../../../utils';
import { CadastroFormType } from '../constants';
import { ehMenor } from '../utils';
import { Campo } from './campo';

/** Por onde os avisos e a recuperação da senha chegam */
export function PassoContato() {
  const { watch } = useFormContext<CadastroFormType>();
  const telefone = {
    placeholder: '(00) 00000-0000',
    inputProps: { inputMode: 'tel' as const },
    mascara: formatPhoneNumber,
  };

  return (
    <>
      <Campo
        nome="email"
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
      />
      <Campo
        nome="cellphone"
        label="Celular"
        autoComplete="tel"
        {...telefone}
      />
      {/* o telefone do responsável é o mesmo dado: só muda o rótulo */}
      <Campo
        nome="emergencyContact"
        label={
          ehMenor(watch('birthday'))
            ? 'Telefone do responsável'
            : 'Contato de emergência'
        }
        {...telefone}
      />
      <Campo
        nome="profession"
        label="Profissão"
        autoComplete="organization-title"
      />
    </>
  );
}
