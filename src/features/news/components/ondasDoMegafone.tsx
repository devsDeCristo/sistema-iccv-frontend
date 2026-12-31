import { Box } from '@mui/material';

/** As ondas que saem do megafone, na faixa de Notícias */
function OndasDoMegafone() {
  return (
    <Box
      sx={{
        '@keyframes ondaDoMegafone': {
          '0%': { opacity: 0.55, transform: 'none' },
          '38%, 100%': { opacity: 0, transform: 'scale(1.42)' },
        },
        '&::before, &::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: { xs: '13px', sm: '15px' },
          border: '2px solid',
          borderColor: 'secondary.main',
          opacity: 0,
          animation: 'ondaDoMegafone 3.6s ease-out infinite',
        },
        '&::after': { animationDelay: '.55s' },
        '@media (prefers-reduced-motion: reduce)': {
          '&::before, &::after': { animation: 'none' },
        },
      }}
    />
  );
}

export { OndasDoMegafone };
