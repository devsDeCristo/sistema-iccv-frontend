import { Box } from '@mui/material';

/** O que cada cor da barra quer dizer */
export function Legenda({ itens }: { itens: { nome: string; cor: string }[] }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '4px 16px',
        fontSize: 14,
        color: 'text.secondary',
      }}
    >
      {itens.map(({ nome, cor }) => (
        <Box
          key={nome}
          component="span"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            '&::before': {
              content: '""',
              width: 12,
              height: 12,
              borderRadius: '3px',
              backgroundColor: cor,
            },
          }}
        >
          {nome}
        </Box>
      ))}
    </Box>
  );
}
