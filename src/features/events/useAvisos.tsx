import { useCallback, useRef, useState } from 'react';
import { SxProps, Theme } from '@mui/material';
import { Aviso, JanelaDeAviso } from './components/janelaDeAviso';

/**
 * Os avisos da inscrição e da loja, um de cada vez. `avisar` resolve com
 * `true` no botão principal e `false` no outro, no Esc e no clique fora;
 * `janela` é o elemento a pôr na tela.
 */
export function useAvisos(sx?: SxProps<Theme>) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [aberto, setAberto] = useState(false);
  const responder = useRef<((resposta: boolean) => void) | null>(null);

  const avisar = useCallback(
    (novo: Aviso) =>
      new Promise<boolean>((resolve) => {
        responder.current = resolve;
        setAviso(novo);
        setAberto(true);
      }),
    []
  );

  const fechar = (resposta: boolean) => {
    setAberto(false);
    responder.current?.(resposta);
    responder.current = null;
  };

  // o aviso continua guardado ao fechar: a janela some com o texto dela
  const janela = aviso && (
    <JanelaDeAviso
      {...aviso}
      open={aberto}
      onConfirmar={() => fechar(true)}
      onRecusar={() => fechar(false)}
      sx={sx}
    />
  );

  return { avisar, janela };
}
