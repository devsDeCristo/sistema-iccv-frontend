import { Theme } from '@mui/material';

/** As colunas da lista, iguais no cabeçalho, nas linhas e no esqueleto */
export const colunasDosMembros = (somenteLeitura: boolean) => ({
  display: 'grid',
  alignItems: 'center',
  columnGap: 1.5,
  px: 2,
  ...(somenteLeitura
    ? {
        pl: 3.25,
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr) auto',
          lg: 'minmax(0, 1.5fr) minmax(0, 1.25fr) 132px 124px',
        },
        gridTemplateAreas: {
          xs: '"pessoa desde" "perfil perfil"',
          lg: '"pessoa contato perfil desde"',
        },
      }
    : {
        gridTemplateColumns: {
          xs: '44px minmax(0, 1fr) auto',
          lg: '44px minmax(0, 1.5fr) minmax(0, 1.25fr) 132px 124px 44px',
        },
        gridTemplateAreas: {
          xs: '"marca pessoa acoes" "marca pessoa desde" "marca perfil perfil"',
          lg: '"marca pessoa contato perfil desde acoes"',
        },
      }),
});

/** O rosto na lista: as iniciais na cor da família */
export const rostoNaCor = (cor?: string) => (theme: Theme) => ({
  flexShrink: 0,
  width: 36,
  height: 36,
  fontSize: 13,
  ...(cor && {
    '&.MuiAvatar-colorDefault': {
      color: theme.palette.text.primary,
      backgroundColor: `color-mix(in srgb, ${cor} 26%, ${theme.palette.background.paper})`,
    },
  }),
});
