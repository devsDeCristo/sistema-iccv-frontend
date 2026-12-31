import { Alert, Button, Stack, Typography } from '@mui/material';
import { useMutation } from 'react-query';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { User } from '../../../../types/user';
import { useRemoveUserFromEvent } from '../api/deleteUser';
import { GET_EVENT_USERS } from '../constants';

interface ModalRemoverDoGrupoProps {
  /** Quem sai; nulo fecha a janela */
  user: User | null;
  grupo: string;
  eventId: string;
  onClose: () => void;
}

/**
 * Tira a pessoa do grupo aberto e apaga o pagamento do ingresso dele (com os
 * produtos comprados junto). Quem já pagou perde o registro, e o dinheiro não
 * volta sozinho. Em análise conta como pago; o gratuito, não.
 */
function ModalRemoverDoGrupo({
  user,
  grupo,
  eventId,
  onClose,
}: ModalRemoverDoGrupoProps) {
  const { mutateAsync: remover } = useRemoveUserFromEvent();
  const inscricao = user?.groupsRegistration?.find(
    ({ name }) => name === grupo
  );
  const ultimoGrupo = (user?.groupsRegistration?.length ?? 0) <= 1;
  const jaPagou = (inscricao?.roles ?? []).some(
    (regra: { paymentStatus?: string; pagoSemCobranca?: boolean }) =>
      ['PAID', 'IN_ANALYSIS'].includes(regra.paymentStatus ?? '') &&
      !regra.pagoSemCobranca
  );

  const { mutate, isLoading, isError, reset } = useMutation(
    () =>
      remover({
        idEvent: eventId,
        idUser: user!.id.toString(),
        roleRegistrationId: inscricao!.roles[0].id,
      }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(GET_EVENT_USERS);
        onClose();
      },
    }
  );
  const fechar = () => {
    reset();
    onClose();
  };

  return (
    <ResponsiveModal
      open={!!user}
      onClose={fechar}
      disableClose={isLoading}
      maxWidth="xs"
      title={
        jaPagou
          ? 'Esta pessoa já pagou a inscrição'
          : `Remover do grupo ${grupo}?`
      }
      subtitulo={user?.fullName}
      actions={
        <>
          {/* com pagamento, um Enter distraído não pode apagar dinheiro */}
          <Button
            size="large"
            onClick={fechar}
            disabled={isLoading}
            autoFocus={jaPagou}
          >
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            color="error"
            onClick={() => mutate()}
            disabled={isLoading || !inscricao?.roles?.[0]?.id}
            autoFocus={!jaPagou}
          >
            {isLoading
              ? 'Removendo…'
              : jaPagou
                ? 'Remover mesmo assim'
                : 'Remover do grupo'}
          </Button>
        </>
      }
    >
      <Stack gap={1.5}>
        <Typography sx={{ fontSize: 14 }}>
          {ultimoGrupo
            ? 'É o único grupo dela: ela sai do evento.'
            : 'Ela continua inscrita nos outros grupos.'}{' '}
          Esta ação não poderá ser desfeita.
        </Typography>
        {jaPagou && (
          <Alert severity="error">
            Ao remover, o pagamento do ingresso deste grupo (e dos produtos
            comprados junto) é apagado do sistema e some da Tesouraria. O
            dinheiro não é devolvido automaticamente: se houver devolução, ela é
            feita à parte.
          </Alert>
        )}
        {isError && (
          <Alert severity="error">
            Não foi possível remover do grupo. Tente novamente.
          </Alert>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalRemoverDoGrupo };
