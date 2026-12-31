import {
  Box,
  Button,
  Stack,
  TextField,
  Theme,
  Typography,
} from '@mui/material';
import { Check, Close } from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { usePostClonarEvento } from '../api/postClonarEvento';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import {
  furos,
  linhaDoPicote,
  sombraDoIngresso,
} from '../../../events/components/ingresso';
import { formatarPeriodo } from '../../../events/utils';
import { Event } from '../types';
import { CapaNaLista, SeloDoStatus } from './pecasDaLista';

const styles = {
  titulo: {
    display: 'flex',
    alignItems: 'center',
    gap: 0.75,
    fontSize: 14,
    fontWeight: 600,
    '& svg': { fontSize: 18 },
  },
  texto: { fontSize: 14, lineHeight: 1.4, color: 'text.secondary' },
  corpo: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    alignItems: 'stretch',
    minHeight: 96,
    overflow: 'hidden',
    borderRadius: '14px 0 0 14px',
    bgcolor: 'background.paper',
    '& > :last-child': { alignSelf: 'center' },
    ...furos('direita'),
  },
  canhoto: {
    display: 'grid',
    placeItems: 'center',
    width: { xs: 88, sm: 112 },
    borderLeft: (theme: Theme) => linhaDoPicote(theme),
    borderRadius: '0 14px 14px 0',
    bgcolor: 'background.paper',
    ...furos('esquerda'),
  },
} as const;

/** Um dia só sai sem a hora: aqui só se escolhe o dia */
const dataDaPrevia = (de: Date, ate: Date) =>
  formatarPeriodo(de, ate, { comAno: true }).split(' · ')[0];

/**
 * Pede só o que não pode repetir — nome e período — e abre a edição do evento
 * novo para o resto ser revisado. Ele nasce inativo: nada vai ao ar, nem
 * avisa ninguém, antes de o admin conferir.
 */
function ModalClonarEvento({
  evento,
  onFechar,
}: {
  /** evento escolhido; `null` fecha a janela */
  evento: Event | null;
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
    <ResponsiveModal
      open={!!evento}
      onClose={onFechar}
      disableClose={isLoading}
      title="Clonar evento"
      maxWidth="sm"
      actions={
        <>
          <Button size="large" onClick={onFechar} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={!pronto || isLoading}
          >
            {isLoading ? 'Clonando…' : 'Clonar'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <TextField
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
        {evento && (
          <div>
            <Typography sx={{ ...styles.titulo, mb: 1 }}>
              Como vai nascer
            </Typography>
            <Box sx={{ display: 'flex', filter: sombraDoIngresso }}>
              <Box sx={styles.corpo}>
                <CapaNaLista
                  // a prévia nasce inativa, mas com as cores que ela vai ter
                  event={{ ...evento, status: 'ACTIVE' }}
                  logo={48}
                  sx={{ width: { xs: 86, sm: 120 } }}
                />
                <Box sx={{ minWidth: 0, p: 1.5 }}>
                  <Typography
                    sx={{
                      fontSize: 16,
                      fontWeight: 700,
                      lineHeight: 1.2,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {nome.trim() || 'Evento sem nome'}
                  </Typography>
                  <Typography sx={{ mt: 0.5, ...styles.texto }}>
                    {periodo.de && periodo.ate
                      ? dataDaPrevia(periodo.de, periodo.ate)
                      : 'Escolha as datas'}
                  </Typography>
                </Box>
              </Box>
              <Box sx={styles.canhoto}>
                <SeloDoStatus status="INACTIVE" />
              </Box>
            </Box>
          </div>
        )}
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
          }}
        >
          <div>
            <Typography sx={styles.titulo}>
              <Check color="success" /> Vem junto
            </Typography>
            <Typography sx={styles.texto}>
              Textos, local, grupos e valores, loja, certificado. Quartos,
              equipes e transportes vêm vazios.
            </Typography>
          </div>
          <div>
            <Typography sx={styles.titulo}>
              <Close /> Não vem
            </Typography>
            <Typography sx={styles.texto}>
              Inscrições, lista de espera, pagamentos e a equipe do evento
              (admins e tesoureiros).
            </Typography>
          </div>
        </Box>
        <Typography sx={styles.texto}>
          As datas de abertura dos lotes acompanham o novo início. Revise tudo e
          ative quando estiver pronto.
        </Typography>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalClonarEvento };
