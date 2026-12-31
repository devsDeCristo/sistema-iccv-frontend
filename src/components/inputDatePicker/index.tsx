import { TextFieldProps } from '@mui/material';
import { DatePicker, DatePickerProps } from '@mui/x-date-pickers';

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
  );
};

export { InputDatePicker };
