import { ReactNode, useId } from 'react';
import { Box, Button, Dialog, SxProps, Theme, Typography } from '@mui/material';
import { WarningAmberRounded } from '@mui/icons-material';

/** O que a janela mostra e pergunta */
export interface Aviso {
  /** Em cima do título; sem ela, o triângulo de atenção */
  figura?: ReactNode;
  titulo: string;
  texto: string;
  confirmar: string;
  /** Com ele, a janela pergunta; sem, só avisa */
  recusar?: string;
  /** Mais do que o texto, embaixo dele */
  detalhes?: ReactNode;
  /** Só fecha pelos botões: a resposta não pode sair de um clique ao lado */
  soPelosBotoes?: boolean;
}

interface JanelaDeAvisoProps extends Aviso {
  open: boolean;
  onConfirmar: () => void;
  onRecusar: () => void;
  /** Esc e clique fora; sem ele, valem como recusar */
  onDispensar?: () => void;
  /** As cores do evento: a janela fica fora da página */
  sx?: SxProps<Theme>;
}

/**
 * A janela curta da inscrição e da loja: uma figura, o que aconteceu e o que
 * fazer agora. O botão em destaque é a escolha segura, e a que o Enter aciona.
 */
function JanelaDeAviso({
  open,
  figura,
  titulo,
  texto,
  confirmar,
  recusar,
  detalhes,
  soPelosBotoes = false,
  onConfirmar,
  onRecusar,
  onDispensar = onRecusar,
  sx,
}: JanelaDeAvisoProps) {
  const id = useId();

  return (
    <Dialog
      open={open}
      onClose={soPelosBotoes ? undefined : onDispensar}
      fullWidth
      maxWidth={false}
      aria-labelledby={`${id}titulo`}
      aria-describedby={`${id}texto`}
      PaperProps={{ sx: { maxWidth: 460 } }}
      sx={sx}
    >
      <Box
        sx={{
          display: 'grid',
          justifyItems: 'center',
          gap: 1,
          p: 2.5,
          // o carimbo passa um pouco da borda do ingresso
          overflowX: 'hidden',
          overflowY: 'auto',
          textAlign: 'center',
        }}
      >
        {figura ?? (
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 60,
              height: 60,
              mb: 0.75,
              borderRadius: '18px',
              color: 'warning.main',
              backgroundColor: (theme) =>
                `color-mix(in srgb, ${theme.palette.warning.main} 15%, transparent)`,
            }}
          >
            <WarningAmberRounded sx={{ fontSize: 32 }} />
          </Box>
        )}
        <Typography
          id={`${id}titulo`}
          component="h2"
          sx={{
            fontSize: 20,
            fontWeight: 600,
            lineHeight: 1.25,
            textWrap: 'balance',
          }}
        >
          {titulo}
        </Typography>
        <Typography id={`${id}texto`} color="text.secondary">
          {texto}
        </Typography>
        {detalhes}
      </Box>
      <Box
        sx={{
          flexShrink: 0,
          display: 'grid',
          gap: 1.25,
          px: 2.5,
          pb: 2,
          '& button': { minHeight: { xs: 44, lg: 40 } },
          '& button.Mui-focusVisible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: 2,
          },
        }}
      >
        {/* com o foco automático, a onda ficava pulsando na janela aberta */}
        <Button
          variant="contained"
          onClick={onConfirmar}
          autoFocus
          disableFocusRipple
        >
          {confirmar}
        </Button>
        {recusar && (
          <Button variant="outlined" onClick={onRecusar}>
            {recusar}
          </Button>
        )}
      </Box>
    </Dialog>
  );
}

export { JanelaDeAviso };
