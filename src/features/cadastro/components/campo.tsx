import { ChangeEvent } from 'react';
import { TextFieldProps } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { CampoDaEntrada } from '../../login/components/pecas';
import { CadastroFormType } from '../constants';

type CampoDeTexto = {
  [K in keyof CadastroFormType]-?: CadastroFormType[K] extends
    string | undefined
    ? K
    : never;
}[keyof CadastroFormType];

type CampoProps = Omit<TextFieldProps, 'name' | 'label' | 'onChange'> & {
  nome: CampoDeTexto;
  label: string;
  opcional?: boolean;
  /** A máscara do que foi digitado */
  mascara?: (valor: string) => string | undefined;
  /** No lugar de só guardar o valor (o CEP também busca o endereço) */
  aoDigitar?: (valor: string, guarda: (valor: string) => void) => void;
};

/** Um campo do cadastro, já ligado ao formulário e ao aviso de erro dele */
export function Campo({
  nome,
  mascara,
  aoDigitar,
  value: mostrado,
  ...props
}: CampoProps) {
  const { control } = useFormContext<CadastroFormType>();

  return (
    <Controller
      name={nome}
      control={control}
      render={({ field: { onChange, value, ref }, fieldState: { error } }) => (
        <CampoDaEntrada
          inputRef={ref}
          value={mostrado ?? value ?? ''}
          error={!!error}
          errorMessage={error?.message}
          onChange={(evento: ChangeEvent<HTMLInputElement>) => {
            const digitado = evento.target.value;
            if (aoDigitar) aoDigitar(digitado, onChange);
            else onChange(mascara ? (mascara(digitado) ?? '') : digitado);
          }}
          {...props}
        />
      )}
    />
  );
}
