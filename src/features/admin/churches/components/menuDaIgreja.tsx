import { useNavigate } from 'react-router-dom';
import {
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import {
  DeleteOutline,
  EditOutlined,
  SpaceDashboardOutlined,
} from '@mui/icons-material';
import { Church } from '../api/getChurches';
import { porQueNaoRemover } from '../fachada';

interface MenuDaIgrejaProps {
  /** De qual igreja é o menu e o botão que o abriu; nulo é fechado */
  aberto: { igreja: Church; ancora: HTMLElement } | null;
  onFechar: () => void;
  onEditar: (igreja: Church) => void;
  onRemover: (igreja: Church) => void;
}

function MenuDaIgreja({
  aberto,
  onFechar,
  onEditar,
  onRemover,
}: MenuDaIgrejaProps) {
  const navigate = useNavigate();
  const impedimento = aberto ? porQueNaoRemover(aberto.igreja) : '';

  /** Fecha o menu e faz */
  const ao = (faz: (igreja: Church) => void) => () => {
    onFechar();
    if (aberto) faz(aberto.igreja);
  };

  return (
    <Menu
      anchorEl={aberto?.ancora}
      open={!!aberto}
      onClose={onFechar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      MenuListProps={{ 'aria-label': `Opções de ${aberto?.igreja.name ?? ''}` }}
      sx={{ '& .MuiListItemIcon-root svg': { fontSize: 20 } }}
    >
      <MenuItem onClick={ao(({ id }) => navigate(`/admin/igrejas/${id}`))}>
        <ListItemIcon>
          <SpaceDashboardOutlined color="info" />
        </ListItemIcon>
        <ListItemText>Abrir painel</ListItemText>
      </MenuItem>
      <MenuItem onClick={ao(onEditar)}>
        <ListItemIcon>
          <EditOutlined color="primary" />
        </ListItemIcon>
        <ListItemText>Editar igreja</ListItemText>
      </MenuItem>
      <MenuItem disabled={!!impedimento} onClick={ao(onRemover)}>
        <ListItemIcon>
          <DeleteOutline color="error" />
        </ListItemIcon>
        <ListItemText>Remover igreja</ListItemText>
      </MenuItem>
      {impedimento && (
        <Typography
          sx={{
            px: 2,
            pt: 1,
            maxWidth: 240,
            fontSize: 12,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
          color="text.secondary"
        >
          {impedimento}
        </Typography>
      )}
    </Menu>
  );
}

export { MenuDaIgreja };
