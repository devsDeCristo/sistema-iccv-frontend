import { ReactNode } from 'react';
import { Dialog, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { Close } from '@mui/icons-material';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { TelaDeEntrada } from './telaDeEntrada';

type Props = {
  open: boolean;
  onClose: () => void;
  titulo: string;
  subtitulo: ReactNode;
};

/**
 * O login num modal, por cima da página pública do evento. Para onde a pessoa
 * vai depois de entrar é a rota guardada (`rememberRoute`) por quem abriu.
 *
 * No celular, painel que sobe de baixo, só com o formulário: o evento segue
 * atrás. Daí para cima, o visual da tela de login.
 */
export function ModalDeEntrar({ open, onClose, titulo, subtitulo }: Props) {
  const theme = useTheme();
  // o mesmo corte do `ResponsiveModal`
  const celular = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });

  if (celular) {
    return (
      <ResponsiveModal open={open} onClose={onClose} mobileMode="bottomSheet">
        <TelaDeEntrada emModal semFoto titulo={titulo} subtitulo={subtitulo} />
      </ResponsiveModal>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      aria-label={titulo}
      PaperProps={{
        sx: {
          display: 'flex',
          overflowX: 'hidden',
          backgroundImage: 'none',
          borderRadius: 4,
        },
      }}
    >
      <IconButton
        aria-label="Fechar"
        onClick={onClose}
        sx={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 2,
          // no tablet ele fica sobre a foto; no desktop, sobre o formulário
          color: { xs: '#fff', md: 'text.secondary' },
        }}
      >
        <Close />
      </IconButton>
      <TelaDeEntrada emModal titulo={titulo} subtitulo={subtitulo} />
    </Dialog>
  );
}
