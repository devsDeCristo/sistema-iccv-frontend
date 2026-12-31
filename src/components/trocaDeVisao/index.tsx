import { useState } from 'react';
import {
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { GridView, TableRowsOutlined } from '@mui/icons-material';

/** Tabela na tela grande, cards na média (a pessoa troca) e no celular (sempre) */
export function useVisao() {
  const { breakpoints } = useTheme();
  const grande = useMediaQuery(breakpoints.up('lg'));
  const celular = useMediaQuery(breakpoints.down('sm'));
  const [escolhida, setEscolhida] = useState<'tabela' | 'cards' | null>(null);
  const emCards =
    celular || (escolhida ?? (grande ? 'tabela' : 'cards')) === 'cards';

  return {
    emCards,
    troca: !celular && (
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label="Visão"
        value={emCards ? 'cards' : 'tabela'}
        onChange={(_, visao) => visao && setEscolhida(visao)}
        sx={{ flexShrink: 0, '& svg': { fontSize: 20 } }}
      >
        <ToggleButton value="tabela" aria-label="Tabela" title="Tabela">
          <TableRowsOutlined />
        </ToggleButton>
        <ToggleButton value="cards" aria-label="Cards" title="Cards">
          <GridView />
        </ToggleButton>
      </ToggleButtonGroup>
    ),
  };
}
