import { Header } from '../../../../components/header';
import { useForm, FormProvider } from 'react-hook-form';
import { Buscando } from '../../../../components/loading';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { PageStyle } from '../../../../components/pageStyle';
import { Form } from '../../../../features/admin/users/components/form';
import { Button } from '@mui/material';
import { EditOutlined } from '@mui/icons-material';
import { useRole } from '../../../../hooks/useRole';
import { zodResolver } from '@hookform/resolvers/zod';
import { CADASTRO_PREENCHIDO_SCHEMA } from '../../../../features/admin/users/constants';
import {
  formValuesToUserPayload,
  userToFormValues,
} from '../../../../features/admin/users/utils';
import { RegisterUsersFormType, User } from '../../../../types/user';
import { useLocation, useParams } from 'react-router-dom';
import { useGetUsers } from '../../../../features/admin/users/api/getUsers';
import { Suspense, useEffect, useState } from 'react';
import { usePutUser } from '../../../../features/admin/users/api/putUser';
import { InputPhoto } from '../../../../features/admin/users/components/inputPhoto';
import { usePostProfilePhotoUser } from '../../../../features/admin/users/api/postProfilePhotoUser';
import { AvisoDeSaida } from '../../../../features/admin/users/components/avisoDeSaida';
import { BarraDeSalvar } from '../../../../features/admin/users/components/barraDeSalvar';
import { MolduraDoCadastro } from '../../../../features/admin/users/components/molduraDoCadastro';
import { Voltar } from '../../../../features/admin/users/components/voltar';
import { WebcamModal } from '../../../../features/admin/users/components/webcamModal';
import { sobDemanda } from '../../../../utils/sobDemanda';

const RecorteDaFoto = sobDemanda(
  () => import('../../../../features/profile/components/recorteDaFoto'),
  'RecorteDaFoto'
);

function EditUser() {
  const { id = '' } = useParams();
  const { isSuperAdmin, isAdmin } = useRole();
  const [isOpenWebcamModal, setIsOpenWebcamModal] = useState(false);
  // a tela abre em leitura; "Editar" libera os inputs
  const [isEditing, setIsEditing] = useState(false);
  /** A foto escolhida, ainda na janela de ajuste */
  const [ajustando, setAjustando] = useState<File | null>(null);
  /** Os dados já conferidos, à espera do "sim" */
  const [aSalvar, setASalvar] = useState<RegisterUsersFormType | null>(null);
  const [cancelando, setCancelando] = useState(false);
  // foto fica pendente até o submit — quem envia é o botão "Salvar"
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(
    undefined
  );
  const {
    data,
    refetch,
    isLoading: isLoadingUser,
    isError,
  } = useGetUsers({ userId: id });
  const userData = data as User;

  const DEFAULT_VALUES: RegisterUsersFormType = userToFormValues(userData);

  const methods = useForm<RegisterUsersFormType>({
    resolver: zodResolver(CADASTRO_PREENCHIDO_SCHEMA),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    methods.reset(DEFAULT_VALUES);
  }, [data]);

  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const { mutateAsync: mutatePutUser, isLoading: isSavingUser } = usePutUser();
  const { mutateAsync: mutatePostProfilePhotoUser, isLoading: isSavingPhoto } =
    usePostProfilePhotoUser();

  function onSelectPhoto(file: File) {
    setIsOpenWebcamModal(false);
    setAjustando(file);
  }

  function onUsePhoto(file: File) {
    setAjustando(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  // react-router guarda o índice da entrada atual no history state
  const hasHistoryToGoBack = (window.history.state?.idx ?? 0) > 0;

  function onCancelEdit() {
    methods.reset(DEFAULT_VALUES);
    setPhotoFile(null);
    setPhotoPreview(undefined);
    setIsEditing(false);
  }

  async function onSubmitForm(data: RegisterUsersFormType) {
    const formatData = formValuesToUserPayload(data);

    try {
      await mutatePutUser({
        userId: id,
        data: formatData,
      });

      if (photoFile) {
        const formData = new FormData();
        formData.append('photo', photoFile);
        await mutatePostProfilePhotoUser({ userId: id, data: formData });
      }

      setPhotoFile(null);
      setIsEditing(false);
      await refetch();
      return true;
    } catch {
      // erros já são exibidos por handleResponseThrowError
      return false;
    }
  }

  /** O "Salvar e sair" já é a confirmação: daqui vai direto */
  const salvarAoSair = () =>
    new Promise<boolean>((resolve) => {
      methods.handleSubmit(
        (dados) => resolve(onSubmitForm(dados)),
        () => {
          toast.error('Confira os campos destacados.');
          resolve(false);
        }
      )();
    });

  const salvando = isSavingUser || isSavingPhoto;
  const temAlteracao = methods.formState.isDirty || !!photoFile;
  const daLista =
    useLocation().state?.daLista || (isSuperAdmin && !hasHistoryToGoBack);

  return (
    <PageStyle>
      <Header
        title="Detalhes"
        modulo="usuarios"
        description={
          isLoadingUser ? (
            <Buscando>Buscando o cadastro</Buscando>
          ) : (
            userData?.fullName
          )
        }
        // aberta direto pelo endereço, a volta do admin da igreja é Membros: a
        // lista de usuários é só do super admin
        acimaDoTitulo={
          <Voltar
            semHistorico={isSuperAdmin ? '/admin/usuarios' : '/admin/membros'}
          >
            {daLista ? 'Usuários' : 'Voltar'}
          </Voltar>
        }
      >
        {!isEditing && userData && (
          <Button
            variant="contained"
            startIcon={<EditOutlined />}
            onClick={() => setIsEditing(true)}
          >
            Editar
          </Button>
        )}
      </Header>

      <WebcamModal
        isOpen={isOpenWebcamModal}
        onClose={() => setIsOpenWebcamModal(false)}
        onSelectPhoto={onSelectPhoto}
      />
      {ajustando && (
        <Suspense fallback={null}>
          <RecorteDaFoto
            arquivo={ajustando}
            onFechar={() => setAjustando(null)}
            onConfirmar={onUsePhoto}
          />
        </Suspense>
      )}

      <AvisoDeSaida temAlteracao={temAlteracao} onSalvar={salvarAoSair} />
      {aSalvar && (
        <ConfirmModal
          open
          title="Salvar alterações?"
          message={
            <>
              O cadastro de <strong>{userData?.fullName}</strong> será
              atualizado com o que você mudou.
            </>
          }
          confirmLabel="Salvar"
          cancelLabel="Voltar"
          onClose={() => setASalvar(null)}
          onConfirm={() => {
            setASalvar(null);
            onSubmitForm(aSalvar);
          }}
        />
      )}
      {cancelando && (
        <ConfirmModal
          open
          perigo
          title="Cancelar alterações?"
          message="O que você mudou e ainda não salvou será perdido."
          confirmLabel="Descartar"
          cancelLabel="Continuar editando"
          onClose={() => setCancelando(false)}
          onConfirm={() => {
            setCancelando(false);
            onCancelEdit();
          }}
        />
      )}

      {isError ? (
        <EstadoVazio
          modulo="usuarios"
          titulo="Não deu para buscar o cadastro"
          acao={
            <Button variant="outlined" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          }
        />
      ) : (
        <FormProvider {...methods}>
          <form
            noValidate
            onSubmit={methods.handleSubmit((dados) => setASalvar(dados))}
          >
            <MolduraDoCadastro
              foto={
                <InputPhoto
                  nome={userData?.fullName ?? ''}
                  carregando={isLoadingUser}
                  profilePhoto={userData?.profilePhotoUrl}
                  previewPhoto={photoPreview}
                  onSelectPhoto={onSelectPhoto}
                  onOpenWebcam={() => setIsOpenWebcamModal(true)}
                  readOnly={!isEditing}
                />
              }
            >
              {/* o admin de evento edita o perfil, mas não o acesso da pessoa */}
              <Form
                readOnly={!isEditing}
                carregando={isLoadingUser}
                cpfTravado={!isAdmin}
                emailTravado={!isAdmin}
              />
              {isEditing && (
                <BarraDeSalvar
                  recado={
                    temAlteracao ? 'Alterações ainda não salvas' : undefined
                  }
                >
                  <Button
                    onClick={() =>
                      temAlteracao ? setCancelando(true) : onCancelEdit()
                    }
                    disabled={salvando}
                  >
                    Cancelar
                  </Button>
                  {temAlteracao && (
                    <Button
                      variant="contained"
                      type="submit"
                      disabled={salvando}
                    >
                      {salvando ? 'Salvando...' : 'Salvar'}
                    </Button>
                  )}
                </BarraDeSalvar>
              )}
            </MolduraDoCadastro>
          </form>
        </FormProvider>
      )}
    </PageStyle>
  );
}

export { EditUser };
