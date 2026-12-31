import { Box, Button, Paper, Skeleton, Typography } from '@mui/material';
import { WarningAmberRounded } from '@mui/icons-material';
import { Loading } from '../../../../components/loading';
import { cartaoDoPix } from './cartaoDoPix';
import { PapelDoQr } from './qrDoPix';

/** A tela em branco, no formato do QR aguardando, o caso comum ao abrir */
function AbrindoOPix() {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Skeleton
        variant="rounded"
        sx={{
          height: 160,
          mx: { xs: -2, sm: 0 },
          mt: { xs: -2, sm: 0 },
          borderRadius: { xs: 0, sm: '16px' },
        }}
      />
      <Paper elevation={0} sx={cartaoDoPix.cartao}>
        <Box sx={{ ...cartaoDoPix.lado, minHeight: { xs: 330, md: 400 } }}>
          <Loading frase="Abrindo o pagamento" tamanho={84} />
        </Box>
        <Box sx={cartaoDoPix.dados}>
          {[44, 46, 40, 66, 44, 56].map((altura, i) => (
            <Skeleton
              key={i}
              variant="rounded"
              height={altura}
              width={['80%', '60%'][i] ?? '100%'}
              sx={{ borderRadius: '9px' }}
            />
          ))}
        </Box>
      </Paper>
    </Box>
  );
}

function PixNaoEncontrado({ onIr }: { onIr: () => void }) {
  return (
    <Paper
      elevation={0}
      sx={{
        display: 'grid',
        justifyItems: 'center',
        gap: 1.5,
        px: { xs: 2, sm: 2.5 },
        py: { xs: 3, sm: 6.5 },
        borderRadius: '16px',
        border: '1px solid',
        borderColor: 'divider',
        textAlign: 'center',
      }}
    >
      <Box sx={{ width: 150 }}>
        <PapelDoQr
          pequeno
          codigo="pagamento não encontrado"
          Apagado={WarningAmberRounded}
        />
      </Box>
      <Typography
        component="h1"
        sx={{ fontSize: { xs: 20, sm: 24 }, fontWeight: 700, lineHeight: 1.2 }}
      >
        Pagamento não encontrado
      </Typography>
      <Typography sx={{ maxWidth: '58ch', color: 'text.secondary' }}>
        Este endereço não corresponde a um pagamento seu. Gere o pagamento de
        novo em Minhas inscrições.
      </Typography>
      <Button
        variant="contained"
        onClick={onIr}
        sx={{
          width: { xs: '100%', sm: 'auto' },
          minHeight: { xs: 44, lg: 40 },
        }}
      >
        Ir para Minhas inscrições
      </Button>
    </Paper>
  );
}

export { AbrindoOPix, PixNaoEncontrado };
