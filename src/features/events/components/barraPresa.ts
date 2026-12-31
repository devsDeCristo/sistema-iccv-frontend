/** O cartão que fica preso no pé da tela enquanto a página rola */
export const barraPresa = {
  position: 'sticky',
  zIndex: 3,
  bottom: { xs: 8, lg: 14 },
  display: 'flex',
  alignItems: 'center',
  flexWrap: { xs: 'wrap', sm: 'nowrap' },
  gap: { xs: 1, lg: 1.5 },
  p: { xs: 1, lg: '10px 12px' },
  borderRadius: '12px',
  border: '1px solid',
  borderColor: 'divider',
  backgroundColor: 'background.paper',
  boxShadow: '0 10px 28px rgba(20, 10, 30, .14)',
};
