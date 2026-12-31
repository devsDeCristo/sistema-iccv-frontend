import { Box, Typography } from '@mui/material';
import { CartaoDeEscolha } from '../../../components/cartaoDeEscolha';
import { NewsSchedule } from '../types';
import { AgendamentosDaNoticia } from './agendamentosDaNoticia';

interface PassoAgendamentoProps {
  modo: 'agora' | 'agendar';
  onModo: (modo: 'agora' | 'agendar') => void;
  agendamentos: NewsSchedule[];
  onAgendamentos: (agendamentos: NewsSchedule[]) => void;
  disparados: NewsSchedule[];
  mostrarProblemas: boolean;
}

/** Passo 3: sai ao salvar ou nos horários marcados */
function PassoAgendamento({
  modo,
  onModo,
  agendamentos,
  onAgendamentos,
  disparados,
  mostrarProblemas,
}: PassoAgendamentoProps) {
  return (
    <>
      <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
        Quando publicar
      </Typography>
      <Box
        role="radiogroup"
        aria-label="Quando publicar"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' },
          gap: 1.5,
          '&& > *': { alignItems: 'flex-start' },
        }}
      >
        <CartaoDeEscolha
          marcado={modo === 'agora'}
          onEscolher={() => onModo('agora')}
          titulo="Imediatamente"
          apoio="Publica e envia ao salvar."
        />
        <CartaoDeEscolha
          marcado={modo === 'agendar'}
          onEscolher={() => onModo('agendar')}
          titulo="Agendar"
          apoio="Entra no mural no primeiro horário marcado e, em cada horário, sai de novo nos grupos do WhatsApp. Pode ser uma vez ou toda semana (ex.: toda terça às 12:00), no horário de Brasília."
        />
      </Box>

      {modo === 'agendar' && (
        <>
          <AgendamentosDaNoticia
            value={agendamentos}
            disparados={disparados}
            mostrarProblemas={mostrarProblemas}
            onChange={onAgendamentos}
          />
          {mostrarProblemas && !agendamentos.length && (
            <Typography role="alert" sx={{ fontSize: 13, color: 'error.main' }}>
              Adicione ao menos um horário.
            </Typography>
          )}
        </>
      )}
    </>
  );
}

export { PassoAgendamento };
