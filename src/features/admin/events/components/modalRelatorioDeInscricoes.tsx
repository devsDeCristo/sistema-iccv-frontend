import {
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useGetEvents } from '../api/getEvents';
import { EventDetails } from '../types';
import { baixarPdfNaFila } from '../../../../utils/pdfNaFila';

type EventoDoRelatorio = { id: string; name: string };

/**
 * Escolha dos grupos que entram no relatório de inscrições. Todos vêm
 * marcados; o PDF é gerado no servidor, na fila de PDFs.
 */
function ModalRelatorioDeInscricoes({
  evento,
  onFechar,
}: {
  /** evento escolhido; `null` fecha o diálogo */
  evento: EventoDoRelatorio | null;
  onFechar: () => void;
}) {
  const { data, isLoading } = useGetEvents(
    { eventId: evento?.id, painel: true },
    { enabled: !!evento }
  );
  const grupos = evento ? ((data as EventDetails)?.groupRoles ?? []) : [];
  const [marcados, setMarcados] = useState<string[]>([]);
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    setMarcados(grupos.map((g) => g.id!));
    // só quando chegam os grupos de outro evento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, evento]);

  const alternar = (id: string) =>
    setMarcados((atual) =>
      atual.includes(id) ? atual.filter((m) => m !== id) : [...atual, id]
    );

  const todos = grupos.length > 0 && marcados.length === grupos.length;

  const gerar = async () => {
    if (!evento) return;
    const ids = grupos.map((g) => g.id!).filter((id) => marcados.includes(id));
    setGerando(true);
    await baixarPdfNaFila(
      `/events/${evento.id}/relatorio-de-inscricoes${
        todos ? '' : `?grupos=${ids.join(',')}`
      }`,
      'relatorio-de-inscricoes.pdf'
    );
    setGerando(false);
    onFechar();
  };

  return (
    <Dialog
      open={!!evento}
      onClose={gerando ? undefined : onFechar}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>
        Relatório de inscrições
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Picos de inscrição e tempo até esgotar de cada grupo de{' '}
          <strong>{evento?.name}</strong>. Escolha os grupos:
        </Typography>

        {isLoading ? (
          <Stack alignItems="center" sx={{ py: 3 }}>
            <CircularProgress size={24} />
          </Stack>
        ) : grupos.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Este evento não tem grupos.
          </Typography>
        ) : (
          <Stack>
            <FormControlLabel
              label={<strong>Todos</strong>}
              control={
                <Checkbox
                  checked={todos}
                  indeterminate={marcados.length > 0 && !todos}
                  onChange={() =>
                    setMarcados(todos ? [] : grupos.map((g) => g.id!))
                  }
                />
              }
            />
            {grupos.map((grupo) => (
              <FormControlLabel
                key={grupo.id}
                label={grupo.name}
                sx={{ ml: 2 }}
                control={
                  <Checkbox
                    checked={marcados.includes(grupo.id!)}
                    onChange={() => alternar(grupo.id!)}
                  />
                }
              />
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button color="inherit" onClick={onFechar} disabled={gerando}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={gerar}
          disabled={marcados.length === 0 || gerando}
        >
          {gerando ? 'Gerando…' : 'Gerar PDF'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export { ModalRelatorioDeInscricoes };
export type { EventoDoRelatorio };
