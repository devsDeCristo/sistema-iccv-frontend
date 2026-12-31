import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useGetEvents } from '../api/getEvents';
import { Event, EventDetails } from '../types';
import { baixarPdfNaFila } from '../../../../utils/pdfNaFila';
import { Loading } from '../../../../components/loading';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { EventoNaJanela } from './pecasDaLista';

/**
 * Escolha dos grupos que entram no relatório de inscrições. Todos vêm
 * marcados; o PDF é gerado no servidor, na fila de PDFs.
 */
function ModalRelatorioDeInscricoes({
  evento,
  onFechar,
}: {
  /** evento escolhido; `null` fecha a janela */
  evento: Event | null;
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
    <ResponsiveModal
      open={!!evento}
      onClose={onFechar}
      disableClose={gerando}
      title="Relatório de inscrições"
      maxWidth="sm"
      actions={
        <>
          <Button size="large" onClick={onFechar} disabled={gerando}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={gerar}
            disabled={marcados.length === 0 || gerando}
          >
            {gerando ? 'Gerando…' : 'Gerar PDF'}
          </Button>
        </>
      }
    >
      {evento && <EventoNaJanela event={evento} />}
      <Typography sx={{ my: 1.5, fontSize: 14, color: 'text.secondary' }}>
        O PDF mostra os picos de inscrição e o tempo até esgotar de cada grupo.
      </Typography>

      {isLoading ? (
        <Loading frase="Buscando os grupos" py={3} />
      ) : grupos.length === 0 ? (
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Este evento não tem grupos.
        </Typography>
      ) : (
        <Box
          role="group"
          aria-label="Grupos do relatório"
          sx={{
            display: 'grid',
            gap: 1,
            gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
            '& .MuiFormControlLabel-root': {
              m: 0,
              minHeight: 44,
              border: 1,
              borderColor: 'border',
              borderRadius: 2,
            },
            '& .MuiFormControlLabel-label': { fontSize: 14 },
          }}
        >
          <FormControlLabel
            label={<strong>Todos os grupos</strong>}
            sx={{ gridColumn: '1 / -1' }}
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
              control={
                <Checkbox
                  checked={marcados.includes(grupo.id!)}
                  onChange={() => alternar(grupo.id!)}
                />
              }
            />
          ))}
        </Box>
      )}
    </ResponsiveModal>
  );
}

export { ModalRelatorioDeInscricoes };
