import { ReactNode, useState } from 'react';
import {
  alpha,
  Button,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from '@mui/material';
import { WarningAmberOutlined } from '@mui/icons-material';

/** O que falta e em que passo está */
export interface Pendencia {
  passo: number;
  texto: string;
}

interface RodapeDoCadastroProps {
  /** Voltar ou cancelar */
  voltar: ReactNode;
  /** O que já dá para dizer: "A seguir: Dados", as mudanças */
  recado?: ReactNode;
  pendencias: Pendencia[];
  onPendencia: (pendencia: Pendencia) => void;
  /** Os botões da direita */
  children: ReactNode;
}

/** Os botões presos no pé da tela, com o que ainda falta preencher */
function RodapeDoCadastro({
  voltar,
  recado,
  pendencias,
  onPendencia,
  children,
}: RodapeDoCadastroProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [primeira] = pendencias;
  const resto = pendencias.length - 1;

  return (
    <Paper
      sx={{
        position: 'sticky',
        zIndex: 3,
        bottom: { xs: 8, sm: 12 },
        display: 'flex',
        alignItems: 'center',
        flexWrap: { xs: 'wrap', xl: 'nowrap' },
        gap: { xs: 1, sm: 1.5 },
        p: { xs: 1, sm: 1.25 },
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 10px 28px rgba(20, 10, 30, .14)',
        // no celular os recados ficam em cima e os botões dividem a linha
        '& > .aviso': {
          order: { xs: -1, sm: 0 },
          flex: { xs: '1 0 100%', sm: '0 1 auto' },
          minWidth: 0,
          justifyContent: 'flex-start',
        },
        '& > .direita': { ml: { sm: 'auto' }, flex: { xs: 1, sm: 'none' } },
        '& > .direita ~ .direita': { ml: 0 },
        '& > .MuiButton-contained': { minWidth: { sm: 132 } },
      }}
    >
      {voltar}
      {recado}
      {primeira && (
        <Button
          className="aviso"
          startIcon={<WarningAmberOutlined />}
          aria-haspopup={resto ? 'menu' : undefined}
          onClick={(e) =>
            resto ? setAncora(e.currentTarget) : onPendencia(primeira)
          }
          sx={({ palette }) => ({
            px: 1.5,
            textAlign: 'left',
            lineHeight: 1.25,
            fontWeight: 500,
            color: 'warning.main',
            backgroundColor: alpha(palette.warning.main, 0.11),
            '&:hover': { backgroundColor: alpha(palette.warning.main, 0.18) },
          })}
        >
          {primeira.texto}
          {resto > 0 && ` e mais ${resto}`}
        </Button>
      )}
      {children}

      <Menu
        anchorEl={ancora}
        open={!!ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {pendencias.map((pendencia, i) => (
          <MenuItem
            key={i}
            onClick={() => {
              setAncora(null);
              onPendencia(pendencia);
            }}
            sx={{ whiteSpace: 'normal' }}
          >
            <Typography sx={{ fontSize: 14 }}>{pendencia.texto}</Typography>
          </MenuItem>
        ))}
      </Menu>
    </Paper>
  );
}

export { RodapeDoCadastro };
