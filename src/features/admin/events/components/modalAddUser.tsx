import {
  Autocomplete,
  Backdrop,
  Box,
  Button,
  CircularProgress,
  Fade,
  Grid,
  Modal,
  TextField,
  Typography,
} from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { GET_EVENT_USERS } from '../constants';
import { User } from '../../../../types/user';
import { usePostRegisterUserInEvent } from '../api/postRegisterUserInEvent';
import Swal from 'sweetalert2';
import { comSelo } from '../../../../components/temaDosAlertas/comSelo';
import { useEffect, useState } from 'react';
import { buscaValida, useBuscarPessoas } from '../../membros/api';
import { PessoaEncontrada } from '../../membros/types';

interface ModalAddUserProps {
  open: boolean;
  handleClose: () => void;
  eventId: string;
  usersAdded: User[];
  roleRegistrationId?: string;
  roleName?: string;
  /** a igreja do evento: a busca de pessoas é a de Membros, por igreja */
  churchId?: string | null;
}

/**
 * Inscreve pessoas pelo painel. A busca é a mesma de Membros, no servidor:
 * CPF completo ou nome e sobrenome, até 20 por vez e CPF pela metade. Nada é
 * listado antes — carregar o cadastro inteiro deixaria qualquer admin
 * folheando todo mundo, com CPF completo.
 */

function ModalAddUserOnEvent({
  open,
  handleClose,
  eventId = '',
  usersAdded = [],
  roleRegistrationId,
  roleName,
  churchId = null,
}: ModalAddUserProps) {
  const [loading, setLoading] = useState(false);
  const style = {
    position: 'absolute' as 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 400,
    color: '#000',
    bgcolor: 'background.paper',
    boxShadow: 14,
    p: 4,
  };
  const { control, reset, handleSubmit } = useForm();

  const [busca, setBusca] = useState('');
  const [enviada, setEnviada] = useState('');

  // a busca vai ao servidor: espera a pessoa parar de digitar
  useEffect(() => {
    const id = setTimeout(() => setEnviada(busca), 300);
    return () => clearTimeout(id);
  }, [busca]);

  useEffect(() => {
    if (open) return;
    setBusca('');
    setEnviada('');
  }, [open]);

  const { data: encontradas = [], isFetching } = useBuscarPessoas(
    open ? churchId : null,
    enviada
  );
  const opcoes = buscaValida(enviada) ? encontradas : [];
  const jaInscrito = (p: PessoaEncontrada) =>
    usersAdded.some((u) => u.id === p.id);

  const { mutate: mutateRegisterUserInEvent } =
    usePostRegisterUserInEvent({
      onSuccess: () => {
        // Caso 3: tudo ficou em lista de espera

        Swal.fire({
          title: comSelo('Inscrito!', 'Inscrição(ões) realizada(s) com sucesso!'),
          text: 'O(s) usuário(s) foram inscritos no evento com sucesso.',
          icon: 'success',
          confirmButtonText: 'OK',
        });
        queryClient.invalidateQueries([GET_EVENT_USERS, { eventId }]);
      },

      onError: () => {
        Swal.fire({
          title: 'Erro!',
          text: 'Ocorreu um erro ao realizar a inscrição, tente novamente.',
          icon: 'error',
          confirmButtonText: 'OK',
        });
      },
    });

  const onSubimitAddUserOnEvent = async (data: any) => {
    const users: PessoaEncontrada[] = data.user || [];
    setLoading(true);


    for (const user of users) {
      await new Promise((resolve, reject) => {
        mutateRegisterUserInEvent(
          {
            eventId,
            userId: user.id,
            data: {
              roleId: roleRegistrationId ? [roleRegistrationId] : [],
            },
          },
          {
            onSuccess: resolve,
            onError: reject,
          }
        );
      });
    }
    setLoading(false);
    handleClose();
  };

  return (
    <Modal
      aria-labelledby="transition-modal-title"
      aria-describedby="transition-modal-description"
      open={open}
      onClose={() => {
        reset();
        handleClose();
      }}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
      slotProps={{
        backdrop: {
          timeout: 500,
        },
      }}
      sx={{
        '& .MuiBox-root': { borderRadius: 1 },
      }}
    >
      <>
      {loading && (
        <>
        <Typography>Cadastrando usuário(s)... </Typography>
        <CircularProgress aria-label="Loading…" /></>
      )}
      {!loading && (
      <Fade in={open}>
        <Box sx={style}>
          <Typography id="transition-modal-title" variant="h6" component="h2">
            Adicionar usuário(s) ao grupo: {roleName}
          </Typography>
          <form onSubmit={handleSubmit(onSubimitAddUserOnEvent)}>
            <Grid mb={2}>
              <Grid item xs={12} mt={2}>
                <Controller
                  control={control}
                  name="user"
                  render={({ field: { onChange, value } }) => (
                    <Autocomplete
                      multiple
                      size="small"
                      options={opcoes}
                      value={value || []}
                      inputValue={busca}
                      onInputChange={(_, valor, motivo) =>
                        motivo !== 'reset' && setBusca(valor)
                      }
                      onChange={(_, escolhidas) => {
                        onChange(escolhidas);
                        setBusca('');
                      }}
                      // o filtro é o do servidor
                      filterOptions={(x) => x}
                      loading={isFetching}
                      isOptionEqualToValue={(o, v) => o.id === v.id}
                      getOptionLabel={(o) => o.fullName}
                      // há homônimos: a chave é o id, não o nome
                      getOptionKey={(o) => o.id}
                      getOptionDisabled={jaInscrito}
                      noOptionsText={
                        buscaValida(busca)
                          ? 'Ninguém encontrado'
                          : 'Digite o CPF completo ou nome e sobrenome'
                      }
                      loadingText="Buscando…"
                      renderOption={(props, o) => (
                        <li {...props} key={o.id}>
                          <Box>
                            <Typography variant="body2">
                              {o.fullName}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              CPF {o.cpf}
                              {jaInscrito(o) ? ' · já inscrito' : ''}
                            </Typography>
                          </Box>
                        </li>
                      )}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          placeholder="CPF ou nome e sobrenome"
                          helperText="CPF completo ou nome e sobrenome"
                        />
                      )}
                    />
                  )}
                />
              </Grid>
            </Grid>
            <Button type="submit" variant="contained" fullWidth>
              Cadastrar!
            </Button>
          </form>
        </Box>
      </Fade>
      )}</>
    </Modal>
  );
}

export { ModalAddUserOnEvent };
