import { Box, Button } from '@mui/material';
import { Refresh } from '@mui/icons-material';
import { EstadoVazio } from '../estadoVazio';
import { Marca } from '../marca';

/** Quando a tela quebra ou o arquivo dela não chega (internet caída) */
function ErroNaTela() {
  return (
    <Box
      role="alert"
      sx={{ display: 'grid', placeContent: 'center', minHeight: '100vh', p: 2 }}
    >
      <EstadoVazio
        desenho={<Marca />}
        titulo="Esta tela não abriu"
        acao={
          <Button
            variant="contained"
            startIcon={<Refresh />}
            onClick={() => window.location.reload()}
          >
            Tentar de novo
          </Button>
        }
      >
        Confira a internet e tente de novo. O que já foi salvo continua salvo.
      </EstadoVazio>
    </Box>
  );
}

export { ErroNaTela };
