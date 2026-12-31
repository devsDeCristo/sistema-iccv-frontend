import React from 'react';
import { Chip, ChipProps, alpha } from '@mui/material';
import { styled } from '@mui/material/styles';

interface CustomChipProps extends ChipProps {
  customColor: string;
}

/**
 * Chip de status do sistema: fundo na cor esmaecida, texto na cor cheia.
 */
const StyledChip = styled(Chip)<{ customColor: string }>(
  ({ customColor, size }) => ({
    color: customColor,
    backgroundColor: alpha(customColor, 0.13),
    fontWeight: 600,
    ...(size === 'small' && {
      fontSize: 13,
      '& .MuiChip-label': { paddingInline: 9 },
    }),
  })
);

// a ref chega ao Chip do MUI: o `Tooltip` ancora nela, e sem isto o chip
// precisava de um span em volta, que o soltava da largura da célula
const CustomChip = React.forwardRef<HTMLDivElement, CustomChipProps>(
  ({ customColor, ...props }, ref) => {
    return <StyledChip ref={ref} customColor={customColor} {...props} />;
  }
);
CustomChip.displayName = 'CustomChip';

export default CustomChip;
