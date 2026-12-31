import { useState } from 'react';
import { Link } from 'react-router-dom';
import { alpha, Box, Button, Typography } from '@mui/material';
import { ConfirmationNumberOutlined } from '@mui/icons-material';
import dayjs from 'dayjs';
import { FaixaDeBoasVindas } from '../../../components/faixaDeBoasVindas';
import { SimboloCarregando } from '../../../components/loading';
import { JanelasDaInscricao } from '../../myRegisters/components/janelasDaInscricao';
import { emAndamento } from '../../admin/events/utils/eventStatus';
import { PAPEL } from '../../../themes/cores';
import { MeuIngresso, useMeusIngressos } from '../useMeusIngressos';

/** Onde a lista de eventos começa: para onde o "Ver eventos" rola */
export const ANCORA_DOS_EVENTOS = 'proximos-eventos';

/** O que falta para o evento, depois do nome dele na frase */
function quantoFalta({ event }: MeuIngresso) {
  if (emAndamento(event))
    return { antes: 'está', destaque: 'acontecendo agora' };
  const dias = dayjs(event.startDate)
    .startOf('day')
    .diff(dayjs().startOf('day'), 'day');
  return {
    antes: 'começa',
    destaque: dias === 1 ? 'amanhã' : `em ${dias} dias`,
  };
}

const styles = {
  texto: {
    mt: 1,
    maxWidth: { xs: 'calc(100% - 96px)', sm: '32em' },
    fontSize: { xs: 14, sm: 16 },
    '&.MuiTypography-root': { color: '#BAB3C1' },
    '& strong': { fontWeight: 600, color: PAPEL },
  },
  botoes: {
    display: 'flex',
    flexDirection: { xs: 'column', sm: 'row' },
    gap: 1.5,
    mt: 2,
    '& .MuiButton-root': { minHeight: { xs: 44, lg: 40 }, px: 2.5 },
  },
  contorno: {
    color: PAPEL,
    border: `1px solid ${alpha(PAPEL, 0.34)}`,
    '&:hover': {
      borderColor: PAPEL,
      backgroundColor: 'rgba(255, 255, 255, .09)',
    },
  },
};

/**
 * A abertura da página inicial: a saudação, o próximo evento da pessoa e o
 * ingresso dele a um clique. Quem ainda não se inscreveu em nada recebe o
 * convite para escolher um evento.
 */
function BoasVindas({ rajada }: { rajada: number }) {
  const { ingressos, temHistorico, carregando } = useMeusIngressos();
  const [aberto, setAberto] = useState(false);
  // lista de espera ainda não é ingresso: a vaga pode não sair
  const proximo = ingressos.find(
    ({ inscricao }) => inscricao.registeredRoles.length > 0
  );
  const falta = proximo && quantoFalta(proximo);

  if (carregando) {
    return (
      <FaixaDeBoasVindas figura="purim" rajada={rajada}>
        <Box
          role="status"
          sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1.5 }}
        >
          <SimboloCarregando tamanho={36} />
          <Typography sx={{ fontSize: { xs: 14, sm: 16 } }}>
            Preparando sua página…
          </Typography>
        </Box>
      </FaixaDeBoasVindas>
    );
  }

  return (
    <FaixaDeBoasVindas
      figura={temHistorico ? 'comunidade' : 'ingresso'}
      rajada={rajada}
    >
      <Typography sx={styles.texto}>
        {proximo && falta ? (
          <>
            <strong>{proximo.event.name}</strong> {falta.antes}{' '}
            <strong>{falta.destaque}</strong>.
          </>
        ) : temHistorico ? (
          'Que bom ter você aqui. Veja o que vem por aí.'
        ) : (
          'Que bom ter você aqui. Escolha um evento e faça sua primeira inscrição.'
        )}
      </Typography>
      <Box sx={styles.botoes}>
        {proximo ? (
          <Button
            variant="contained"
            startIcon={<ConfirmationNumberOutlined />}
            onClick={() => setAberto(true)}
          >
            Ver meu ingresso
          </Button>
        ) : (
          <Button variant="contained" href={`#${ANCORA_DOS_EVENTOS}`}>
            Ver eventos
          </Button>
        )}
        {temHistorico && (
          <Button component={Link} to="/minhasInscricoes" sx={styles.contorno}>
            Minhas inscrições
          </Button>
        )}
      </Box>
      {proximo && (
        <JanelasDaInscricao
          inscricao={proximo.inscricao}
          periodo={proximo.event}
          aberta={aberto}
          onClose={() => setAberto(false)}
        />
      )}
    </FaixaDeBoasVindas>
  );
}

export { BoasVindas };
