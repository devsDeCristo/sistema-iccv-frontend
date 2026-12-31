import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Button, Stack } from '@mui/material';
import { toast } from 'react-toastify';
import { RegisterUsersFormType, User } from '../../../types/user';
import { BarraDeSalvar } from '../../admin/users/components/barraDeSalvar';
import { Form } from '../../admin/users/components/form';
import { formValuesToUserPayload } from '../../admin/users/utils';
import { mensagemDoErro, usePutMe } from '../api';
import { JanelaDoEmail } from './janelaDoEmail';

type Cadastro = ReturnType<typeof formValuesToUserPayload>;

interface MeusDadosProps {
  /** Vazio enquanto o cadastro não chega */
  eu?: User;
  onSalvar: () => void;
}

/**
 * Os dados do próprio cadastro. O CPF fica travado; trocar o e-mail pede a
 * senha atual antes de salvar — o servidor exige as duas coisas de qualquer
 * forma (`PUT /users/me`), a tela só avisa antes.
 */
function MeusDados({ eu, onSalvar }: MeusDadosProps) {
  const {
    handleSubmit,
    formState: { isDirty },
  } = useFormContext<RegisterUsersFormType>();
  const { mutate: salvar, isLoading: salvando } = usePutMe();
  /** O cadastro à espera da senha, quando o e-mail mudou */
  const [esperando, setEsperando] = useState<Cadastro | null>(null);
  const [erroDaSenha, setErroDaSenha] = useState<string>();

  const enviar = (cadastro: Cadastro, currentPassword?: string) =>
    salvar(
      { ...cadastro, ...(currentPassword && { currentPassword }) },
      {
        onSuccess: () => {
          setEsperando(null);
          toast.success('Dados atualizados.');
          onSalvar();
        },
        onError: (erro) => {
          const mensagem = mensagemDoErro(
            erro,
            'Não foi possível salvar. Tente novamente.'
          );
          // a senha errada volta para o campo da janela, não para um aviso solto
          if (currentPassword) setErroDaSenha(mensagem);
          else toast.error(mensagem);
        },
      }
    );

  const aoEnviar = (dados: RegisterUsersFormType) => {
    const cadastro = formValuesToUserPayload(dados);

    if (
      cadastro.email.trim().toLowerCase() === eu?.email.trim().toLowerCase()
    ) {
      enviar(cadastro);
      return;
    }
    setErroDaSenha(undefined);
    setEsperando(cadastro);
  };

  return (
    <>
      <Stack
        component="form"
        noValidate
        gap={2}
        onSubmit={handleSubmit(aoEnviar, () =>
          toast.error('Confira os campos destacados.')
        )}
      >
        <Form cpfTravado readOnly={!eu} carregando={!eu} />
        {eu && (
          <BarraDeSalvar
            recado={isDirty ? 'Alterações ainda não salvas' : undefined}
          >
            <Button type="submit" variant="contained" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          </BarraDeSalvar>
        )}
      </Stack>

      {/* fora do formulário: o envio da janela não pode chegar nele */}
      {esperando && eu && (
        <JanelaDoEmail
          de={eu.email}
          para={esperando.email.trim()}
          salvando={salvando}
          erro={erroDaSenha}
          onMudarSenha={() => setErroDaSenha(undefined)}
          onConfirmar={(senha) => enviar(esperando, senha)}
          onFechar={() => setEsperando(null)}
        />
      )}
    </>
  );
}

export { MeusDados };
