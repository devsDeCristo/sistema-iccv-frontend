import { useNavigate } from 'react-router-dom';
import {
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  useTheme,
} from '@mui/material';
import {
  ContentCopyOutlined,
  DeleteOutline,
  EditOutlined,
  InsertChartOutlined,
  LoginOutlined,
  WebOutlined,
} from '@mui/icons-material';
import { Role } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { CORES_DO_MODULO } from '../../../../constants/identidadeDosModulos';
import { Event } from '../types';

export type JanelaDoEvento = 'clonar' | 'relatorio' | 'excluir';

interface MenuDoEventoProps {
  /** De que evento é o menu e o botão que o abriu; nulo é fechado */
  aberto: { event: Event; ancora: HTMLElement } | null;
  onFechar: () => void;
  onJanela: (qual: JanelaDoEvento, event: Event) => void;
}

/** O que dá para fazer com um evento, com as mesmas travas do servidor */
export function MenuDoEvento({
  aberto,
  onFechar,
  onJanela,
}: MenuDoEventoProps) {
  const { palette } = useTheme();
  const navigate = useNavigate();
  const { isDev, isSuperAdmin, perfilNaIgreja, adminDoEvento } = useRole();

  const event = aberto?.event;
  // evento a evento: a mesma pessoa pode administrar a igreja de um e ser só
  // tesouraria na do outro. Clonar cria evento, e o admin só deste não cria
  const daIgreja =
    isSuperAdmin || perfilNaIgreja(event?.church?.id ?? '') === Role.ADMIN;
  const edita = daIgreja || (!!event && adminDoEvento(event.id));

  const opcoes = [
    {
      rotulo: 'Acessar',
      Icone: LoginOutlined,
      cor: palette.chips.success,
      faz: ({ id }: Event) =>
        navigate(`/admin/eventos/${id}/detalhes/usuarios`),
    },
    edita && {
      rotulo: 'Editar',
      Icone: EditOutlined,
      cor: palette.chips.alert,
      faz: ({ id }: Event) => navigate(`/admin/eventos/${id}/editar`),
    },
    daIgreja && {
      rotulo: 'Clonar',
      Icone: ContentCopyOutlined,
      cor: palette.chips.pending,
      faz: (e: Event) => onJanela('clonar', e),
    },
    edita && {
      rotulo: 'Relatório',
      Icone: InsertChartOutlined,
      cor: palette.chips.info,
      faz: (e: Event) => onJanela('relatorio', e),
    },
    {
      rotulo: 'Página oficial',
      Icone: WebOutlined,
      // o ciano é o do módulo Notícias
      cor: CORES_DO_MODULO.noticias[
        palette.mode === 'dark' ? 'escuro' : 'claro'
      ].secundaria,
      // em outra aba: o admin volta para a lista onde parou
      faz: ({ id }: Event) =>
        window.open(`/eventos/${id}`, '_blank', 'noopener'),
    },
    // apagar evento, por ora, só o perfil de desenvolvimento
    isDev && {
      rotulo: 'Excluir',
      Icone: DeleteOutline,
      cor: palette.error.main,
      faz: (e: Event) => onJanela('excluir', e),
    },
  ];

  return (
    <Menu
      anchorEl={aberto?.ancora}
      open={!!aberto}
      onClose={onFechar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      MenuListProps={{ 'aria-label': `Ações de ${event?.name ?? ''}` }}
    >
      {opcoes.map(
        (opcao) =>
          opcao && (
            <MenuItem
              key={opcao.rotulo}
              onClick={() => {
                onFechar();
                if (event) opcao.faz(event);
              }}
            >
              <ListItemIcon
                sx={{ '& svg': { fontSize: 20, color: opcao.cor } }}
              >
                <opcao.Icone />
              </ListItemIcon>
              <ListItemText>{opcao.rotulo}</ListItemText>
            </MenuItem>
          )
      )}
    </Menu>
  );
}
