import { Box, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Controller, useFormContext } from 'react-hook-form';
import { LoginFormType } from '../types';
import { formatCPF } from '../../../utils';
import { CampoDaEntrada, OlhoDaSenha } from './pecas';

export type CampoDoLogin = 'cpf' | 'senha';

interface FormLoginProps {
  mostrarSenha: boolean;
  aoAlternarSenha: () => void;
  /** Em que campo a pessoa está; `null` ao sair dele */
  aoFocar: (campo: CampoDoLogin | null) => void;
}

function FormLogin({ mostrarSenha, aoAlternarSenha, aoFocar }: FormLoginProps) {
  const {
    control,
    formState: { errors },
  } = useFormContext<LoginFormType>();

  return (
    <>
      <Controller
        name="cpf"
        control={control}
        render={({ field: { onChange, onBlur, value, ref } }) => (
          <CampoDaEntrada
            label="CPF"
            placeholder="000.000.000-00"
            autoComplete="username"
            value={value ?? ''}
            inputRef={ref}
            error={!!errors.cpf}
            errorMessage={errors.cpf?.message}
            onChange={(event) => onChange(formatCPF(event.target.value))}
            onFocus={() => aoFocar('cpf')}
            onBlur={() => {
              onBlur();
              aoFocar(null);
            }}
            inputProps={{ inputMode: 'numeric' }}
          />
        )}
      />

      <Box
        sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 0.75 }}
      >
        <Link
          component={RouterLink}
          to="/esqueci-senha"
          underline="hover"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: { xs: 44, lg: 32 },
            fontSize: 14,
            color: 'text.primary',
          }}
        >
          Esqueci minha senha
        </Link>
      </Box>

      <Controller
        name="password"
        control={control}
        render={({ field: { onChange, onBlur, value, ref } }) => (
          <CampoDaEntrada
            label="Senha"
            autoComplete="current-password"
            value={value ?? ''}
            inputRef={ref}
            error={!!errors.password}
            errorMessage={errors.password?.message}
            onChange={onChange}
            onFocus={() => aoFocar('senha')}
            onBlur={() => {
              onBlur();
              aoFocar(null);
            }}
            type={mostrarSenha ? 'text' : 'password'}
            InputProps={{
              endAdornment: (
                <OlhoDaSenha
                  aberta={mostrarSenha}
                  aoAlternar={aoAlternarSenha}
                />
              ),
            }}
          />
        )}
      />
    </>
  );
}

export { FormLogin };
