import { Box, ButtonBase, SxProps, Theme } from '@mui/material';

interface PilulasDosAnosProps {
  itens: string[];
  atual: number;
  onIr: (posicao: number) => void;
  sx?: SxProps<Theme>;
}

/** Os botões que saltam de um ano para o outro, presos no alto ao rolar */
function PilulasDosAnos({ itens, atual, onIr, sx }: PilulasDosAnosProps) {
  return (
    <Box
      component="nav"
      aria-label="Ir para"
      sx={[
        {
          position: 'sticky',
          top: 0,
          zIndex: 4,
          display: 'flex',
          justifyContent: 'center',
          pt: 1,
          pb: 1.5,
          pointerEvents: 'none',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        sx={{
          display: 'flex',
          gap: '2px',
          maxWidth: '100%',
          p: 0.5,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          borderRadius: 99,
          border: 1,
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          boxShadow: '0 6px 18px rgba(40, 24, 50, .1)',
          pointerEvents: 'auto',
        }}
      >
        {itens.map((item, posicao) => (
          <ButtonBase
            key={item}
            aria-current={posicao === atual}
            onClick={() => onIr(posicao)}
            sx={{
              flexShrink: 0,
              minHeight: { xs: 44, lg: 36 },
              px: 1.75,
              borderRadius: 99,
              fontSize: 14,
              fontWeight: 600,
              color: 'text.secondary',
              transition: 'background-color .25s, color .25s',
              '&:hover, &.Mui-focusVisible': {
                backgroundColor: 'background.hover',
              },
              '&[aria-current=true]': {
                color: 'primary.main',
                backgroundColor: (theme) =>
                  `color-mix(in srgb, ${theme.palette.primary.main} 17%, ${theme.palette.background.paper})`,
              },
            }}
          >
            {item}
          </ButtonBase>
        ))}
      </Box>
    </Box>
  );
}

export { PilulasDosAnos };
