/** A escolha de um lado e o resumo do outro; no celular, um embaixo do outro */
export const colunasDaInscricao = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    lg: 'minmax(0, 1fr) 340px',
  },
  gap: { xs: 2, lg: '16px 20px' },
  alignItems: 'start',
};
