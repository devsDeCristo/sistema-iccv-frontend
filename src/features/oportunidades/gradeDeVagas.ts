/** Os contratos lado a lado: três, dois ou um por linha */
export const gradeDeVagasSx = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    sm: 'repeat(2, minmax(0, 1fr))',
    lg: 'repeat(3, minmax(0, 1fr))',
  },
  gap: { xs: 1.5, sm: 2 },
};
