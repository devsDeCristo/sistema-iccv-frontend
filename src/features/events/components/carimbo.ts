/** O carimbo torto que cai por cima do ingresso ou da sacola */
export const carimbo = (cor: string) => ({
  position: 'absolute',
  right: -12,
  bottom: -15,
  px: 1.5,
  py: 0.5,
  border: '3px solid currentColor',
  borderRadius: '9px',
  backgroundColor: 'background.paper',
  color: cor,
  fontSize: 16,
  fontWeight: 700,
  lineHeight: 1.5,
  rotate: '-7deg',
  '@keyframes carimbar': { from: { opacity: 0, scale: '2.1' } },
  '@media (prefers-reduced-motion: no-preference)': {
    animation: 'carimbar .45s .45s cubic-bezier(.3, 1.5, .5, 1) backwards',
  },
});
