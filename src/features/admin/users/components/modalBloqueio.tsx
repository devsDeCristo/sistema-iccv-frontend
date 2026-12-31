import { alpha, Button, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { User } from '../../../../types/user';
import { formatDateTime } from '../../../../utils';
import { useBloquearConta, useDesbloquearConta } from '../api/acoesDaConta';

const MOTIVO_MAXIMO = 500;

type ModalBloqueioProps = {
  /** a pessoa escolhida; `null` fecha o diálogo */
  user: User | null;
  onFechar: () => void;
};

const mensagemDoErro = (erro: any) =>
  erro?.response?.data?.message || 'Não foi possível concluir. Tente de novo.';

/**
 * Bloquear ou desbloquear a conta, conforme a situação dela.
 *
 * Bloquear pede o motivo: ele fica só para o painel (a pessoa lê apenas
 * "Sua conta está bloqueada. Fale com a organização."), e é o que explica o
 * bloqueio a quem abrir a conta depois. Desbloquear mostra o motivo, quem e
 * quando bloqueou, para a decisão ser tomada sabendo o porquê.
 */
function ModalBloqueio({ user, onFechar }: ModalBloqueioProps) {
  const [motivo, setMotivo] = useState('');
  const bloqueio = user?.block ?? null;
  const bloquear = useBloquearConta();
  const desbloquear = useDesbloquearConta();
  const ocupado = bloquear.isLoading || desbloquear.isLoading;

  useEffect(() => {
    if (user) setMotivo('');
  }, [user]);

  const motivoValido = motivo.trim().length >= 3;

  const confirmar = () => {
    if (!user) return;
    if (bloqueio) {
      desbloquear.mutate(user.id, {
        onSuccess: () => {
          toast.success('Conta desbloqueada');
          onFechar();
        },
        onError: (erro) => {
          toast.error(mensagemDoErro(erro));
        },
      });
      return;
    }
    bloquear.mutate(
      { userId: user.id, reason: motivo.trim() },
      {
        onSuccess: () => {
          toast.success('Conta bloqueada');
          onFechar();
        },
        onError: (erro) => {
          toast.error(mensagemDoErro(erro));
        },
      }
    );
  };

  return (
    <ResponsiveModal
      open={!!user}
      onClose={onFechar}
      disableClose={ocupado}
      maxWidth="xs"
      title={bloqueio ? 'Desbloquear conta' : 'Bloquear conta'}
      subtitulo={user?.fullName}
      actions={
        <>
          <Button size="large" onClick={onFechar} disabled={ocupado}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            color={bloqueio ? 'success' : 'error'}
            disabled={ocupado || (!bloqueio && !motivoValido)}
            onClick={confirmar}
          >
            {bloqueio ? 'Desbloquear' : 'Bloquear'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        {bloqueio ? (
          <>
            <Stack
              gap={0.5}
              sx={{
                px: 2,
                py: 1.5,
                borderRadius: '10px',
                borderLeft: '4px solid',
                borderColor: 'error.main',
                backgroundColor: (theme) =>
                  alpha(theme.palette.error.main, 0.07),
                fontSize: 13,
                color: 'text.secondary',
                overflowWrap: 'anywhere',
              }}
            >
              Motivo do bloqueio
              <Typography sx={{ fontSize: 14, color: 'text.primary' }}>
                {bloqueio.reason}
              </Typography>
              <span>
                {bloqueio.blockedBy?.fullName
                  ? `Por ${bloqueio.blockedBy.fullName}, em `
                  : 'Em '}
                {formatDateTime(bloqueio.blockedAt)}
              </span>
            </Stack>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              A pessoa volta a entrar no sistema com a senha ou a conta Google
              dela.
            </Typography>
          </>
        ) : (
          <>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              A pessoa não consegue mais entrar no sistema, e quem estiver
              logado com esta conta é desconectado na hora. Inscrições e
              pagamentos que ela já tem continuam como estão.
            </Typography>
            <TextField
              label="Motivo"
              placeholder="Por que esta conta está sendo bloqueada"
              multiline
              minRows={3}
              fullWidth
              autoFocus
              value={motivo}
              disabled={ocupado}
              onChange={(evt) =>
                setMotivo(evt.target.value.slice(0, MOTIVO_MAXIMO))
              }
              helperText={`Só o painel vê. A pessoa recebe apenas "Sua conta está bloqueada. Fale com a organização." · ${motivo.length}/${MOTIVO_MAXIMO}`}
            />
          </>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalBloqueio };
