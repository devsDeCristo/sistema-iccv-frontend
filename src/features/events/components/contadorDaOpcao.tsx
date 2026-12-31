import { Box, IconButton } from '@mui/material';
import { Add, DeleteOutline, Remove } from '@mui/icons-material';
import { EventProductVariant } from '../../admin/events/types';
import { maximoDaOpcao } from '../sacola';

interface ContadorDaOpcaoProps {
  /** O nome do produto, para o leitor de tela */
  produto: string;
  variante: EventProductVariant;
  quantidade: number;
  disabled?: boolean;
  /** Na sacola, a última unidade sai pela lixeira */
  comLixeira?: boolean;
  onAlterar: (delta: number) => void;
}

/** O − e o + de uma opção do produto */
function ContadorDaOpcao({
  produto,
  variante,
  quantidade,
  disabled,
  comLixeira = false,
  onAlterar,
}: ContadorDaOpcaoProps) {
  const deQuem = `${produto} ${variante.name}`;
  const tira = comLixeira && quantidade === 1;
  const botao = {
    width: { xs: 44, lg: 36 },
    height: { xs: 44, lg: 36 },
    borderRadius: '10px',
    border: '1px solid',
    borderColor: 'border',
    color: 'primary.main',
    '& svg': { fontSize: 18 },
    '&.Mui-disabled': { borderColor: 'border', opacity: 0.45 },
  };

  return (
    <Box
      sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}
    >
      <IconButton
        aria-label={
          tira
            ? `Tirar ${deQuem} da sacola`
            : `Remover uma unidade de ${deQuem}`
        }
        disabled={quantidade === 0 || disabled}
        onClick={() => onAlterar(-1)}
        sx={{ ...botao, ...(tira && { color: 'error.main' }) }}
      >
        {tira ? <DeleteOutline /> : <Remove />}
      </IconButton>
      <Box
        component="b"
        aria-live="polite"
        sx={{
          minWidth: 30,
          textAlign: 'center',
          fontSize: 16,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {quantidade}
      </Box>
      <IconButton
        aria-label={`Adicionar uma unidade de ${deQuem}`}
        disabled={quantidade >= maximoDaOpcao(variante) || disabled}
        onClick={() => onAlterar(1)}
        sx={botao}
      >
        <Add />
      </IconButton>
    </Box>
  );
}

export { ContadorDaOpcao };
