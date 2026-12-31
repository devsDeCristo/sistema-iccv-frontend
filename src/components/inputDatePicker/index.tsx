import { TextFieldProps } from '@mui/material';
import { DatePicker, DatePickerProps } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { ptBR as textosPtBR } from '@mui/x-date-pickers/locales';
import { ptBR } from 'date-fns/locale';

interface InputDatePickerProps {
  label: string;
  errorMessage?: string;
  /** o asterisco no rótulo, como nos outros campos */
  required?: boolean;
  /** O que o campo de texto precisar além do que já vem daqui */
  textFieldProps?: TextFieldProps;
}

const InputDatePicker = ({
  label,
  errorMessage,
  required,
  textFieldProps,
  ...rest
}: InputDatePickerProps & DatePickerProps<Date>) => {
  return (
    // aqui, e não no `main`: só as telas com campo de data pagam por ele
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      // sem o locale, o calendário sai em inglês
      adapterLocale={ptBR}
      // os textos do calendário e o "DD/MM/AAAA" do campo vazio
      localeText={
        textosPtBR.components.MuiLocalizationProvider.defaultProps.localeText
      }
    >
      <DatePicker
        sx={{
          width: '100%',
        }}
        format="dd/MM/yyyy"
        slotProps={{
          textField: {
            error: !!errorMessage,
            helperText: errorMessage,
            required,
            ...textFieldProps,
          },
        }}
        label={label}
        {...rest}
      />
    </LocalizationProvider>
  );
};

export { InputDatePicker };
