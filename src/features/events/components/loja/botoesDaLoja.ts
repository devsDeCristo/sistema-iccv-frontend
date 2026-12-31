/** Os botões da loja: em pílula, e o principal na cor do evento. Vale também
 * para as janelas dela, que ficam fora da página */
export const botoesDaLoja = {
  '--cheio': 'var(--primaria)',
  '--sobreCheio': 'var(--sobrePrimaria)',
  '--escolhido': 'var(--c0)',
  '--textoDoEscolhido': 'var(--t0)',
  '& .MuiButton-root': { borderRadius: 99 },
  '& .MuiButton-contained:not(.Mui-disabled)': {
    backgroundColor: 'var(--primaria)',
    color: 'var(--sobrePrimaria)',
    '&:hover': {
      backgroundColor: 'color-mix(in srgb, var(--primaria) 88%, #fff)',
    },
  },
};
