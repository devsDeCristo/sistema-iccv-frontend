import { useTheme } from '@mui/material';
import { Nivel } from '../api';

export const ROTULO_DO_NIVEL: Record<Nivel, string> = {
  alta: 'Alto',
  media: 'Médio',
  baixa: 'Baixo',
};

/** Alto em vermelho, médio em laranja, baixo em azul — as cores dos chips */
export function useCorDoNivel(): Record<Nivel, string> {
  const { palette } = useTheme();
  return {
    alta: palette.chips.canceled,
    media: palette.chips.alert,
    baixa: palette.chips.info,
  };
}
