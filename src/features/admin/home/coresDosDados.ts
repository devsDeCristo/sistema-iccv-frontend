import { PaletteMode } from '@mui/material';

/**
 * As cores das barras e dos gráficos da home. São mais vivas que as dos avisos
 * do tema, e fora de um módulo só: aqui os números de todos dividem a tela.
 */
const CORES_DOS_DADOS = {
  light: {
    verde: '#1F8A6B',
    roxo: '#8450B8',
    ocre: '#B97C0E',
    coral: '#E0592F',
    vermelho: '#B3301F',
  },
  dark: {
    verde: '#2FA381',
    roxo: '#9A6FD6',
    ocre: '#C58A1C',
    coral: '#E0683F',
    vermelho: '#FF9D8A',
  },
};

export const coresDosDados = (modo: PaletteMode) => CORES_DOS_DADOS[modo];
