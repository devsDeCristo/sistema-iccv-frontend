import { ReactNode } from 'react';
import { Alert, Button, Typography } from '@mui/material';
import { ResponsiveModal } from '../responsiveModal';

type ConfirmModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Desenho em cima do título (ver `ResponsiveModal`) */
  arte?: ReactNode;
  message: ReactNode;
  onConfirm: () => void;
  /** Rótulos para quando "Confirmar" e "Cancelar" não dizem o que acontece */
  confirmLabel?: string;
  cancelLabel?: string;
  /** O que a pessoa precisa saber antes de confirmar, em destaque */
  alerta?: ReactNode;
  /** O que não volta atrás (excluir, tirar): o botão fica vermelho */
  perigo?: boolean;
};

function ConfirmModal({
  open,
  onClose,
  title,
  arte,
  message,
  onConfirm,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  alerta,
  perigo = false,
}: ConfirmModalProps) {
  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={title}
      arte={arte}
      maxWidth="xs"
      actions={
        <>
          <Button size="large" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            size="large"
            variant="contained"
            color={perigo ? 'error' : 'primary'}
            onClick={onConfirm}
            autoFocus
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {alerta && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {alerta}
        </Alert>
      )}
      <Typography
        component="div"
        sx={{
          fontSize: 14,
          color: 'text.secondary',
          '& strong': { fontWeight: 600, color: 'text.primary' },
        }}
      >
        {message}
      </Typography>
    </ResponsiveModal>
  );
}

export { ConfirmModal };
