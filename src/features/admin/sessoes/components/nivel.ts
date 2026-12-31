import { useTheme } from '@mui/material';
import { Nivel } from '../api';

export const ROTULO_DO_NIVEL: Record<Nivel, string> = {
  alta: 'Alto',
  media: 'Médio',
  baixa: 'Baixo',
};

export const NIVEIS: Nivel[] = ['alta', 'media', 'baixa'];

/** O nível mais grave entre os alertas */
export const pior = (alertas: { nivel: Nivel }[]) =>
  NIVEIS.find((nivel) => alertas.some((alerta) => alerta.nivel === nivel));

/** Alto em vermelho, médio em laranja, baixo em azul */
export function useCorDoNivel(): Record<Nivel, string> {
  return useTheme().palette.mode === 'dark'
    ? { alta: '#FF9D8A', media: '#F3B277', baixa: '#8CC4F5' }
    : { alta: '#B3261E', media: '#A64B00', baixa: '#1F5F9E' };
}
