import { Backdrop, Box, Skeleton, Typography } from '@mui/material';
import { Loading, SimboloCarregando } from '../../../components/loading';
import { colunasDaInscricao } from './colunasDaInscricao';

/** A inscrição em branco, enquanto o evento chega */
function AbrindoAInscricao() {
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
      <Skeleton variant="rounded" height={50} sx={{ borderRadius: '12px' }} />
      <Box sx={colunasDaInscricao}>
        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: { sm: '1fr 1fr' },
            gap: 1.5,
            alignContent: 'start',
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              variant="rounded"
              height={92}
              sx={{ borderRadius: '16px' }}
            />
          ))}
          <Loading
            frase="Abrindo a inscrição"
            sx={{ gridColumn: '1 / -1', height: 'auto', pt: 3 }}
          />
        </Box>
        <Skeleton
          variant="rounded"
          height={260}
          sx={{ display: { xs: 'none', lg: 'block' }, borderRadius: '14px' }}
        />
      </Box>
    </Box>
  );
}

/** Por cima de tudo, enquanto o checkout não responde */
function AbrindoOPagamento({ open }: { open: boolean }) {
  return (
    <Backdrop open={open} unmountOnExit sx={{ zIndex: 'modal' }}>
      <Box
        role="status"
        sx={{
          display: 'grid',
          justifyItems: 'center',
          gap: 2,
          px: 5.75,
          py: 3,
          borderRadius: '18px',
          backgroundColor: 'background.paper',
          color: 'text.primary',
        }}
      >
        <SimboloCarregando tamanho={92} />
        <Typography sx={{ fontWeight: 500 }}>Abrindo o pagamento...</Typography>
      </Box>
    </Backdrop>
  );
}

export { AbrindoAInscricao, AbrindoOPagamento };
