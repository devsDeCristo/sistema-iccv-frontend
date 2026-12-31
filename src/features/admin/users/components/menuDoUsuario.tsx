import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import {
  BlockOutlined,
  Key,
  LockOpenOutlined,
  PersonRemoveOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { getStoredUser } from '../../../../auth/session';
import { Role } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { User } from '../../../../types/user';
import { useLiberarLogin } from '../api/acoesDaConta';
import { travadoAte } from '../utils';

interface MenuDoUsuarioProps {
  /** De quem é o menu e o botão que o abriu; nulo é fechado */
  aberto: { user: User; ancora: HTMLElement } | null;
  onFechar: () => void;
  onPermissoes: (user: User) => void;
  onBloqueio: (user: User) => void;
  onExcluir: (user: User) => void;
}

/**
 * O que dá para fazer com uma pessoa. As mesmas travas do servidor, para a ação
 * que ele recusaria nem ser oferecida: conta dev só outro dev altera; excluir é
 * só do dev; bloquear é do super admin e do dev, e conta de super admin só um
 * dev bloqueia; nunca a própria conta.
 */
function MenuDoUsuario({
  aberto,
  onFechar,
  onPermissoes,
  onBloqueio,
  onExcluir,
}: MenuDoUsuarioProps) {
  const navigate = useNavigate();
  const { isDev, isSuperAdmin } = useRole();
  const liberarLogin = useLiberarLogin();

  const user = aberto?.user;
  const eu = user?.id === getStoredUser()?.id;
  const devTravado = user?.role === Role.DEV && !isDev;
  const podeBloquear =
    isSuperAdmin &&
    !eu &&
    (isDev || (user?.role !== Role.SUPER_ADMIN && user?.role !== Role.DEV));
  const loginTravado =
    isSuperAdmin && (!!travadoAte(user) || !!user?.loginExigeRedefinicao);

  /** Fecha o menu e faz */
  const ao = (faz: (user: User) => void) => () => {
    onFechar();
    if (user) faz(user);
  };

  return (
    <Menu
      anchorEl={aberto?.ancora}
      open={!!aberto}
      onClose={onFechar}
      MenuListProps={{ 'aria-label': `Opções de ${user?.fullName ?? ''}` }}
      sx={{ '& .MuiListItemIcon-root svg': { fontSize: 20 } }}
    >
      <MenuItem
        disabled={devTravado}
        onClick={ao(({ id }) =>
          navigate(`/admin/usuario/${id}/editar`, { state: { daLista: true } })
        )}
      >
        <ListItemIcon>
          <VisibilityOutlined color="info" />
        </ListItemIcon>
        <ListItemText>Ver detalhes do usuário</ListItemText>
      </MenuItem>
      <MenuItem disabled={devTravado} onClick={ao(onPermissoes)}>
        <ListItemIcon>
          <Key color="primary" />
        </ListItemIcon>
        <ListItemText>Editar Permissões</ListItemText>
      </MenuItem>
      {loginTravado && (
        <MenuItem
          disabled={liberarLogin.isLoading}
          onClick={ao(({ id }) =>
            liberarLogin.mutate(id, {
              onSuccess: () => {
                toast.success('Login liberado');
              },
              onError: () => {
                toast.error('Não foi possível liberar o login');
              },
            })
          )}
        >
          <ListItemIcon>
            <LockOpenOutlined color="success" />
          </ListItemIcon>
          <ListItemText>Liberar login</ListItemText>
        </MenuItem>
      )}
      {podeBloquear && (
        <MenuItem onClick={ao(onBloqueio)}>
          <ListItemIcon>
            {user?.block ? (
              <LockOpenOutlined color="success" />
            ) : (
              <BlockOutlined color="error" />
            )}
          </ListItemIcon>
          <ListItemText>
            {user?.block ? 'Desbloquear conta' : 'Bloquear conta'}
          </ListItemText>
        </MenuItem>
      )}
      {isDev && !eu && (
        <MenuItem onClick={ao(onExcluir)}>
          <ListItemIcon>
            <PersonRemoveOutlined color="error" />
          </ListItemIcon>
          <ListItemText>Excluir conta</ListItemText>
        </MenuItem>
      )}
      {devTravado && (
        <Typography
          sx={{ px: 2, py: 1, maxWidth: 240, fontSize: 12 }}
          color="text.secondary"
        >
          Conta Dev: somente outro Dev pode alterar.
        </Typography>
      )}
    </Menu>
  );
}

export { MenuDoUsuario };
