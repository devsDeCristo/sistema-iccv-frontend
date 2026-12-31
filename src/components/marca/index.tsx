import { Box, SxProps, Theme } from '@mui/material';
import Purim from '../../assets/purim.svg?react';
import Coroa from '../../assets/purim-coroa.svg?react';

interface MarcaProps {
  /** Altura da coroa, em px: o resto da marca segue a proporção dela */
  altura?: number;
  /** Só a coroa, sem o nome (menu recolhido) */
  soCoroa?: boolean;
  sx?: SxProps<Theme>;
}

/** Quanto o desenho com o nome passa da base da coroa: a perna do R desce */
const ALTURA_COM_NOME = 303 / 251;

/**
 * A marca oficial do Purim: a coroa de três peças e o nome desenhado.
 *
 * Um arquivo só (`purim.svg`), com a base das letras na linha da base da
 * coroa: montada com duas imagens, uma ao lado da outra, o nome saía do lugar.
 * As cores da coroa são fixas; o nome acompanha a cor do texto.
 */
function Marca({ altura = 30, soCoroa = false, sx }: MarcaProps) {
  const Desenho = soCoroa ? Coroa : Purim;

  return (
    <Box
      role="img"
      aria-label="Purim"
      sx={[
        {
          display: 'inline-flex',
          flexShrink: 0,
          color: 'text.primary',
          '& svg': {
            display: 'block',
            width: 'auto',
            height: Math.round(altura * (soCoroa ? 1 : ALTURA_COM_NOME)),
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Desenho aria-hidden />
    </Box>
  );
}

export { Marca };
