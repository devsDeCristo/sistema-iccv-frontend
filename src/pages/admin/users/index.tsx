import { useNavigate } from 'react-router-dom';
import { Button } from '@mui/material';
import { IconeNovo } from '../../../components/iconeNovo';
import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading';
import { PageStyle } from '../../../components/pageStyle';
import { useGetUsers } from '../../../features/admin/users/api/getUsers';
import { CardsStatus } from '../../../features/admin/users/components/cardsStatus';
import { List } from '../../../features/admin/users/components/list';
import { useRole } from '../../../hooks/useRole';

function Users() {
  const navigate = useNavigate();
  const { isAdmin } = useRole();
  const { data, isLoading, isError } = useGetUsers({});

  return (
    <PageStyle>
      <Header
        title="Usuários"
        modulo="usuarios"
        description={
          isLoading ? (
            <Buscando>Buscando os usuários</Buscando>
          ) : (
            'Quem tem cadastro no sistema'
          )
        }
        resumo={(data || !isError) && <CardsStatus />}
        resumoEmbaixo
      >
        <Button
          variant="contained"
          size="large"
          startIcon={<IconeNovo />}
          onClick={() =>
            navigate(
              isAdmin ? '/admin/usuario/cadastrar' : '/cadastro-cursilho-work'
            )
          }
          sx={{ flexShrink: 0 }}
        >
          Novo usuário
        </Button>
      </Header>
      <List />
    </PageStyle>
  );
}

export { Users };
