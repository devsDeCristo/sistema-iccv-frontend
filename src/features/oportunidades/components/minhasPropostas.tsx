import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Typography, useTheme } from '@mui/material';
import {
  Add,
  ChevronRight,
  DeleteOutline,
  EditOutlined,
  PeopleOutline,
} from '@mui/icons-material';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useMinhasPropostas, useRetirarProposta } from '../api';
import { gradeDeVagasSx } from '../gradeDeVagas';
import { OportunidadeDaIgreja } from '../types';
import { CardDaVaga, ContratoCarregando } from './cardDaVaga';
import { EtiquetaDaVaga } from './etiquetaDaVaga';
import { SemVagas } from './semVagas';

/**
 * As vagas que a pessoa propôs à igreja, nos mesmos contratos da vitrine, com
 * o pé trocado pela situação e as opções de cada uma: a pendente ela edita e
 * retira; a aprovada mostra os candidatos (quem propôs os vê, como o admin);
 * a recusada traz o motivo.
 */
export function MinhasPropostas() {
  const { palette } = useTheme();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useMinhasPropostas(true);
  const retirar = useRetirarProposta();
  const [retirando, setRetirando] = useState<OportunidadeDaIgreja | null>(null);

  const rodape = (o: OportunidadeDaIgreja) => {
    if (o.status === 'REJECTED') {
      return (
        <>
          <EtiquetaDaVaga rotulo="Recusada" cor={palette.error.main} />
          <Typography
            sx={{
              mt: 0.5,
              fontSize: 13,
              lineHeight: 1.4,
              color: 'error.main',
              overflowWrap: 'anywhere',
            }}
          >
            {o.rejectionReason
              ? `Motivo: ${o.rejectionReason}`
              : 'Recusada sem motivo informado'}
          </Typography>
        </>
      );
    }
    const quantas = o.interests.length;
    return (
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {o.status === 'PENDING' ? (
          <EtiquetaDaVaga
            rotulo="Aguardando aprovação"
            cor={palette.warning.main}
          />
        ) : o.encerrada ? (
          <EtiquetaDaVaga rotulo="Encerrada" cor={palette.text.secondary} />
        ) : (
          <EtiquetaDaVaga rotulo="Aprovada" cor={palette.success.main} check />
        )}
        <Box
          sx={{
            display: 'flex',
            gap: 0.5,
            my: -0.5,
            mr: -1,
            ml: 'auto',
            '& .MuiButton-root': { px: 1, fontSize: 13 },
          }}
        >
          {o.status === 'PENDING' ? (
            <>
              <Button
                size="small"
                startIcon={<EditOutlined />}
                aria-label={`Editar a proposta ${o.title}`}
                onClick={() => navigate(`/oportunidades/propostas/${o.id}`)}
              >
                Editar
              </Button>
              <Button
                size="small"
                color="error"
                startIcon={<DeleteOutline />}
                aria-label={`Retirar a proposta ${o.title}`}
                onClick={() => setRetirando(o)}
              >
                Retirar
              </Button>
            </>
          ) : (
            <Button
              size="small"
              startIcon={<PeopleOutline />}
              endIcon={<ChevronRight />}
              onClick={() =>
                navigate(`/oportunidades/propostas/${o.id}/candidaturas`)
              }
            >
              {quantas === 1 ? '1 candidatura' : `${quantas} candidaturas`}
            </Button>
          )}
        </Box>
      </Box>
    );
  };

  if (isError && !data) {
    return (
      <SemVagas
        titulo="Não deu para buscar as suas propostas"
        acao={
          <Button variant="outlined" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        }
      />
    );
  }
  if (data && !data.length) {
    return (
      <SemVagas
        titulo="Você ainda não propôs nenhuma vaga"
        acao={
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/oportunidades/propor')}
          >
            Propor uma vaga
          </Button>
        }
      />
    );
  }

  return (
    <>
      <Alert severity="info" sx={{ mb: 2 }}>
        A proposta só vai ao ar depois que o admin da igreja aprova. Enquanto
        estiver pendente, você pode editar ou retirar. Aprovada, você passa a
        ver os candidatos dela.
      </Alert>
      <Box sx={gradeDeVagasSx} aria-busy={isLoading}>
        {isLoading
          ? [0, 1, 2].map((i) => <ContratoCarregando key={i} />)
          : data?.map((o, i) => (
              <CardDaVaga key={o.id} vaga={o} ordem={i} rodape={rodape(o)} />
            ))}
      </Box>
      <ConfirmModal
        open={!!retirando}
        onClose={() => setRetirando(null)}
        perigo
        title="Retirar a proposta?"
        message={`“${retirando?.title ?? ''}” sai da fila do admin e não vai ao ar.`}
        confirmLabel="Retirar"
        onConfirm={() =>
          retirando &&
          retirar.mutate(retirando.id, {
            onSettled: () => setRetirando(null),
          })
        }
      />
    </>
  );
}
