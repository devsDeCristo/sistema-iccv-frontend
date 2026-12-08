import { DatePicker, DatePickerProps } from '@mui/x-date-pickers';

interface InputDatePickerProps {
  label: string;
  errorMessage?: string;
  /** o asterisco no rótulo, como nos outros campos */
  required?: boolean;
}

const InputDatePicker = ({
  label,
  errorMessage,
  required,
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
        },
      }}
      label={label}
      {...rest}
    />
  );
};

export { InputDatePicker };
