import { useEffect, useState } from 'react';
import { Alert, Button, LinearProgress, Stack } from '@mui/material';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { User } from '../../../../types/user';
import { semAcento } from '../../../../utils';
import { useGetUsers } from '../api/getUsers';
import { usePutMoveUserFromEvent } from '../api/putMoveUserFromEvent';
import { GET_EVENT_USERS, GET_EVENT_USERS_WAITLIST } from '../constants';

interface ModalSendUserEventProps {
  /** Quem sai da espera; nulo fecha a janela */
  user: User | null;
  eventId: string;
  onClose: () => void;
}

/** Quem está na espera entra no lugar de um inscrito do mesmo grupo */
function ModalSendUserEvent({
  user,
  eventId,
  onClose,
}: ModalSendUserEventProps) {
  const [busca, setBusca] = useState('');
  const [sai, setSai] = useState('');

  useEffect(() => {
    if (user) return;
    setBusca('');
    setSai('');
  }, [user]);

  const grupo = user?.groupsRegistration?.[0];
  const { data, isLoading } = useGetUsers(
    { eventId },
    { enabled: !!eventId && !!user }
  );
  const doGrupo = ((data as User[]) ?? []).filter((inscrito) =>
    inscrito.groupsRegistration?.some(({ id }) => id === grupo?.id)
  );
  const achados = doGrupo.filter(({ fullName }) =>
    semAcento(fullName).includes(semAcento(busca))
  );

  const { mutate: trocar, isLoading: trocando } = usePutMoveUserFromEvent({
    onSuccess: () => {
      queryClient.invalidateQueries(GET_EVENT_USERS_WAITLIST);
      queryClient.invalidateQueries(GET_EVENT_USERS);
      onClose();
    },
  });

  return (
    <ResponsiveModal
      open={!!user}
      onClose={onClose}
      disableClose={trocando}
      maxWidth="xs"
      fullHeight
      title="Registrar no evento"
      subtitulo={user && `${user.fullName} entra em ${grupo?.name}`}
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={trocando}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            disabled={!sai || trocando}
            onClick={() =>
              user &&
              trocar({
                idEvent: eventId,
                idUserRemoved: sai,
                idUser: user.id,
                rule: grupo?.roles[0]?.id,
              })
            }
          >
            {trocando ? 'Trocando…' : 'Trocar'}
          </Button>
        </>
      }
    >
      <Stack gap={1.5}>
        <Alert severity="warning">
          Quem você marcar sai do evento e dá o lugar. A inscrição segue as
          regras do ingresso, e a troca não poderá ser desfeita.
        </Alert>
        <CampoDeBusca
          valor={busca}
          onChange={setBusca}
          exemplo="No lugar de quem?"
          rotulo="Buscar quem dá o lugar"
          sx={{ flex: 'none' }}
        />
        {isLoading && <LinearProgress />}
        <Stack gap={1} role="radiogroup" aria-label="No lugar de quem?">
          {achados.map(({ id, fullName, badgeName, profilePhotoUrl }) => (
            <CartaoDeEscolha
              key={id}
              marcado={id === sai}
              onEscolher={() => setSai(id)}
              titulo={fullName}
              apoio={badgeName}
              figura={
                <UserAvatar
                  name={fullName}
                  photoUrl={profilePhotoUrl}
                  disablePreview
                  sx={{ width: 32, height: 32, fontSize: 12 }}
                />
              }
            />
          ))}
        </Stack>
        {!isLoading && !achados.length && (
          <EstadoVazio solto titulo="Ninguém encontrado">
            Só aparece quem está inscrito neste grupo.
          </EstadoVazio>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalSendUserEvent };
