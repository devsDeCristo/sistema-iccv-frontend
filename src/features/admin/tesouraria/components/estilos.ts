import { Theme } from '@mui/material';

/** O período ao lado das abas; no celular, a largura toda */
export const larguraDoPeriodo = { width: { xs: '100%', sm: 304, lg: 276 } };

/** Abas só da largura delas; no celular dividem a linha, sem ícone */
export const abasSx = {
  flexShrink: 0,
  width: { xs: '100%', sm: 'fit-content' },
  '& .MuiTab-root': {
    flex: { xs: '1 1 auto', sm: 'none' },
    px: { xs: 0.5, sm: 2 },
    fontSize: { xs: 13, sm: 14 },
  },
  '& .MuiTab-root .MuiTab-iconWrapper': {
    display: { xs: 'none', sm: 'block' },
    mr: 0,
    fontSize: 18,
  },
};

/** Com mais de quatro, no celular não cabem: cada aba na largura dela, e desliza */
export const muitasAbasSx = {
  ...abasSx,
  maxWidth: '100%',
  '& .MuiTab-root': {
    ...abasSx['& .MuiTab-root'],
    flex: 'none',
    px: { xs: 1.5, sm: 2 },
  },
};

/** O dia que o campo de data deu é um dia de verdade, e não "02/01/0026" */
export const dataPlausivel = (data: Date | null): data is Date =>
  !!data && !Number.isNaN(data.getTime()) && data.getFullYear() >= 2000;

/** A busca e os filtros dentro do cartão da tabela, em cima dela */
export const barraDaTabelaSx = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 1,
  px: { xs: 1.5, sm: 2 },
  py: 1.5,
};

/** O grupo de botões com cara de abas: o escolhido sai do trilho */
export const segmentadoSx = (theme: Theme) => {
  const { palette } = theme;
  const escolhido = (cor: string) => ({
    color: cor,
    boxShadow: '0 1px 4px rgba(40, 24, 50, .18)',
    backgroundColor:
      palette.mode === 'dark'
        ? `color-mix(in srgb, ${cor} 18%, ${palette.background.paper})`
        : palette.background.paper,
  });
  return {
    p: 0.5,
    borderRadius: 2.5,
    backgroundColor: `color-mix(in srgb, ${palette.text.secondary} 12%, transparent)`,
    '& .MuiToggleButton-root.MuiToggleButton-root': {
      minHeight: { xs: 44, lg: 32 },
      py: 0,
      border: 0,
      borderRadius: 2,
      fontSize: 14,
      fontWeight: 600,
      color: palette.text.secondary,
      '&.Mui-selected': escolhido(palette.primary.main),
      '&.Mui-selected.MuiToggleButton-success': escolhido(
        palette.chips.success
      ),
      '&.Mui-selected.MuiToggleButton-error': escolhido(palette.chips.canceled),
    },
  };
};
