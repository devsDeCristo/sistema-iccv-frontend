import { Box, Button, Stack, Typography } from '@mui/material';
import { Add } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Header } from '../../../../../components/header';
import { PageStyle } from '../../../../../components/pageStyle';
import { EventoNoIngresso, PreviaDoIngresso } from './previaDoIngresso';

const COMO_FICOU = {
  ACTIVE: 'já aparece para quem quiser se inscrever.',
  TEST: 'está em teste: só a administração vê.',
  INACTIVE: 'está inativo. Ative quando estiver pronto.',
};

interface EventoCriadoProps {
  id: string;
  ingresso: EventoNoIngresso;
  onOutro: () => void;
}

/** O fim do cadastro: o ingresso pronto e para onde ir agora */
function EventoCriado({ id, ingresso, onOutro }: EventoCriadoProps) {
  const navigate = useNavigate();
  const { name, status } = ingresso.geral;

  return (
    <PageStyle>
      <Header
        title="Novo evento"
        description="Já está na lista de eventos"
        modulo="eventos"
      />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 320px)',
            md: '340px minmax(0, 420px)',
          },
          justifyContent: 'center',
          alignItems: 'center',
          gap: { xs: 3, md: 7 },
          px: 2,
          py: { xs: 2, md: 5 },
        }}
      >
        <PreviaDoIngresso {...ingresso} />
        <Stack gap={1.5} role="status">
          <Typography component="h2" sx={{ fontSize: 30, fontWeight: 700 }}>
            Evento criado
          </Typography>
          <Typography sx={{ fontSize: 16, overflowWrap: 'anywhere' }}>
            <strong>{name.trim()}</strong> {COMO_FICOU[status]}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1.5} mt={1}>
            <Button
              size="large"
              variant="contained"
              onClick={() => navigate(`/admin/eventos/${id}/detalhes/usuarios`)}
            >
              Abrir o evento
            </Button>
            <Button
              size="large"
              variant="outlined"
              onClick={() => navigate('/admin/eventos')}
            >
              Ver todos os eventos
            </Button>
          </Stack>
          <Button
            size="large"
            sx={{ alignSelf: { sm: 'flex-start' } }}
            startIcon={<Add />}
            onClick={onOutro}
          >
            Criar outro
          </Button>
        </Stack>
      </Box>
    </PageStyle>
  );
}

export { EventoCriado };
