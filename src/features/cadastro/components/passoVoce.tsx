import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Controller, useFormContext } from 'react-hook-form';
import { InputDatePicker } from '../../../components/inputDatePicker';
import { COR_DA_MARCA } from '../../../themes/cores';
import { formatCPF } from '../../../utils';
import { campoDaEntrada, rotuloNaBorda } from '../../login/components/estilos';
import { CadastroFormType } from '../constants';
import { ehMenor } from '../utils';
import { Campo } from './campo';

/** Quem é a pessoa: o que o crachá e a inscrição usam */
export function PassoVoce() {
  const { control, watch } = useFormContext<CadastroFormType>();

  return (
    <>
      <Campo nome="fullName" label="Nome completo" autoComplete="name" />
      <Campo
        nome="badgeName"
        label="Nome do crachá"
        placeholder="Como você gosta de ser chamado"
        inputProps={{ maxLength: 24 }}
      />
      <Box className="linha">
        <Campo
          nome="cpf"
          label="CPF"
          placeholder="000.000.000-00"
          inputProps={{ inputMode: 'numeric' }}
          mascara={formatCPF}
        />
        <Controller
          name="birthday"
          control={control}
          render={({ field: { onChange, value, ref }, fieldState }) => (
            <InputDatePicker
              label="Nascimento"
              // abre pelo ano: sem isso o calendário mostra o mês de hoje com
              // o dia marcado, e o "OK" gravava a data do dia
              openTo="year"
              views={['year', 'month', 'day']}
              disableFuture
              value={value}
              onChange={onChange}
              inputRef={ref}
              errorMessage={fieldState.error?.message}
              textFieldProps={{
                className: 'rotulo-na-borda',
                InputLabelProps: rotuloNaBorda,
              }}
              sx={campoDaEntrada}
            />
          )}
        />
      </Box>

      {ehMenor(watch('birthday')) && (
        <Box
          sx={{
            p: 2,
            borderRadius: '10px',
            backgroundColor: alpha(COR_DA_MARCA.lilas, 0.18),
          }}
        >
          <Campo nome="guardianName" label="Nome do responsável" />
          <Typography
            sx={{ mt: 1, mx: 1.5, fontSize: 13, color: 'text.secondary' }}
          >
            Menores de 18 anos precisam de um responsável.
          </Typography>
        </Box>
      )}
    </>
  );
}
