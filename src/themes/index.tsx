import { alpha, createTheme } from '@mui/material/styles';
import type {} from '@mui/x-data-grid/themeAugmentation';
import {
  ACAO,
  CARVAO,
  COR_DA_MARCA,
  CORES,
  PERIGO,
  VIOLETA_VIVO,
} from './cores';

/** Abaixo do `lg` a pessoa usa o dedo, e não o mouse */
const NO_TOQUE = '@media (max-width: 1199.95px)';

/**
 * Sombra das superfícies (Paper, Card, tabela). Substitui a borda de 1px: é uma
 * sombra só, sem `border` em lugar nenhum.
 *
 * No claro, sombra arroxeada difusa basta. No escuro ela não aparece — preto
 * sobre quase-preto não separa nada —, então a primeira camada é um aro claro
 * de 1px feito com `box-shadow`, que dá o recorte que a borda dava, e as outras
 * duas dão a profundidade.
 */
export const sombraSuperficie = (colorMode: boolean) =>
  colorMode
    ? '0 0 0 1px rgba(245,240,231,.08), 0 2px 4px rgba(0,0,0,.35), 0 12px 28px -8px rgba(0,0,0,.5)'
    : '0 0 0 1px rgba(66,40,88,.07), 0 1px 2px rgba(66,40,88,.05), 0 8px 20px -8px rgba(66,40,88,.14)';

/** A sombra do que flutua sobre a página: menus, avisos, lista de igrejas */
export const sombraFlutuante = (colorMode: boolean) =>
  colorMode
    ? '0 0 0 1px rgba(245,240,231,.1), 0 22px 44px -6px rgba(0,0,0,.5)'
    : '0 0 2px rgba(66,40,88,.2), 0 22px 44px -6px rgba(66,40,88,.17)';

/**
 * Degradê de tingimento de uma superfície.
 *
 * Vai em `backgroundImage`, nunca em `background`: o shorthand apagaria a cor de
 * fundo do Paper e a superfície desapareceria.
 *
 * `forca` reduz a intensidade proporcionalmente, para uma faixa menor tingir
 * menos que o cabeçalho da página sem virar outro tom.
 */
export const degradeVivo = (colorMode: boolean, angulo = 120, forca = 1) =>
  colorMode
    ? `linear-gradient(${angulo}deg, ${alpha(
        VIOLETA_VIVO,
        0.26 * forca
      )}, transparent 62%)`
    : `linear-gradient(${angulo}deg, ${alpha(
        COR_DA_MARCA.lilas,
        0.3 * forca
      )}, ${alpha(COR_DA_MARCA.dourado, 0.12 * forca)} 46%, transparent 80%)`;

declare module '@mui/material/styles' {
  interface BreakpointOverrides {
    xs: true;
    xm: true; // Adiciona o breakpoint personalizado
    sm: true;
    md: true;
    lg: true;
    xl: true;
  }

  interface TypeBackground {
    default: string;
    paper: string;
    hover: string;
    input: string;
    paperSecondary: string;
  }

  interface Palette {
    border: string;
    /** a terceira cor do módulo aberto (ver `CORES_DO_MODULO`); fora dele, o violeta */
    tertiary: { main: string };
    chips: {
      default: string;
      pending: string;
      canceled: string;
      success: string;
      info: string;
      alert: string;
    };
  }

  interface PaletteOptions {
    border?: string;
    tertiary?: { main: string };
    chips?: {
      default: string;
      pending: string;
      canceled: string;
      success: string;
      info: string;
      alert: string;
    };
  }
}

export type CoresDoTema = {
  primaria: string;
  secundaria: string;
  terciaria: string;
};

/**
 * O tema do sistema, com as cores do Purim (`cores.ts`). Com `modulo`, o mesmo
 * tema com as três cores do módulo (`CORES_DO_MODULO`): só a cor muda — raio,
 * sombra, fonte e espaçamento são os de sempre.
 */
export const myTheme = (
  colorMode: boolean,
  modulo?: { claro: CoresDoTema; escuro: CoresDoTema }
) => {
  const modo = colorMode ? 'escuro' : 'claro';
  const cores = modulo?.[modo];
  const tom = CORES[modo];

  return createTheme({
    typography: {
      fontFamily: '"Outfit", system-ui, -apple-system, "Segoe UI", sans-serif',
    },
    palette: {
      mode: colorMode ? 'dark' : 'light',
      primary: { main: cores?.primaria ?? tom.destaque },
      secondary: { main: cores?.secundaria ?? tom.neutro },
      tertiary: { main: cores?.terciaria ?? tom.destaqueVivo },
      success: { main: tom.certo },
      warning: { main: tom.atencao },
      info: { main: tom.informacao },
      error: { main: tom.erro },
      divider: tom.linha,
      background: {
        default: tom.fundo,
        paper: tom.papel,
        paperSecondary: tom.papel,
        hover: tom.hover,
        input: tom.campo,
      },
      text: {
        primary: tom.texto,
        secondary: tom.textoSuave,
        disabled: tom.textoApagado,
      },
      border: tom.borda,
      chips: {
        default: tom.texto,
        pending: tom.destaque,
        canceled: tom.erro,
        success: tom.certo,
        info: tom.informacao,
        alert: tom.atencao,
      },
    },
    breakpoints: {
      values: {
        xs: 0,
        xm: 375,
        sm: 600,
        md: 900,
        lg: 1200,
        xl: 1536,
      },
    },
    components: {
      /**
       * Barra de rolagem do sistema inteiro, minimalista: fina, sem trilho e
       * com o polegar na cor do texto bem apagada (acende um pouco com o mouse
       * em cima, no Safari e no Chrome antigo).
       *
       * As duas formas: `scrollbar-width`/`scrollbar-color` (Firefox e Chrome
       * 121+, que com elas ignoram o `::-webkit-scrollbar`) e o
       * `::-webkit-scrollbar` (Safari). Tela que esconde a barra de propósito
       * (o carrossel) segue escondendo: a regra dela é mais específica.
       */
      MuiCssBaseline: {
        styleOverrides: {
          '*': {
            scrollbarWidth: 'thin',
            scrollbarColor: `${alpha(tom.texto, 0.18)} transparent`,
          },
          '*::-webkit-scrollbar': { width: 8, height: 8 },
          '*::-webkit-scrollbar-track, *::-webkit-scrollbar-corner': {
            background: 'transparent',
          },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: alpha(tom.texto, 0.18),
            borderRadius: 8,
            // a borda transparente afina o polegar dentro dos 8px
            border: '2px solid transparent',
            backgroundClip: 'content-box',
          },
          '*::-webkit-scrollbar-thumb:hover': {
            backgroundColor: alpha(tom.texto, 0.35),
          },
        },
      },
      // sem `MuiDataGrid.defaultProps`: com ele, a tabela refaz todas as células
      // a cada medida. O `ignoreDiacritics` vai em cada DataGrid
      /**
       * O botão principal (cheio) tem a cor do módulo aberto, e fora dos
       * módulos é laranja; o de contorno acompanha a cor do lugar. Só o
       * `primary` é acertado aqui: `error`, `success` e os outros usam a
       * própria cor da paleta.
       */
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
            '&:active': { transform: 'scale(.98)' },
            '@media (prefers-reduced-motion: reduce)': {
              '&:active': { transform: 'none' },
            },
            // a régua: 32, 36 ou 40 na tela grande; no toque, 44 para o dedo
            minHeight: 36,
            fontSize: 14,
            [NO_TOQUE]: { minHeight: 44 },
          },
          sizeSmall: { minHeight: 32, [NO_TOQUE]: { minHeight: 44 } },
          sizeLarge: { minHeight: 40, [NO_TOQUE]: { minHeight: 44 } },
          containedError: {
            backgroundColor: PERIGO.fundo,
            color: PERIGO.texto,
            '&:hover': { backgroundColor: PERIGO.fundoNoHover },
          },
          containedPrimary: ({ theme: { palette } }) =>
            cores
              ? {
                  // no escuro a primária é clara: escurecer apagaria o texto
                  '&:hover': {
                    backgroundColor:
                      palette.primary[colorMode ? 'light' : 'dark'],
                  },
                }
              : {
                  backgroundColor: ACAO.fundo,
                  color: ACAO.texto,
                  '&:hover': { backgroundColor: ACAO.fundoNoHover },
                },
          outlinedPrimary: ({ theme }) => ({
            borderColor: theme.palette.border,
            '&:hover': {
              borderColor: theme.palette.primary.main,
              backgroundColor: alpha(theme.palette.primary.main, 0.07),
            },
          }),
        },
      },
      /** A chave do Purim: na cor da marca em todo módulo, com 44px de toque */
      MuiSwitch: {
        styleOverrides: {
          root: {
            flexShrink: 0,
            width: 44,
            height: 32,
            padding: '6px 4px',
            [NO_TOQUE]: { height: 44, padding: '12px 4px' },
          },
          switchBase: {
            padding: 9,
            left: -2,
            [NO_TOQUE]: { padding: 15, left: -8 },
            '&.Mui-checked': {
              transform: 'translateX(16px)',
              color: colorMode ? CARVAO : '#fff',
              '& + .MuiSwitch-track': {
                opacity: 1,
                backgroundColor: tom.destaque,
              },
            },
            '&.Mui-disabled + .MuiSwitch-track': { opacity: 0.4 },
          },
          thumb: { width: 14, height: 14, color: 'inherit', boxShadow: 'none' },
          track: {
            borderRadius: 99,
            opacity: 1,
            backgroundColor: alpha(tom.textoSuave, 0.62),
          },
        },
      },
      /**
       * Uma onda de luz só para a página inteira: o fundo é fixo na tela, e
       * cada esqueleto mostra o pedaço dela que passa por ele. Com a onda de
       * cada um, a tela piscava em vários ritmos.
       */
      MuiSkeleton: {
        defaultProps: { animation: false },
        styleOverrides: {
          root: {
            '@keyframes ondaDoEsqueleto': {
              to: { backgroundPosition: '40vw 0' },
            },
            backgroundColor: tom.esqueleto,
            backgroundImage: `linear-gradient(100deg, transparent 40%, ${tom.onda.join(', ')}, transparent 60%)`,
            backgroundSize: '200vw 100vh',
            backgroundPosition: '-140vw 0',
            backgroundRepeat: 'no-repeat',
            backgroundAttachment: 'fixed',
            animation:
              'ondaDoEsqueleto 2.6s cubic-bezier(.45,.1,.55,.9) infinite',
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
              backgroundImage: 'none',
            },
          },
        },
      },
      /** Sem foto, as iniciais no lilás da marca, e não no cinza do MUI */
      MuiAvatar: {
        styleOverrides: {
          colorDefault: {
            backgroundColor: COR_DA_MARCA.lilas,
            color: CARVAO,
            fontWeight: 600,
          },
        },
      },
      /**
       * O aviso dentro da página: um fundo leve na cor dele, sem sombra. É
       * parte do texto, e não um cartão a mais.
       */
      MuiAlert: {
        styleOverrides: {
          root: { boxShadow: 'none', borderRadius: 10, fontSize: 14 },
          message: {
            color: 'inherit',
            '& .MuiTypography-root': { color: 'inherit' },
          },
          standardWarning: {
            backgroundColor: colorMode ? '#3A2A16' : '#FDF0D8',
            color: colorMode ? '#FFDF9E' : '#5A3500',
          },
          standardError: {
            backgroundColor: alpha(tom.erro, colorMode ? 0.16 : 0.1),
            color: tom.texto,
          },
          standardSuccess: {
            backgroundColor: alpha(tom.certo, colorMode ? 0.16 : 0.1),
            color: tom.texto,
          },
          standardInfo: {
            backgroundColor: alpha(tom.informacao, colorMode ? 0.16 : 0.1),
            color: tom.texto,
          },
        },
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0,
          variant: 'outlined',
        },
        styleOverrides: {
          root: {
            elevation: 0,
            border: 'none',
            borderRadius: 8,
            boxShadow: sombraSuperficie(colorMode),
          },
        },
      },
      /**
       * Toda janela ocupa no máximo 90% da tela, nos dois sentidos, e rola por
       * dentro: a pessoa sempre vê que há uma página embaixo.
       */
      MuiDialog: {
        styleOverrides: {
          root: {
            '& > .MuiBackdrop-root': {
              backgroundColor: 'rgba(10, 6, 18, .68)',
            },
          },
          paper: { borderRadius: 16, backgroundImage: 'none' },
          paperScrollPaper: {
            margin: 0,
            '&:not(.MuiDialog-paperFullScreen)': { maxHeight: '90dvh' },
            '@media (max-width: 599.95px)': {
              '&:not(.MuiDialog-paperFullScreen)': { maxWidth: '90vw' },
            },
          },
          paperFullWidth: { width: '90vw' },
        },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: 18, fontWeight: 600 } },
      },
      MuiDialogActions: {
        styleOverrides: { root: { padding: '12px 22px' } },
      },
      /**
       * O que flutua sobre a página — menu de três pontos, opções do select —
       * é uma camada acima dos cards: contorno fino e sombra funda, para não
       * se confundir com o cartão de baixo, que tem a mesma cor.
       */
      MuiPopover: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            boxShadow: sombraFlutuante(colorMode),
          },
        },
      },
      /**
       * O ícone do item de menu reage ao passar o mouse: cresce, inclina de
       * leve e brilha na própria cor (`currentColor`, a cor que cada ação dá
       * ao ícone). Para quem pede menos movimento no sistema, só o brilho.
       */
      MuiMenuItem: {
        styleOverrides: {
          root: {
            '& .MuiListItemIcon-root svg': {
              transition: 'transform .2s ease, filter .2s ease',
            },
            '&:hover .MuiListItemIcon-root svg': {
              transform: 'scale(1.18) rotate(-8deg)',
              filter: 'drop-shadow(0 0 5px currentColor)',
            },
            '@media (prefers-reduced-motion: reduce)': {
              '&:hover .MuiListItemIcon-root svg': { transform: 'none' },
            },
          },
        },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      /**
       * O nome do campo fica em cima dele, sempre à vista, e não dentro da
       * borda: com o exemplo e o valor no lugar, a linha não muda de altura. O
       * `rotulo-na-borda` é de quem segue o outro jeito (login e cadastro).
       */
      MuiFormControl: {
        styleOverrides: {
          root: {
            '&:not(.rotulo-na-borda, .rotulo-na-borda *)': {
              '& > .MuiInputLabel-outlined': {
                position: 'static',
                transform: 'none',
                maxWidth: 'none',
                marginBottom: 4,
                fontSize: 14,
                fontWeight: 500,
                lineHeight: 1.4,
                whiteSpace: 'normal',
                color: tom.texto,
                pointerEvents: 'auto',
                '&.Mui-error': { color: tom.erro },
                '&.Mui-disabled': { color: tom.textoApagado },
              },
              '& > .MuiOutlinedInput-root > .MuiOutlinedInput-notchedOutline': {
                top: 0,
                '& > legend': { display: 'none' },
              },
              // o MUI esconde o exemplo enquanto o rótulo está dentro do campo
              '& > .MuiInputLabel-outlined + .MuiOutlinedInput-root .MuiInputBase-input::placeholder':
                { opacity: '.62 !important' },
            },
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            minHeight: 36,
            borderRadius: 8,
            textTransform: 'none',
            fontSize: 14,
            fontWeight: 500,
            color: tom.texto,
            [NO_TOQUE]: { minHeight: 44 },
          },
        },
      },
      MuiFormHelperText: {
        styleOverrides: { root: { marginInline: 4, fontSize: 13 } },
      },
      /**
       * Todo campo com contorno do sistema (TextField, Select, Autocomplete,
       * datas) segue o campo de busca das listas: destaca do Paper por tom
       * (`background.input`), não por sombra, e o foco pinta a borda na cor
       * primária sem engrossá-la — engrossar empurra o texto um pixel e o
       * campo "pula" ao focar. Erro e desabilitado ficam com o padrão do MUI.
       */
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 8,
            minHeight: 40,
            fontSize: 14,
            // abaixo de 16px o iPhone aproxima a tela ao focar
            [NO_TOQUE]: { minHeight: 44, fontSize: 16 },
            backgroundColor: theme.palette.background.input,
            '&:hover:not(.Mui-focused):not(.Mui-error):not(.Mui-disabled) .MuiOutlinedInput-notchedOutline':
              {
                borderColor: theme.palette.border,
              },
            '&.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline': {
              borderWidth: 1,
              borderColor: theme.palette.primary.main,
            },
          }),
          notchedOutline: ({ theme }) => ({
            borderColor: theme.palette.border,
          }),
          /**
           * Campo preenchido pelo navegador fica igual aos outros, sem o azul
           * do MUI nem o do Chrome. O Chrome crava a cor de fundo com
           * `!important`; recortá-la no texto é o que a faz sumir.
           */
          input: {
            '&:-webkit-autofill': {
              WebkitBoxShadow: 'none',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: tom.texto,
              caretColor: tom.texto,
            },
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            borderRadius: 0,
            boxShadow: 'none',
            borderBottom: `1px solid ${tom.linha}`,
          },
        },
      },
      // o navegador dá outra letra aos botões que não têm Typography dentro
      MuiButtonBase: {
        styleOverrides: { root: { fontFamily: 'inherit' } },
      },
      MuiTypography: {
        styleOverrides: {
          root: {
            color: tom.texto,
          },
        },
      },
    },
  });
};
