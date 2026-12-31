/** Cada bloco sobe um pouco depois do anterior */
export const sobe = (ordem: number) => ({
  animation: `sobe .8s cubic-bezier(.2,.8,.2,1) ${ordem * 0.07}s backwards`,
  '@keyframes sobe': {
    from: { opacity: 0, transform: 'translateY(22px)' },
  },
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
});

/** O contorno do campo; à parte para servir também ao campo de data */
export const campoDaEntrada = {
  width: '100%',
  '& .MuiInputBase-root': {
    minHeight: { xs: 48, lg: 44 },
    borderRadius: '10px',
    backgroundColor: 'transparent',
  },
  '& .MuiInputBase-root:not(.MuiInputBase-multiline)': {
    height: { xs: 48, lg: 44 },
  },
  // abaixo de 16px o iPhone aproxima a tela ao focar
  '& .MuiInputBase-input': { fontSize: { xs: 16, lg: 14 } },
  '& .MuiInputBase-input:not(textarea)': { px: 2.25 },
  '& .MuiInputLabel-root': { fontSize: 16 },
  '& fieldset': { borderColor: 'border' },
  '& .MuiFormHelperText-root': { mx: 1.5, fontSize: 13, fontWeight: 500 },
};

/** O rótulo fica sempre na borda: o exemplo aparece com o campo vazio */
export const rotuloNaBorda = { shrink: true, required: false };
