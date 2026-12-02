import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { usePostClonarEvento } from '../api/postClonarEvento';

type EventoParaClonar = { id: string; name: string };

/**
 * Pede só o que não pode repetir — nome e período — e abre a edição do evento
 * novo para o resto ser revisado. Ele nasce inativo: nada vai ao ar, nem
 * avisa ninguém, antes de o admin conferir.
 */
function ModalClonarEvento({
  evento,
  onFechar,
}: {
  /** evento escolhido; `null` fecha o diálogo */
  evento: EventoParaClonar | null;
  onFechar: () => void;
}) {
  const navigate = useNavigate();
  const { mutate: clonar, isLoading } = usePostClonarEvento();
  const [nome, setNome] = useState('');
  const [periodo, setPeriodo] = useState<Intervalo>({ de: null, ate: null });

  useEffect(() => {
    if (!evento) return;
    setNome(`${evento.name} (cópia)`);
    setPeriodo({ de: null, ate: null });
  }, [evento]);

  const pronto = !!nome.trim() && !!periodo.de && !!periodo.ate;

  const enviar = () =>
    evento &&
    periodo.de &&
    periodo.ate &&
    clonar(
      {
        eventId: evento.id,
        name: nome.trim(),
        startDate: periodo.de.toISOString(),
        endDate: periodo.ate.toISOString(),
      },
      {
        onSuccess: (novo) => {
          toast.success(
            'Evento clonado. Revise e ative quando estiver pronto.'
          );
          onFechar();
          navigate(`/admin/eventos/${novo.id}/editar`);
        },
        onError: (erro: any) => {
          toast.error(
            [erro?.response?.data?.message].flat()[0] ??
              'Não foi possível clonar o evento.'
          );
        },
      }
    );

  return (
    <Dialog
      open={!!evento}
      onClose={isLoading ? undefined : onFechar}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>Clonar evento</DialogTitle>
      <DialogContent>
        <Stack gap={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            O evento novo vem com as configurações de{' '}
            <strong>{evento?.name}</strong>: textos, local, grupos e valores,
            loja, certificado e os quartos, equipes e transportes — vazios.
            Inscrições, lista de espera, pagamentos e a equipe do evento (admins
            e tesoureiros) não vêm.
          </Typography>
          <TextField
            size="small"
            label="Nome do evento novo"
            required
            autoFocus
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            disabled={isLoading}
          />
          <SeletorDeIntervalo
            label="Período do evento novo"
            semHora
            required
            value={periodo}
            onChange={setPeriodo}
            sx={{ width: '100%' }}
          />
          <Typography variant="caption" color="text.secondary">
            Ele nasce inativo. As datas de abertura dos lotes acompanham o novo
            início.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button color="inherit" onClick={onFechar} disabled={isLoading}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={enviar}
          disabled={!pronto || isLoading}
        >
          {isLoading ? 'Clonando…' : 'Clonar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export { ModalClonarEvento };
export type { EventoParaClonar };
