import { ReactNode } from 'react';
import { Box, Checkbox, FormHelperText } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Controller, useFormContext } from 'react-hook-form';
import { COR_DA_MARCA } from '../../../themes/cores';
import { CadastroFormType } from '../constants';

interface MarcacaoProps {
  nome: 'sensitiveDataConsent' | 'aceitouTermos';
  /** Com contorno, que acende quando marcada */
  emCaixa?: boolean;
  children: ReactNode;
}

/** Uma autorização: a caixa de marcar com o texto inteiro clicável */
export function Marcacao({ nome, emCaixa = false, children }: MarcacaoProps) {
  const { control } = useFormContext<CadastroFormType>();

  return (
    <Controller
      name={nome}
      control={control}
      render={({ field: { onChange, value, ref }, fieldState: { error } }) => (
        <div>
          <Box
            component="label"
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1,
              fontSize: 14,
              lineHeight: 1.5,
              cursor: 'pointer',
              ...(emCaixa && {
                p: 1.5,
                border: 1,
                borderRadius: '10px',
                borderColor: value ? 'primary.main' : 'border',
                backgroundColor: value
                  ? alpha(COR_DA_MARCA.lilas, 0.14)
                  : 'transparent',
                transition: 'border-color .2s, background-color .2s',
              }),
            }}
          >
            <Checkbox
              checked={!!value}
              inputRef={ref}
              onChange={(evento) => onChange(evento.target.checked)}
              inputProps={{ 'aria-invalid': !!error }}
              sx={{
                p: 0,
                // o desenho da caixa já tem folga em volta
                mt: '-2px',
                ...(error && { color: 'error.main' }),
              }}
            />
            <span>{children}</span>
          </Box>
          {error && (
            <FormHelperText
              error
              role="alert"
              sx={{ ml: 4, fontSize: 13, fontWeight: 500 }}
            >
              {error.message}
            </FormHelperText>
          )}
        </div>
      )}
    />
  );
}
