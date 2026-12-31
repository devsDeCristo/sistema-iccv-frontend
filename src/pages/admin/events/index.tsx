import { Alert, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { IconeNovo } from '../../../components/iconeNovo';
import { Header } from '../../../components/header';
import { PageStyle } from '../../../components/pageStyle';
import { List } from '../../../features/admin/events/components/list';
import { ChurchScopeBar } from '../../../features/settings/shared/churchScopeBar';
import { useIgrejaSelecionada } from '../../../features/settings/shared/useIgrejaSelecionada';
import { useRole } from '../../../hooks/useRole';

function Events() {
  const { isAdmin } = useRole();
  // Sempre uma igreja, a do seletor: a tela é a do admin dela. A lista é também
  // da tesouraria e de quem é tesoureiro(a) ou admin de um evento, então entram
  // as igrejas deles
  const escopo = useIgrejaSelecionada(true, true);
  const { churchId } = escopo;

  return (
    <PageStyle>
      <Header
        title="Eventos"
        description="Inscrições, equipes, quartos, check-in e pagamentos"
        modulo="eventos"
      >
        <ChurchScopeBar escopo={escopo} oQueMuda="os eventos" />
        {churchId && isAdmin && (
          <Button
            component={Link}
            to="/admin/eventos/cadastro"
            variant="contained"
            size="large"
            startIcon={<IconeNovo />}
            sx={{ flexShrink: 0 }}
          >
            Novo evento
          </Button>
        )}
      </Header>
      {churchId ? (
        // os marcados são de uma igreja só
        <List key={churchId} churchId={churchId} />
      ) : (
        <Alert severity="info">
          {escopo.semIgreja
            ? 'Você não trabalha em nenhuma igreja. Os eventos são por igreja.'
            : 'Escolha no topo da página de qual igreja são os eventos.'}
        </Alert>
      )}
    </PageStyle>
  );
}

export { Events };
