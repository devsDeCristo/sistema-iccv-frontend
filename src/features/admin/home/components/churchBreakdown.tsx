import { Box, Button, Paper, Typography } from '@mui/material';
import { ChurchOutlined } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { formatDate } from '../../../../utils';
import { DashboardChurchRow } from '../types';
import { ROTULO_DA_FASE } from '../utils';
import { DiaDoEvento } from './diaDoEvento';
import { LeituraDasVagas } from './leitura';
import { SecaoDaHome } from './secao';

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

/** O nome e a linha de apoio, iguais para a igreja e para o evento dela */
function Nome({ titulo, detalhe }: { titulo: string; detalhe: string }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>
        {titulo}
      </Typography>
      <Typography
        sx={{ fontSize: 14, lineHeight: 1.35, color: 'text.secondary' }}
      >
        {detalhe}
      </Typography>
    </Box>
  );
}

/**
 * As igrejas do sistema, cada uma com o evento em foco dela (o ativo ou o que
 * vem), e não o histórico: é o que diz se a igreja está parada ou com um evento
 * lotando na semana que vem.
 */
export function ChurchBreakdown({
  churches,
}: {
  churches: DashboardChurchRow[];
}) {
  return (
    <SecaoDaHome
      titulo="Igrejas"
      Icone={ChurchOutlined}
      acao={
        <Button component={Link} to="/admin/igrejas">
          Gerenciar
        </Button>
      }
    >
      <Paper sx={{ borderRadius: 3 }}>
        {churches.length === 0 && (
          <Typography
            sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}
          >
            Nenhuma igreja cadastrada.
          </Typography>
        )}

        {churches.map(({ spotlight: evento, ...igreja }) => (
          <Box
            key={igreja.id}
            sx={{
              display: 'grid',
              alignItems: 'center',
              gap: { xs: 1.5, md: 2.5 },
              gridTemplateColumns: { md: 'repeat(2, minmax(0, 1fr))' },
              px: 2,
              py: 1.5,
              '& + &': { borderTop: 1, borderColor: 'divider' },
            }}
          >
            <Nome
              titulo={igreja.name}
              detalhe={[
                igreja.openEvents
                  ? `${igreja.openEvents} de ${plural(igreja.totalEvents, 'evento', 'eventos')} em aberto`
                  : `Nenhum evento em aberto, de ${igreja.totalEvents}`,
                plural(igreja.registrations, 'inscrição', 'inscrições'),
                `${igreja.admins} no painel`,
              ].join(' · ')}
            />
            {/* a igreja parada não ganha barra em zero, que se leria como
                "evento vazio" em vez de "não há evento" */}
            {evento ? (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  alignItems: 'center',
                  gap: { xs: 1.25, sm: 2 },
                }}
              >
                <DiaDoEvento data={evento.startDate} />
                <Nome
                  titulo={evento.name}
                  detalhe={`${ROTULO_DA_FASE[evento.phase]} · ${formatDate(new Date(evento.startDate))}`}
                />
                <Box sx={{ width: { xs: '100%', sm: 124 } }}>
                  <LeituraDasVagas seats={evento.seats} />
                </Box>
              </Box>
            ) : (
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                Sem evento em andamento ou a caminho
              </Typography>
            )}
          </Box>
        ))}
      </Paper>
    </SecaoDaHome>
  );
}
