import { ComponentType } from 'react';
import { Box, SvgIconProps, SxProps, Theme } from '@mui/material';
import { ACAO } from '../../../themes/cores';

interface IconeDaSacolaProps {
  Icone: ComponentType<SvgIconProps>;
  unidades: number;
  sx?: SxProps<Theme>;
}

/** A sacola com o contador no canto, que pula a cada mudança */
function IconeDaSacola({ Icone, unidades, sx }: IconeDaSacolaProps) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={[
        {
          position: 'relative',
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          width: 40,
          height: 40,
          borderRadius: '11px',
          '& svg': { fontSize: 22 },
          '& i': {
            position: 'absolute',
            right: -6,
            top: -6,
            minWidth: 21,
            height: 21,
            px: 0.5,
            borderRadius: 99,
            backgroundColor: ACAO.fundo,
            color: ACAO.texto,
            fontStyle: 'normal',
            fontSize: 12,
            fontWeight: 700,
            lineHeight: '21px',
            textAlign: 'center',
            '@keyframes pular': { '40%': { scale: '1.4' } },
            '@media (prefers-reduced-motion: no-preference)': {
              animation: 'pular .4s',
            },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Icone />
      {unidades > 0 && <i key={unidades}>{unidades}</i>}
    </Box>
  );
}

export { IconeDaSacola };
