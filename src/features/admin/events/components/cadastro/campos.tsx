import { ReactNode } from 'react';
import {
  FieldValues,
  Path,
  useController,
  useFormContext,
} from 'react-hook-form';
import {
  Box,
  InputAdornment,
  TextField,
  TextFieldProps,
  Typography,
} from '@mui/material';
import ReactQuillEditor from '../../../../../components/reactQuillEditor';
import { sanitizeInteger, sanitizePrice } from '../../../../../utils';
import { Nota } from './pecas';

type CampoProps<T extends FieldValues> = Omit<TextFieldProps, 'name'> & {
  name: Path<T>;
  opcional?: boolean;
  /** À direita do nome: "39 de 100" */
  contador?: ReactNode;
  /** Do que foi digitado para o que o formulário guarda */
  converte?: (texto: string) => unknown;
};

/** Um campo de texto do formulário aberto, com o erro dele embaixo */
function Campo<T extends FieldValues>({
  name,
  label,
  opcional,
  contador,
  helperText,
  converte,
  ...rest
}: CampoProps<T>) {
  const {
    field: { ref, value, onChange, ...campo },
    fieldState: { error },
  } = useController<T>({ name });

  return (
    <TextField
      fullWidth
      {...campo}
      value={value ?? ''}
      inputRef={ref}
      onChange={({ target }) =>
        onChange(converte ? converte(target.value) : target.value)
      }
      label={
        label && (
          <>
            {label}
            {opcional && <Nota>opcional</Nota>}
            {contador && (
              <Box component="span" sx={{ float: 'right' }}>
                <Nota>{contador}</Nota>
              </Box>
            )}
          </>
        )
      }
      error={!!error}
      helperText={error?.message || helperText}
      sx={contador ? { '& > .MuiInputLabel-outlined': { width: '100%' } } : {}}
      {...rest}
    />
  );
}

/** Um preço em reais; vazio não é zero, e o formulário cobra */
function CampoDePreco<T extends FieldValues>(props: CampoProps<T>) {
  return (
    <Campo<T>
      type="number"
      placeholder="0,00"
      converte={sanitizePrice}
      // notação científica e sinal não fazem sentido em preço
      onKeyDown={(e) => {
        if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
      }}
      InputProps={{
        startAdornment: <InputAdornment position="start">R$</InputAdornment>,
      }}
      {...props}
    />
  );
}

/** Uma quantidade: vagas ou estoque; vazio guarda nulo */
function CampoDeQuantidade<T extends FieldValues>(props: CampoProps<T>) {
  return (
    <Campo<T>
      converte={(texto) => {
        const limpo = sanitizeInteger(texto);
        return limpo === '' ? null : Number(limpo);
      }}
      inputProps={{ inputMode: 'numeric', 'aria-label': props['aria-label'] }}
      {...props}
    />
  );
}

/** Um texto com formatação, no editor do sistema */
function CampoDeTexto<T extends FieldValues>({
  name,
  titulo,
}: {
  name: Path<T>;
  /** Sem ele, o bloco em volta já diz o que é */
  titulo?: string;
}) {
  const { resetField } = useFormContext<T>();
  const {
    field: { value, onChange },
    formState: { defaultValues },
  } = useController<T>({ name });

  return (
    <Box>
      {titulo && (
        <Typography sx={{ mb: 0.5, fontSize: 14, fontWeight: 500 }}>
          {titulo}
          <Nota>opcional</Nota>
        </Typography>
      )}
      <ReactQuillEditor
        value={value}
        onChange={(...[html, , quem]: any[]) =>
          // ao abrir, o editor reescreve o HTML do jeito dele: isso não é
          // mudança de quem edita
          quem === 'api' && value === (defaultValues as any)?.[name]
            ? resetField(name, { defaultValue: html })
            : onChange(html)
        }
      />
    </Box>
  );
}

export { Campo, CampoDePreco, CampoDeQuantidade, CampoDeTexto };
