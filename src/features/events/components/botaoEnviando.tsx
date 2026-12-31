import { Button, ButtonProps } from '@mui/material';
import { SimboloCarregando } from '../../../components/loading';

interface BotaoEnviandoProps extends ButtonProps {
  /** Trabalhando: a coroa e "Enviando..." no lugar do texto */
  enviando?: boolean;
  /** O que ele diz enquanto espera */
  frase?: string;
}

/** O botão principal que, ao enviar, mostra que está trabalhando */
function BotaoEnviando({
  enviando = false,
  frase = 'Enviando...',
  disabled,
  startIcon,
  children,
  sx,
  ...props
}: BotaoEnviandoProps) {
  return (
    <Button
      variant="contained"
      disabled={disabled || enviando}
      startIcon={
        enviando ? <SimboloCarregando tamanho={28} umaCor /> : startIcon
      }
      {...props}
      sx={[
        // trabalhando não é proibido: continua com a cor dele
        enviando && {
          '&.Mui-disabled': {
            backgroundColor: 'var(--cheio, #F26B4A)',
            color: 'var(--sobreCheio, #16141B)',
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {enviando ? <span role="status">{frase}</span> : children}
    </Button>
  );
}

export { BotaoEnviando };
