import { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

import { NavTabOption, NavTabs } from '../../../../components/navTabs';

interface LinhaDeAbasProps<T> {
  value: T;
  onChange: (value: T) => void;
  options: NavTabOption<T>[];
  /** Uma frase curta ao lado das abas; quando não cabe, vai para baixo */
  texto?: ReactNode;
  /** Um controle na ponta da direita (o período) */
  children?: ReactNode;
}

/**
 * As abas da tesouraria e o que vai na mesma linha delas. No celular as abas
 * dividem a largura, sem ícone.
 */
function LinhaDeAbas<T extends string>({
  value,
  onChange,
  options,
  texto,
  children,
}: LinhaDeAbasProps<T>) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: { xs: 1.5, sm: 2 },
        mb: { xs: 1.5, sm: 2 },
      }}
    >
      <NavTabs
        value={value}
        onChange={onChange}
        options={options}
        sx={{
          flexShrink: 0,
          width: { xs: '100%', sm: 'fit-content' },
          '& .MuiTab-root': {
            flex: { xs: '1 1 auto', sm: 'none' },
            px: { xs: 0.5, sm: 2 },
            fontSize: { xs: 13, sm: 14 },
          },
          '& .MuiTab-root .MuiTab-iconWrapper': {
            display: { xs: 'none', sm: 'block' },
            mr: 0,
            fontSize: 18,
          },
        }}
      />
      {texto && (
        <Typography
          sx={{
            order: { xs: 3, lg: 0 },
            flex: { xs: '1 1 100%', lg: '1 1 240px' },
            fontSize: 13,
            lineHeight: 1.45,
            textAlign: { lg: 'right' },
            textWrap: { lg: 'balance' },
            color: 'text.secondary',
          }}
        >
          {texto}
        </Typography>
      )}
      {children}
    </Box>
  );
}

export { LinhaDeAbas };
