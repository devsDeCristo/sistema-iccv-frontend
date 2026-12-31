import { useState } from 'react';
import { TextFieldProps } from '@mui/material';
import { Input } from '../../../components/input';
import { OlhoDaSenha } from '../../login/components/pecas';

interface CampoDeSenhaProps {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  erro?: string;
  autoComplete: 'current-password' | 'new-password';
  autoFocus?: boolean;
  inputRef?: TextFieldProps['inputRef'];
}

/** Campo de senha com o botão de mostrar */
function CampoDeSenha({ onChange, erro, ...props }: CampoDeSenhaProps) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <Input
      required
      type={mostrar ? 'text' : 'password'}
      onChange={(evento) => onChange(evento.target.value)}
      error={!!erro}
      errorMessage={erro}
      InputProps={{
        endAdornment: (
          <OlhoDaSenha
            aberta={mostrar}
            aoAlternar={() => setMostrar((atual) => !atual)}
          />
        ),
      }}
      sx={{ '& .MuiInputAdornment-root svg': { fontSize: 20 } }}
      {...props}
    />
  );
}

export { CampoDeSenha };
