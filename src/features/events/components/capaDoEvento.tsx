import { useState } from 'react';
import { Box, SxProps, Theme } from '@mui/material';
import { fundoDoEvento } from '../identidadeDoEvento';

/** A foto da capa sai um pouco mais escura em todo lugar, igual nos dois temas */
export const FILTRO_DA_CAPA = 'brightness(.8)';
/** Mais escura no alto e no fim da página do evento, com texto direto na foto */
export const FILTRO_DA_CAPA_COM_TEXTO = 'brightness(.55)';

interface CapaDoEventoProps {
  url?: string | null;
  cor: string;
  sx?: SxProps<Theme>;
}

/**
 * A capa do evento preenchendo o lugar dela. Sem capa, ou se a imagem não
 * abrir, fica um clarão na cor do evento.
 *
 * É imagem de verdade, e não fundo de CSS, para o navegador só baixar as que
 * estão perto de aparecer: a lista de eventos cresce a cada ano.
 */
function CapaDoEvento({ url, cor, sx }: CapaDoEventoProps) {
  const [falhou, setFalhou] = useState<string>();
  const lugar = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
  };
  const estilos = Array.isArray(sx) ? sx : [sx];

  if (!url || url === falhou) {
    return (
      <Box
        aria-hidden
        className="capa-do-evento"
        sx={[lugar, { backgroundImage: fundoDoEvento(cor) }, ...estilos]}
      />
    );
  }
  return (
    <Box
      component="img"
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      className="capa-do-evento"
      onError={() => setFalhou(url)}
      sx={[lugar, { objectFit: 'cover', filter: FILTRO_DA_CAPA }, ...estilos]}
    />
  );
}

export { CapaDoEvento };
