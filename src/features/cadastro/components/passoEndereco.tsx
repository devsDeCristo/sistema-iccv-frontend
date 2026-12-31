import { Box, Button, InputAdornment } from '@mui/material';
import { LockOutlined } from '@mui/icons-material';
import { useFormContext } from 'react-hook-form';
import { SimboloCarregando } from '../../../components/loading/simbolo';
import { formatState, formatZipCode } from '../../../utils';
import {
  CampoDoCep,
  useEnderecoPeloCep,
} from '../../admin/users/useEnderecoPeloCep';
import { CadastroFormType } from '../constants';
import { Campo } from './campo';

/** O CEP vem primeiro: digitado inteiro, ele preenche e trava o resto */
export function PassoEndereco() {
  const { watch } = useFormContext<CadastroFormType>();
  const { travados, buscandoCep, aoDigitarCep, destravar } =
    useEnderecoPeloCep();

  // `readOnly`, e não `disabled`: assim o texto continua legível, na ordem do
  // teclado e lido pelo leitor de tela. O cadeado diz por que não dá para mudar
  const travaDo = (campo: CampoDoCep) =>
    travados[campo]
      ? {
          InputProps: {
            readOnly: true,
            endAdornment: (
              <InputAdornment position="end">
                <LockOutlined
                  titleAccess="Preenchido pelo CEP"
                  sx={{ fontSize: 18, color: 'text.secondary' }}
                />
              </InputAdornment>
            ),
          },
          sx: {
            '& .MuiInputBase-root': { backgroundColor: 'action.hover' },
            '& .MuiInputBase-input': { color: 'text.secondary' },
          },
        }
      : {};

  return (
    <>
      <Box className="linha cep">
        <Campo
          nome="zipCode"
          label="CEP"
          placeholder="00000-000"
          autoComplete="postal-code"
          inputProps={{ inputMode: 'numeric', maxLength: 9 }}
          value={formatZipCode(watch('zipCode'))}
          aoDigitar={aoDigitarCep}
          InputProps={{
            endAdornment: buscandoCep && (
              <InputAdornment
                position="end"
                role="status"
                aria-label="Buscando o endereço"
              >
                <SimboloCarregando tamanho={28} />
              </InputAdornment>
            ),
          }}
        />
        {/* texto livre de propósito: cabe "s/n" e "120-A" */}
        <Campo nome="number" label="Número" placeholder="120 ou s/n" />
      </Box>
      <Campo nome="street" label="Rua" {...travaDo('street')} />
      <Campo nome="neighborhood" label="Bairro" {...travaDo('neighborhood')} />
      <Box className="linha cidade">
        <Campo nome="city" label="Cidade" {...travaDo('city')} />
        <Campo
          nome="state"
          label="Estado"
          placeholder="UF"
          mascara={(valor) => formatState(valor)?.toUpperCase()}
          {...travaDo('state')}
        />
      </Box>
      {/* a consulta erra e desatualiza: sem isto, o endereço errado que veio
          dela não teria como ser corrigido */}
      {Object.values(travados).some(Boolean) && (
        <Button
          variant="text"
          onClick={destravar}
          sx={{
            alignSelf: 'flex-start',
            my: -1,
            minHeight: { xs: 44, lg: 32 },
            fontSize: 14,
          }}
        >
          Endereço errado? Editar manualmente
        </Button>
      )}
    </>
  );
}
