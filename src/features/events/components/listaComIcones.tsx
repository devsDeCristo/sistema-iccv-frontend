import { ComponentType } from 'react';
import { Box, SvgIconProps } from '@mui/material';

export interface ItemComIcone {
  Icone: ComponentType<SvgIconProps>;
  texto: string;
}

/** O que continua valendo e o que muda, dentro da `JanelaDeAviso` */
function ListaComIcones({ itens }: { itens: ItemComIcone[] }) {
  return (
    <Box
      component="ul"
      sx={{
        display: 'grid',
        gap: 1.25,
        width: '100%',
        m: 0,
        mt: 1.25,
        p: 0,
        listStyle: 'none',
        textAlign: 'left',
        lineHeight: 1.45,
        color: 'text.secondary',
        '& li': { display: 'flex', gap: 1.25 },
        '& svg': { flexShrink: 0, fontSize: 21, color: 'primary.main' },
      }}
    >
      {itens.map(({ Icone, texto }) => (
        <li key={texto}>
          <Icone />
          {texto}
        </li>
      ))}
    </Box>
  );
}

export { ListaComIcones };
