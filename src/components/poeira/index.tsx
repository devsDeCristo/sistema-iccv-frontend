import { useEffect, useRef } from 'react';
import { Box, SxProps, Theme, useTheme } from '@mui/material';
import { montarPoeira } from './cena';
import { NomeDaFigura } from './figuras';

interface PoeiraProps {
  /** Uma ou mais, que se revezam. Fora do componente: lista nova recomeça tudo */
  figuras: NomeDaFigura[];
  /** As duas cores que mandam nos grãos; aceita `var(--...)` */
  cores: [string, string];
  escalaMaxima?: number;
  sx?: SxProps<Theme>;
}

/**
 * O fundo das telas vazias da página do evento: grãos no vento que formam uma
 * figura. Ocupa o elemento em volta, que precisa ser `position: relative`.
 */
function Poeira({ figuras, cores, escalaMaxima = 1.16, sx }: PoeiraProps) {
  const tela = useRef<HTMLCanvasElement>(null);
  const escuro = useTheme().palette.mode === 'dark';

  useEffect(() => {
    if (!tela.current?.getContext('2d')) return;
    return montarPoeira({ tela: tela.current, figuras, escalaMaxima });
    // as cores entram pelo CSS: mudam junto com o tema
  }, [figuras, escalaMaxima, escuro]);

  return (
    <Box
      component="canvas"
      ref={tela}
      aria-hidden
      sx={[
        {
          '--grao1': cores[0],
          '--grao2': cores[1],
          '--grao3': escuro ? '#fff' : '#3D3549',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          width: '100%',
          height: '100%',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}

export { Poeira };
export type { NomeDaFigura };
