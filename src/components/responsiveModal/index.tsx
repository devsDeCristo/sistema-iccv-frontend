import { ReactNode } from 'react';
import { Close } from '@mui/icons-material';
import {
  Box,
  Dialog,
  DialogProps,
  IconButton,
  Stack,
  SxProps,
  Theme,
  Typography,
} from '@mui/material';

interface ResponsiveModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Desenho no alto da janela, de ponta a ponta, em cima do título */
  arte?: ReactNode;
  /** Embaixo do título: de quem ou de que evento é a janela */
  subtitulo?: ReactNode;
  /** Botões do rodapé */
  actions?: ReactNode;
  children: ReactNode;
  maxWidth?: DialogProps['maxWidth'];
  fullWidth?: boolean;
  /** Trava o fechar enquanto algo está rodando (ex.: gerando o PDF) */
  disableClose?: boolean;
  /** Repassado ao Dialog — serve para empilhar sobre outro modal */
  sx?: SxProps<Theme>;
  /**
   * No celular a janela já abre na altura máxima em vez de acompanhar o
   * conteúdo. Serve para conteúdo que rola (uma lista longa com busca), que
   * mudaria de tamanho a cada letra.
   */
  fullHeight?: boolean;
}

/**
 * A janela do sistema, a mesma no computador e no celular: centrada, com até
 * 90% da tela (a medida é do tema, ver `MuiDialog`). O título e os botões ficam
 * parados e só o meio rola.
 */
function ResponsiveModal({
  open,
  onClose,
  title,
  arte,
  subtitulo,
  actions,
  children,
  maxWidth = 'md',
  fullWidth = true,
  disableClose = false,
  sx,
  fullHeight = false,
}: ResponsiveModalProps) {
  const fechar = () => {
    if (!disableClose) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={fechar}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      sx={sx}
      PaperProps={{
        sx: fullHeight ? { height: { xs: '90dvh', sm: 'auto' } } : undefined,
      }}
    >
      {arte}
      {title && (
        <Stack
          component="header"
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1.5}
          sx={{
            flexShrink: 0,
            pl: { xs: 2, sm: 2.75 },
            pr: 1.5,
            py: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h2"
              sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3 }}
            >
              {title}
            </Typography>
            {subtitulo && (
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                {subtitulo}
              </Typography>
            )}
          </Box>
          <IconButton
            aria-label="Fechar"
            onClick={fechar}
            disabled={disableClose}
            sx={{ width: { xs: 44, lg: 40 }, height: { xs: 44, lg: 40 } }}
          >
            <Close sx={{ fontSize: 20 }} />
          </IconButton>
        </Stack>
      )}
      <Box
        sx={{
          px: { xs: 2, sm: 2.75 },
          py: 2,
          overflowY: 'auto',
          overflowX: 'hidden',
          overscrollBehavior: 'contain',
          flex: '1 1 auto',
          minHeight: 0,
        }}
      >
        {children}
      </Box>
      {actions && (
        <Stack
          component="footer"
          direction="row"
          justifyContent="flex-end"
          gap={1}
          sx={{
            flexShrink: 0,
            px: { xs: 2, sm: 2.75 },
            py: 1.5,
            borderTop: 1,
            borderColor: 'divider',
            // no celular os botões dividem a largura
            '& > .MuiButton-root': { flex: { xs: 1, sm: 'none' } },
          }}
        >
          {actions}
        </Stack>
      )}
    </Dialog>
  );
}

export { ResponsiveModal };
