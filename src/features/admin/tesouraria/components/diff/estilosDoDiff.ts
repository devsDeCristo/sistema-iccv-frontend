import { Theme } from '@mui/material';

/** O "certo" da caixinha, na cor que lê por cima dela */
const certo = (cor: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`
  )}")`;

/**
 * O diff inteiro num bloco de estilo só, com classes, e não um `sx` por
 * célula: com centenas de linhas, cada `sx` é conta a mais a cada desenho. A
 * cor da linha é a variável `--q`, pelo estado dela.
 */
export const estilosDoDiff = (theme: Theme) => {
  const { palette, breakpoints } = theme;
  const { chips, primary } = palette;
  const suave = palette.text.secondary;
  const linhaLeve = `color-mix(in srgb, ${palette.divider} 75%, transparent)`;
  const tinta = (quanto: number, cor = 'var(--q)') =>
    `color-mix(in srgb, ${cor} ${quanto}%, transparent)`;
  const noToque = breakpoints.down('lg');
  // não cabem duas tabelas: o banco em cima do lançamento, em cada par
  const empilhado = breakpoints.down('md');
  const celular = breakpoints.down('sm');

  return {
    '--colunas': 'minmax(0, 1fr) 48px minmax(0, 1fr)',
    borderRadius: 3,
    overflow: 'hidden',

    '& .cabecalho, & .linha': {
      display: 'grid',
      gridTemplateColumns: 'var(--colunas)',
    },
    '& .cabecalho': {
      // o mesmo vão da barra de rolagem do corpo: as colunas alinham
      overflow: 'hidden',
      scrollbarGutter: 'stable',
      borderBottom: `1px solid ${palette.divider}`,
    },
    '& .cabecalho > div': {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      minHeight: 44,
      padding: '0 16px',
      fontSize: 14,
      fontWeight: 600,
      '&:nth-of-type(2)': { gridColumn: 3 },
      '& svg': { fontSize: 18, color: suave },
      '& span': {
        marginLeft: 'auto',
        fontSize: 13,
        fontWeight: 400,
        color: suave,
      },
      '&.junto': { display: 'none' },
    },

    // a rolagem é das tabelas: a página fica parada com o resumo à vista
    '& .rolagem': {
      maxHeight: 'max(360px, calc(100vh - 372px))',
      overflowY: 'auto',
      scrollbarGutter: 'stable',
      outlineOffset: '-2px',
      '&:focus-visible': { outline: `2px solid ${primary.main}` },
    },

    '@keyframes linhaChega': {
      from: { opacity: 0, transform: 'translateY(8px)' },
    },
    '& .linha': {
      '--q': chips.alert,
      position: 'relative',
      // a linha longe da tela só é desenhada quando chega perto
      contentVisibility: 'auto',
      containIntrinsicSize: 'auto 56px',
      animation: 'linhaChega .4s backwards',
      '&.conciliado': { '--q': chips.success },
      '&.sugerido': { '--q': chips.info },
      '&.nao_consta': { '--q': suave },
      '& + .linha': { borderTop: `1px solid ${linhaLeve}` },
    },

    '& .celula': {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      minWidth: 0,
      minHeight: 56,
      padding: '4px 12px',
      backgroundColor: tinta(6),
      boxShadow: 'inset 4px 0 0 var(--q)',
      transition: 'background-color .15s',
      '&.marcavel': { cursor: 'pointer' },
    },
    '& .linha:hover .celula': { backgroundColor: tinta(13) },
    // o lado que não existe, como a linha que falta num diff
    '& .linha .celula.vazia': {
      boxShadow: 'none',
      backgroundColor: 'transparent',
      backgroundImage: `repeating-linear-gradient(135deg, ${tinta(11, suave)} 0 6px, transparent 6px 12px)`,
    },
    // um movimento que paga vários lançamentos: as linhas dele ficam juntas
    '& .linha.continua': { borderTop: 0 },
    '& .celula.segue': {
      minHeight: 28,
      paddingLeft: '76px',
      fontSize: 12,
      color: suave,
    },
    '& .linha .celula.marcada': {
      backgroundColor: tinta(15, primary.main),
      boxShadow: `inset 4px 0 0 ${primary.main}`,
    },

    '& .marca': {
      flex: 'none',
      display: 'grid',
      placeItems: 'center',
      width: 24,
      color: 'var(--q)',
      '& svg': { fontSize: 18 },
    },
    '& .caixinha': {
      appearance: 'none',
      display: 'grid',
      placeItems: 'center',
      width: 24,
      height: 24,
      margin: 0,
      borderRadius: '6px',
      cursor: 'pointer',
      '&::before': {
        content: '""',
        width: 18,
        height: 18,
        boxSizing: 'border-box',
        borderRadius: '5px',
        border: `2px solid ${suave}`,
        background: `${palette.background.paper} center / 14px no-repeat`,
      },
      '&:checked::before': {
        borderColor: primary.main,
        backgroundColor: primary.main,
        backgroundImage: certo(primary.contrastText),
      },
      '&:disabled': { opacity: 0.4, cursor: 'default' },
      '&:focus-visible': { outline: `2px solid ${primary.main}` },
      [noToque]: { width: 44, height: 44, margin: '0 -10px' },
    },

    '& time': {
      flex: 'none',
      width: 40,
      fontSize: 13,
      color: suave,
      fontVariantNumeric: 'tabular-nums',
    },
    '& .texto': {
      flex: 1,
      minWidth: 0,
      '& > strong, & > small': {
        display: 'block',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      '& > strong': { fontSize: 14, fontWeight: 500, lineHeight: 1.35 },
      '& > small': { fontSize: 12, lineHeight: 1.4, color: suave },
    },
    '& .valor': {
      flex: 'none',
      textAlign: 'right',
      fontSize: 14,
      fontWeight: 600,
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      color: chips.canceled,
      '&.entrada': { color: chips.success },
      '& small': {
        display: 'block',
        fontSize: 12,
        fontWeight: 400,
        lineHeight: 1.4,
        color: suave,
      },
    },

    // o elo no meio das duas: o que liga (ou pode ligar) o par
    '& .elo': {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      '&.ligado::before, &.ligado::after': {
        content: '""',
        position: 'absolute',
        top: 'calc(50% - 1px)',
        width: 12,
        borderTop: '2px solid var(--q)',
        transition: 'width .25s',
      },
      '&.ligado:empty::before': { width: '100%' },
      '&.ligado::before': { left: 0 },
      '&.ligado::after': { right: 0 },
      '& .MuiIconButton-root': {
        zIndex: 1,
        width: 28,
        height: 28,
        color: 'var(--q)',
        backgroundColor: `color-mix(in srgb, var(--q) 15%, ${palette.background.paper})`,
        '&:hover': {
          color: palette.background.paper,
          backgroundColor: 'var(--q)',
        },
        '& svg': { fontSize: 18 },
      },
    },
    '& .sugerido .elo.ligado::before, & .sugerido .elo.ligado::after': {
      width: 8,
      borderTopStyle: 'dashed',
    },
    '& .sugerido:hover .elo::before, & .sugerido:hover .elo::after': {
      width: 12,
    },
    // a ação do manual sem par, na ponta da linha
    '& .acao': {
      flex: 'none',
      display: 'grid',
      placeItems: 'center',
      width: 32,
      '& .MuiIconButton-root': {
        width: 32,
        height: 32,
        color: suave,
        '&:hover': { color: primary.main },
        '& svg': { fontSize: 18 },
      },
    },

    [noToque]: {
      '--colunas': 'minmax(0, 1fr) 60px minmax(0, 1fr)',
      '& .elo .MuiIconButton-root, & .acao .MuiIconButton-root': {
        width: 44,
        height: 44,
      },
      '& .acao': { width: 44 },
      '& .elo.ligado::before, & .elo.ligado::after': { width: 8 },
    },

    [empilhado]: {
      '--colunas': 'minmax(0, 1fr)',
      '& .cabecalho > div': { display: 'none' },
      '& .cabecalho > div.junto': { display: 'flex', gridColumn: 1 },
      '& .cabecalho, & .rolagem': { scrollbarGutter: 'auto' },
      '& .rolagem': { maxHeight: 'max(420px, calc(100vh - 300px))' },
      '& .linha': { containIntrinsicSize: 'auto 116px' },
      // um vão entre os pares: as duas linhas de cada um ficam juntas
      '& .linha + .linha': {
        borderTop: `8px solid ${palette.background.default}`,
      },
      '& .celula + .elo + .celula': { borderTop: `1px solid ${linhaLeve}` },
      '& .celula.vazia': { minHeight: 16, padding: 0 },
      '& .elo': {
        position: 'absolute',
        zIndex: 2,
        top: 0,
        bottom: 0,
        width: 44,
        pointerEvents: 'none',
        '& > *': { pointerEvents: 'auto' },
        '&.ligado::before, &.ligado::after': { display: 'none' },
      },
      '& .celula > .acao:empty': { display: 'none' },

      // na Administrativa o elo fica à esquerda, em cima dos dois ícones
      '&.elo-esquerda .elo': { left: 8 },
      '&.elo-esquerda .conciliado .celula, &.elo-esquerda .sugerido .celula': {
        paddingLeft: '20px',
      },
      '&.elo-esquerda .conciliado .marca, &.elo-esquerda .sugerido .marca': {
        width: 32,
      },
      // nas outras há caixinhas à esquerda: ele vai para a direita
      '&.elo-direita .elo': { right: 4 },
      '&.elo-direita .conciliado .celula, &.elo-direita .sugerido .celula': {
        paddingRight: '52px',
      },
    },

    [celular]: {
      '& .celula:not(.vazia)': { gap: '4px', paddingRight: '12px' },
      '& .so_manual .celula:not(.vazia), &.elo-esquerda .nao_consta .celula:not(.vazia)':
        {
          paddingRight: '4px',
        },
      // o nome comprido desce de linha, e a legenda ocupa a largura
      '&.elo-direita .celula:not(.vazia, .segue)': {
        display: 'grid',
        gridTemplateColumns: '32px 40px minmax(0, 1fr) auto',
        gap: '0 4px',
        paddingBlock: '8px',
        '& .marca, & time': { gridRow: '1 / 3' },
        '& .texto': { display: 'contents' },
        '& .texto > strong': {
          gridColumn: 3,
          gridRow: 1,
          whiteSpace: 'normal',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        },
        '& .texto > small': {
          gridColumn: '3 / -1',
          gridRow: 2,
          whiteSpace: 'normal',
        },
        '& .valor': { gridColumn: 4, gridRow: 1, alignSelf: 'start' },
      },
    },

    '@media (prefers-reduced-motion: reduce)': {
      '& .linha': { animation: 'none' },
    },
  } as const;
};
