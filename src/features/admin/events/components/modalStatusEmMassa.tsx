import {
  Alert,
  alpha,
  Box,
  Button,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import {
  BlockOutlined,
  ShieldOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { EVENT_STATUS_LABELS } from '../constants';
import { Event, EventStatus } from '../types';
import {
  ResultadoDoStatusEmMassa,
  usePutStatusEmMassa,
} from '../api/putStatusEmMassa';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { corDoStatus } from '../utils/naLista';
import { EventoNaJanela } from './pecasDaLista';

/** O que cada status muda para quem se inscreve */
const OPCOES: {
  valor: EventStatus;
  ajuda: string;
  Icone: typeof BlockOutlined;
}[] = [
  {
    valor: 'ACTIVE',
    ajuda:
      'Aberto ao público: aparece na área do usuário para qualquer pessoa.',
    Icone: VisibilityOutlined,
  },
  {
    valor: 'TEST',
    ajuda: 'Ensaio antes de abrir: só admin e super admin enxergam.',
    Icone: ShieldOutlined,
  },
  {
    valor: 'INACTIVE',
    ajuda: 'Desligado: não aparece para ninguém na área do usuário.',
    Icone: BlockOutlined,
  },
];

/**
 * O mesmo status para os eventos marcados na lista.
 *
 * O servidor confere cada evento: só muda os da igreja que a pessoa
 * administra. Os outros voltam listados aqui, sem desfazer o que deu certo.
 */
function ModalStatusEmMassa({
  open,
  eventos,
  onClose,
  onConcluir,
}: {
  open: boolean;
  eventos: Event[];
  onClose: () => void;
  /** depois de aplicar: os ids que o servidor recusou ficam marcados */
  onConcluir: (recusados: string[]) => void;
}) {
  const theme = useTheme();
  const { mutate: aplicar, isLoading } = usePutStatusEmMassa();
  const [status, setStatus] = useState<EventStatus>('ACTIVE');
  const [resultado, setResultado] = useState<ResultadoDoStatusEmMassa | null>(
    null
  );

  useEffect(() => {
    if (!open) return;
    setStatus('ACTIVE');
    setResultado(null);
  }, [open]);

  const enviar = () =>
    aplicar(
      { eventIds: eventos.map(({ id }) => id), status },
      {
        onSuccess: (resposta) => {
          if (!resposta.falhas.length) {
            toast.success(
              resposta.atualizados === 1
                ? 'Status do evento atualizado.'
                : `${resposta.atualizados} eventos atualizados.`
            );
            onConcluir([]);
            return;
          }
          // com recusa, a janela fica aberta mostrando quais e por quê
          setResultado(resposta);
        },
        onError: (erro: any) => {
          toast.error(
            [erro?.response?.data?.message].flat()[0] ??
              'Não foi possível mudar o status.'
          );
        },
      }
    );

  const fecharResultado = () =>
    onConcluir(resultado?.falhas.map((falha) => falha.eventId) ?? []);

  const fechar = () => (resultado ? fecharResultado() : onClose());

  return (
    <ResponsiveModal
      open={open}
      onClose={fechar}
      disableClose={isLoading}
      title="Mudar status"
      maxWidth="sm"
      actions={
        resultado ? (
          <Button size="large" variant="contained" onClick={fechar}>
            Fechar
          </Button>
        ) : (
          <>
            <Button size="large" onClick={fechar} disabled={isLoading}>
              Cancelar
            </Button>
            <Button
              size="large"
              variant="contained"
              onClick={enviar}
              disabled={
                isLoading || eventos.every((evento) => evento.status === status)
              }
            >
              {isLoading ? 'Aplicando…' : `Aplicar a ${eventos.length}`}
            </Button>
          </>
        )
      }
    >
      {resultado ? (
        <>
          {resultado.atualizados > 0 && (
            <Alert severity="success" sx={{ mb: 1.5 }}>
              {resultado.atualizados === 1
                ? '1 evento atualizado'
                : `${resultado.atualizados} eventos atualizados`}
            </Alert>
          )}
          <Alert severity="warning">
            <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
              {resultado.falhas.length === 1
                ? '1 evento ficou de fora'
                : `${resultado.falhas.length} eventos ficaram de fora`}
            </Typography>
            {resultado.falhas.map((falha) => (
              <Typography key={falha.eventId} sx={{ mt: 0.5, fontSize: 14 }}>
                <strong>{falha.nome ?? 'Evento'}</strong>: {falha.motivo}
              </Typography>
            ))}
            <Typography sx={{ mt: 0.5, fontSize: 14 }}>
              Os que ficaram de fora continuam marcados na lista.
            </Typography>
          </Alert>
        </>
      ) : (
        <Stack gap={1}>
          {eventos.slice(0, 3).map((evento) => (
            <EventoNaJanela key={evento.id} event={evento} />
          ))}
          {eventos.length > 3 && (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              e mais {eventos.length - 3}
            </Typography>
          )}
          <Stack gap={1} role="radiogroup" aria-label="Novo status" mt={1}>
            {OPCOES.map(({ valor, ajuda, Icone }) => {
              const cor = corDoStatus(theme, valor);
              return (
                <CartaoDeEscolha
                  key={valor}
                  marcado={status === valor}
                  onEscolher={() => setStatus(valor)}
                  titulo={EVENT_STATUS_LABELS[valor]}
                  apoio={ajuda}
                  cor={cor}
                  figura={
                    <Box
                      sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 36,
                        height: 36,
                        borderRadius: 2,
                        color: cor,
                        backgroundColor: alpha(cor, 0.14),
                        '& svg': { fontSize: 20 },
                      }}
                    >
                      <Icone />
                    </Box>
                  }
                />
              );
            })}
          </Stack>
        </Stack>
      )}
    </ResponsiveModal>
  );
}

export { ModalStatusEmMassa };
