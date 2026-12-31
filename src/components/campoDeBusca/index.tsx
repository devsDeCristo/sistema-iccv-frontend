import { ReactNode, Ref } from 'react';
import { Close, Search } from '@mui/icons-material';
import {
  IconButton,
  InputAdornment,
  SxProps,
  TextField,
  Theme,
} from '@mui/material';

interface CampoDeBuscaProps {
  valor: string;
  onChange: (valor: string) => void;
  /** Pelo que dá para procurar: "Nome, CPF ou família" */
  exemplo: string;
  /** O que o leitor de tela anuncia: "Buscar membro" */
  rotulo: string;
  autoFocus?: boolean;
  /** Para devolver o foco à busca (o balcão do check-in) */
  inputRef?: Ref<HTMLInputElement>;
  /** Outro jeito de procurar, no fim do campo: ler o QR do crachá */
  noFim?: ReactNode;
  sx?: SxProps<Theme>;
}

/** A busca das listas: a lupa, o exemplo dentro e o X para limpar */
function CampoDeBusca({
  valor,
  onChange,
  exemplo,
  rotulo,
  autoFocus,
  inputRef,
  noFim,
  sx,
}: CampoDeBuscaProps) {
  return (
    <TextField
      value={valor}
      onChange={(evento) => onChange(evento.target.value)}
      placeholder={exemplo}
      autoFocus={autoFocus}
      inputRef={inputRef}
      inputProps={{ 'aria-label': rotulo }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Search sx={{ fontSize: 20, color: 'text.secondary' }} />
          </InputAdornment>
        ),
        endAdornment: (valor || noFim) && (
          <InputAdornment position="end" sx={{ mr: -1 }}>
            {valor && (
              <IconButton
                aria-label="Limpar busca"
                onClick={() => onChange('')}
                sx={{ width: { xs: 40, lg: 32 }, height: { xs: 40, lg: 32 } }}
              >
                <Close sx={{ fontSize: 18 }} />
              </IconButton>
            )}
            {noFim}
          </InputAdornment>
        ),
      }}
      sx={[
        // ao lado de outros controles, ocupa o que sobrar da linha
        { flex: '1 1 170px', minWidth: 0 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}

export { CampoDeBusca };
