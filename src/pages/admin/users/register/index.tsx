import { Header } from '../../../../components/header';
import { useForm, FormProvider } from 'react-hook-form';
import { IconeUsuarios } from '../../../../components/iconeDoModulo';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { PageStyle } from '../../../../components/pageStyle';
import { BarraDeSalvar } from '../../../../features/admin/users/components/barraDeSalvar';
import { MolduraDoCadastro } from '../../../../features/admin/users/components/molduraDoCadastro';
import { Voltar } from '../../../../features/admin/users/components/voltar';
import { Form } from '../../../../features/admin/users/components/form';
import { Box, Button } from '@mui/material';
import { Check } from '@mui/icons-material';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ENUM_OPTION_LEADERSHIP_POSITION,
  GET_USERS,
  CADASTRO_PREENCHIDO_SCHEMA,
} from '../../../../features/admin/users/constants';
import { consentimentoParaEnvio } from '../../../../features/admin/users/utils';
import { RegisterUsersFormType } from '../../../../types/user';
import { removeMask } from '../../../../utils';
import { usePostCreateUserPeloPainel } from '../../../../features/admin/users/api/postUser';
import { useNavigate } from 'react-router-dom';
import { queryClient } from '../../../../config/lib/react-query/query-client';

function RegisterUser() {
  const DEFAULT_VALUES: RegisterUsersFormType = {
    fullName: '',
    cpf: '',
    birthday: null,
    cellphone: '',
    emergencyContact: '',
    email: '',
    worker: 1,
    profession: '',
    zipCode: '',
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    state: '',
    hypertensive: 0,
    diabetes: 0,
    sensitiveDataConsent: false,
    consentimentoOriginal: false,
    notes: '',
    leadershipPosition: '',
    indicatedBy: '',
    religion: '',
    congregation: '',
    pastorName: '',
  };
  const navigate = useNavigate();

  const methods = useForm<RegisterUsersFormType>({
    resolver: zodResolver(CADASTRO_PREENCHIDO_SCHEMA),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    mutate: mutatePostCreateUser,
    isLoading,
    isSuccess,
  } = usePostCreateUserPeloPainel({
    onSuccess: () => queryClient.invalidateQueries(GET_USERS),
  });

  function onSubmitForm(data: RegisterUsersFormType) {
    const {
      sensitiveDataConsent: _consentimento,
      consentimentoOriginal: _original,
      ...valores
    } = data;
    const formatData = {
      ...valores,
      ...consentimentoParaEnvio(data),
      worker: !!data.worker,
      hypertensive: !!data.hypertensive,
      diabetes: !!data.diabetes,
      cellphone: removeMask(data.cellphone),
      cpf: removeMask(data.cpf),
      emergencyContact: data.emergencyContact
        ? removeMask(data.emergencyContact)
        : undefined,
      profession: data.profession,
      zipCode: data.zipCode === '' ? undefined : data.zipCode,
      street: data.street === '' ? undefined : data.street,
      number: data.number === '' ? undefined : data.number,
      indicatedBy: data.indicatedBy === '' ? undefined : data.indicatedBy,
      religion: data.religion === '' ? undefined : data.religion,
      congregation: data.congregation === '' ? undefined : data.congregation,
      pastorName: data.pastorName === '' ? undefined : data.pastorName,
      notes: data.notes === '' ? undefined : data.notes,
      leadershipPosition:
        data.leadershipPosition ===
          ENUM_OPTION_LEADERSHIP_POSITION.NOT_POSITION ||
        data.leadershipPosition === ''
          ? undefined
          : data.leadershipPosition,
      role: 5,
    };
    mutatePostCreateUser(formatData);
  }

  const vaiParaALista = () => navigate('/admin/usuarios');

  return (
    <PageStyle>
      <Header
        title="Novo usuário"
        modulo="usuarios"
        description="Cadastre uma pessoa no sistema"
        acimaDoTitulo={<Voltar semHistorico="/admin/usuarios">Usuários</Voltar>}
      />
      <FormProvider {...methods}>
        <form noValidate onSubmit={methods.handleSubmit(onSubmitForm)}>
          <MolduraDoCadastro>
            <Form />
            <BarraDeSalvar>
              <Button variant="contained" type="submit" disabled={isLoading}>
                {isLoading ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
            </BarraDeSalvar>
          </MolduraDoCadastro>
        </form>
      </FormProvider>

      <ResponsiveModal
        open={isSuccess}
        onClose={vaiParaALista}
        title="Cadastro efetuado com sucesso"
        maxWidth="xs"
        actions={
          <Button variant="contained" onClick={vaiParaALista}>
            Voltar para usuários
          </Button>
        }
      >
        <Box
          sx={{
            position: 'relative',
            width: 'fit-content',
            mx: 'auto',
            p: 1,
            '@keyframes chegaOVisto': { from: { transform: 'scale(0)' } },
          }}
        >
          <IconeUsuarios sx={{ display: 'block', fontSize: 72 }} />
          <Check
            sx={{
              position: 'absolute',
              right: -4,
              bottom: 0,
              width: 32,
              height: 32,
              p: 0.75,
              borderRadius: '50%',
              color: 'background.paper',
              backgroundColor: 'success.main',
              border: '3px solid',
              borderColor: 'background.paper',
              boxSizing: 'content-box',
              animation:
                'chegaOVisto .5s .25s cubic-bezier(.3, 1.7, .5, 1) backwards',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
        </Box>
      </ResponsiveModal>
    </PageStyle>
  );
}

export { RegisterUser };
