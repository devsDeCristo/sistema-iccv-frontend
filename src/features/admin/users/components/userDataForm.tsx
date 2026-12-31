import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Stack } from '@mui/material';
import { Form } from './form';
import { useGetUsers } from '../api/getUsers';
import { usePutUser } from '../api/putUser';
import { CADASTRO_PREENCHIDO_SCHEMA } from '../constants';
import { formValuesToUserPayload, userToFormValues } from '../utils';
import { RegisterUsersFormType, User } from '../../../../types/user';

interface UserDataFormProps {
  userId: string;
  /** Quem embute tem o botão que abre a edição e sabe que ela está aberta */
  editando: boolean;
  setEditando: (editando: boolean) => void;
}

/**
 * Os dados do usuário em leitura, com edição sob demanda: é o miolo da tela de
 * detalhes, embutível em outro fluxo. O posto de foto do check-in usa para
 * conferir e corrigir os dados com o inscrito antes de tirar a foto.
 */
function UserDataForm({ userId, editando, setEditando }: UserDataFormProps) {
  const { data, isLoading, refetch } = useGetUsers(
    { userId },
    { enabled: !!userId }
  );
  const usuario = data as User | undefined;

  const methods = useForm<RegisterUsersFormType>({
    resolver: zodResolver(CADASTRO_PREENCHIDO_SCHEMA),
    defaultValues: userToFormValues(usuario),
  });

  // troca de usuário ou dado recém-salvo: o form volta a refletir o servidor e
  // a edição fecha, para ninguém continuar digitando sobre valores antigos
  useEffect(() => {
    methods.reset(userToFormValues(usuario));
    setEditando(false);
  }, [usuario]);

  const { mutateAsync: salvarUsuario, isLoading: salvando } = usePutUser();

  const onSubmit = async (valores: RegisterUsersFormType) => {
    try {
      await salvarUsuario({
        userId,
        data: formValuesToUserPayload(valores),
      });
      await refetch();
      setEditando(false);
    } catch {
      // erros já são exibidos por handleResponseThrowError
    }
  };

  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit(onSubmit)}>
        <Form readOnly={!editando} carregando={isLoading} />
        {editando && (
          <Stack
            direction="row"
            justifyContent="flex-end"
            gap={1}
            sx={{ mt: 2, '& > button': { flex: { xs: 1, sm: 'none' } } }}
          >
            <Button
              size="large"
              disabled={salvando}
              onClick={() => {
                methods.reset(userToFormValues(usuario));
                setEditando(false);
              }}
            >
              Cancelar
            </Button>
            <Button
              size="large"
              variant="contained"
              type="submit"
              disabled={salvando}
            >
              {salvando ? 'Salvando...' : 'Salvar dados'}
            </Button>
          </Stack>
        )}
      </form>
    </FormProvider>
  );
}

export { UserDataForm };
