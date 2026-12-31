/** O cartão do Pix: o QR (ou o resultado) de um lado, os dados do outro */
export const cartaoDoPix = {
  cartao: {
    display: 'grid',
    gridTemplateColumns: { md: 'minmax(330px, 400px) minmax(0, 1fr)' },
    borderRadius: '16px',
    border: '1px solid',
    borderColor: 'divider',
    // `hidden` prenderia o botão de copiar, que gruda no pé da tela
    overflow: 'clip',
  },
  lado: {
    display: 'grid',
    alignContent: 'center',
    justifyItems: 'center',
    gap: { xs: 1.5, sm: 2 },
    px: { xs: 2, sm: 2.5 },
    py: { xs: 2, sm: 3 },
    borderColor: 'divider',
    borderStyle: 'solid',
    borderWidth: { xs: '0 0 1px', md: '0 1px 0 0' },
    backgroundColor: 'color-mix(in srgb, var(--modulo) 7%, transparent)',
  },
  dados: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    minWidth: 0,
    px: { xs: 2, sm: 3 },
    pt: { xs: 2, sm: 2.5 },
    pb: { xs: 2, sm: 3 },
  },
};
