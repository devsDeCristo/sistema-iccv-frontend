import { Box, Button, Typography } from '@mui/material';
import { Church } from '../api/getChurches';
import { useDeleteChurch } from '../api/deleteChurch';
import { fachadaDaIgreja, predioDe } from '../fachada';
import { JanelaFachada } from './janelaFachada';

interface RemoverIgrejaProps {
  igreja: Church;
  onFechar: () => void;
}

function RemoverIgreja({ igreja, onFechar }: RemoverIgrejaProps) {
  // a recusa do servidor vem num aviso, com o motivo
  const { mutate: remover, isLoading: removendo } = useDeleteChurch({
    onSettled: onFechar,
  });

  return (
    <JanelaFachada
      titulo="Remover igreja?"
      onFechar={onFechar}
      predio={predioDe(igreja.id)}
      fachada={fachadaDaIgreja(igreja)}
      apagando
      placa={
        <Box
          component="strong"
          sx={{
            fontSize: 14,
            lineHeight: 1.25,
            fontWeight: 600,
            textWrap: 'balance',
          }}
        >
          {igreja.name}
        </Box>
      }
      acoes={
        <>
          <Button onClick={onFechar}>Cancelar</Button>
          <Button
            variant="contained"
            color="error"
            disabled={removendo}
            onClick={() => remover(igreja.id)}
          >
            {removendo ? 'Removendo…' : 'Sim, remover'}
          </Button>
        </>
      }
    >
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        &quot;{igreja.name}&quot; sai do sistema e não pode ser recuperada.
      </Typography>
    </JanelaFachada>
  );
}

export { RemoverIgreja };
