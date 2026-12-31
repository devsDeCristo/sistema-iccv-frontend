import { alpha, Theme, useTheme } from '@mui/material';

/** Raio do furo do picote */
const RAIO_DO_FURO = 11;
const RAIO_DO_CANTO = 14;

/** De que lado de uma metade do ingresso fica o picote */
type LadoDoPicote = 'cima' | 'baixo' | 'esquerda' | 'direita';

/**
 * Os furos do picote são recortes de verdade: cada metade perde um quarto de
 * círculo nos dois cantos do lado do picote, e os das duas formam a meia-lua.
 * Bolinha pintada na cor do fundo não serve: atrás pode estar uma janela, a
 * página ou outro ingresso.
 */
export function furos(lado: LadoDoPicote, raio = RAIO_DO_FURO) {
  const deitado = lado === 'cima' || lado === 'baixo';
  const altura = lado === 'cima' ? '0' : '100%';
  const largura = lado === 'esquerda' ? '0' : '100%';
  const recorte = (x: string, y: string) =>
    `radial-gradient(circle at ${x} ${y}, transparent ${raio}px, #000 ${raio + 0.5}px)`;
  const mascara = deitado
    ? `${recorte('0', altura)} left / 51% 100% no-repeat, ${recorte('100%', altura)} right / 51% 100% no-repeat`
    : `${recorte(largura, '0')} top / 100% 51% no-repeat, ${recorte(largura, '100%')} bottom / 100% 51% no-repeat`;
  return { WebkitMask: mascara, mask: mascara };
}

/** Em `drop-shadow`, que segue o recorte; a de caixa passaria reto nos furos */
export const sombraDoIngresso = (theme: Theme) =>
  theme.palette.mode === 'dark'
    ? 'drop-shadow(0 0 .8px rgba(255, 255, 255, .4)) drop-shadow(0 7px 12px rgba(0, 0, 0, .45))'
    : 'drop-shadow(0 0 .7px rgba(50, 30, 55, .6)) drop-shadow(0 7px 12px rgba(40, 24, 50, .12))';

export const linhaDoPicote = (theme: Theme) =>
  `2px dashed ${theme.palette.border}`;

/**
 * O cartão de ingresso dos modais de pagamento e de vouchers, deitado: corpo
 * (`principal`) e `canhoto` separados pelo picote.
 *
 * @param destaque a cor do evento, no selo e no que está marcado
 */
export function useEstiloDeIngresso(destaque: string) {
  const theme = useTheme();
  const { paper } = theme.palette.background;
  // no mesmo tom da janela o ingresso sumiria
  const papel = {
    backgroundColor: `color-mix(in srgb, ${theme.palette.text.secondary} 4%, ${paper})`,
  };
  const marcado = (parte: number) => ({
    backgroundColor: `color-mix(in srgb, ${destaque} ${parte}%, ${paper})`,
  });

  const styles = {
    ingresso: {
      display: 'flex',
      width: '100%',
      alignItems: 'stretch',
      textAlign: 'left' as const,
      filter: sombraDoIngresso(theme),
      transition: 'translate .2s',
      '&:hover': { translate: '0 -2px' },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    principal: {
      flex: 1,
      minWidth: 0,
      px: 1.75,
      py: 1.25,
      borderRadius: `${RAIO_DO_CANTO}px 0 0 ${RAIO_DO_CANTO}px`,
      ...furos('direita'),
    },
    canhoto: {
      width: { xs: 96, sm: 112 },
      flexShrink: 0,
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 0.5,
      px: 1,
      py: 1.25,
      borderLeft: linhaDoPicote(theme),
      borderRadius: `0 ${RAIO_DO_CANTO}px ${RAIO_DO_CANTO}px 0`,
      transition: 'background-color .25s',
      ...furos('esquerda'),
    },
    selo: {
      width: 32,
      height: 32,
      borderRadius: '50%',
      display: 'grid',
      placeItems: 'center',
      color: destaque,
      backgroundColor: alpha(destaque, 0.12),
      transition: 'background-color .2s, scale .3s cubic-bezier(.3,1.7,.5,1)',
    },
    corpoMarcado: marcado(7),
    canhotoMarcado: marcado(20),
  };

  return { raio: RAIO_DO_CANTO, papel, styles };
}
