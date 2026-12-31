import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { TipoDeLancamento } from '../types';
import { segmentadoSx } from './estilos';

interface Props {
  valor: TipoDeLancamento;
  onChange: (tipo: TipoDeLancamento) => void;
  travado?: boolean;
}

/** A troca entre entrada e saída, no alto das janelas de lançamento */
function EntradaOuSaida({ valor, onChange, travado }: Props) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      aria-label="Tipo do lançamento"
      value={valor}
      disabled={travado}
      onChange={(_, novo) => novo && onChange(novo)}
      sx={segmentadoSx}
    >
      <ToggleButton value="INCOME" color="success">
        Entrada
      </ToggleButton>
      <ToggleButton value="EXPENSE" color="error">
        Saída
      </ToggleButton>
    </ToggleButtonGroup>
  );
}

export { EntradaOuSaida };
