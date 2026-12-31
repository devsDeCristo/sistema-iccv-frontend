import { Alert, Button, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useDeleteEvent } from '../api/deleteEvent';
import { Event } from '../types';
import { EventoNaJanela } from './pecasDaLista';

/** O que a pessoa digita para liberar o botão */
const PALAVRA_DE_CONFIRMACAO = 'APAGAR';

/**
 * Apagar evento não se desfaz e não é rotina. O que vai junto está escrito, e a
 * palavra digitada separa o clique da intenção: no menu, "Excluir" fica a um
 * pixel das outras ações.
 */
function ModalDeleteEvent({
  evento,
  onFechar,
}: {
  /** evento escolhido; `null` fecha a janela */
  evento: Event | null;
  onFechar: () => void;
}) {
  const [confirmacao, setConfirmacao] = useState('');
  const { mutate: apagar, isLoading } = useDeleteEvent({
    onSuccess: () => onFechar(),
  });

  useEffect(() => {
    if (evento) setConfirmacao('');
  }, [evento]);

  // o servidor recusa: nem pede a palavra
  const temInscritos = !!evento?.users;
  const liberado =
    !temInscritos &&
    confirmacao.trim().toUpperCase() === PALAVRA_DE_CONFIRMACAO &&
    !isLoading;

  return (
    <ResponsiveModal
      open={!!evento}
      onClose={onFechar}
      disableClose={isLoading}
      title="Apagar evento?"
      maxWidth="xs"
      actions={
        <>
          <Button size="large" onClick={onFechar} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            color="error"
            disabled={!liberado}
            onClick={() =>
              evento && apagar({ eventId: evento.id, eventName: evento.name })
            }
          >
            {isLoading ? 'Apagando…' : 'Apagar evento'}
          </Button>
        </>
      }
    >
      {evento && <EventoNaJanela event={evento} />}
      <Typography sx={{ my: 1.5, fontSize: 14, color: 'text.secondary' }}>
        Vão junto os grupos e regras de inscrição, quartos, equipes, lista de
        espera, produtos e o histórico de cobrança.{' '}
        <Typography
          component="b"
          sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
        >
          Não há como desfazer.
        </Typography>
      </Typography>
      {temInscritos ? (
        <Alert severity="warning">
          Evento com inscritos não pode ser apagado.
        </Alert>
      ) : (
        <TextField
          fullWidth
          autoFocus
          autoComplete="off"
          value={confirmacao}
          onChange={(evt) => setConfirmacao(evt.target.value)}
          label={`Digite ${PALAVRA_DE_CONFIRMACAO} para confirmar`}
          disabled={isLoading}
        />
      )}
    </ResponsiveModal>
  );
}

export { ModalDeleteEvent };
