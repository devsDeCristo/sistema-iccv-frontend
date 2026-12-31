import { useState } from 'react';
import { Alert, Link } from '@mui/material';
import { ErrorOutline } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { useFormContext } from 'react-hook-form';
import { OlhoDaSenha, RegrasDaSenha } from '../../login/components/pecas';
import { CadastroFormType } from '../constants';
import { Campo } from './campo';
import { Marcacao } from './marcacao';

interface PassoAcessoProps {
  /** O servidor recusou: já existe conta com este CPF */
  cpfJaExiste: boolean;
  /** Para onde vai o "Entre com a sua senha" */
  entrar: { para: string; estado?: unknown };
}

/** A senha, que não faz parte dos dados: nas outras telas ela não se troca */
export function PassoAcesso({ cpfJaExiste, entrar }: PassoAcessoProps) {
  const [mostrar, setMostrar] = useState(false);
  const { watch } = useFormContext<CadastroFormType>();
  const [cpf, senha, repetida] = watch(['cpf', 'password', 'confirmPassword']);
  const campoDeSenha = {
    type: mostrar ? 'text' : 'password',
    autoComplete: 'new-password',
  };

  return (
    <>
      {cpfJaExiste && (
        <Alert
          severity="warning"
          icon={<ErrorOutline />}
          sx={{
            lineHeight: 1.45,
            '& a': { color: 'inherit', fontWeight: 600 },
          }}
        >
          <strong>Este CPF já tem cadastro.</strong>{' '}
          <Link component={RouterLink} to={entrar.para} state={entrar.estado}>
            Entre com a sua senha
          </Link>{' '}
          ou{' '}
          <Link component={RouterLink} to="/esqueci-senha">
            recupere o acesso
          </Link>
          .
        </Alert>
      )}
      {/* o gerenciador de senhas precisa saber de quem é a senha nova */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={cpf}
        readOnly
        hidden
      />
      <Campo
        nome="password"
        label="Senha"
        {...campoDeSenha}
        InputProps={{
          endAdornment: (
            <OlhoDaSenha
              aberta={mostrar}
              aoAlternar={() => setMostrar((atual) => !atual)}
            />
          ),
        }}
      />
      <Campo
        nome="confirmPassword"
        label="Digite a senha novamente"
        {...campoDeSenha}
      />
      <RegrasDaSenha senha={senha} repetida={repetida} />
      <Marcacao nome="aceitouTermos">
        Li e aceito os{' '}
        <Link
          component={RouterLink}
          to="/termos"
          target="_blank"
          rel="noopener"
          sx={{ fontWeight: 600 }}
        >
          Termos de Uso
        </Link>
        . Se este cadastro for de menor de idade, declaro ser o responsável
        legal por ele.
      </Marcacao>
    </>
  );
}
