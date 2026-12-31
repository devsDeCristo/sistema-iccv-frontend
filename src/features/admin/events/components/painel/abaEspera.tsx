import { useState } from 'react';
import {
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  DeleteOutline,
  ExitToAppOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';
import { useNavigate } from 'react-router-dom';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { queryClient } from '../../../../../config/lib/react-query/query-client';
import { User } from '../../../../../types/user';
import {
  dataDoCalendario,
  formatCPF,
  formatDateTime,
  formatPhoneNumber,
  semAcento,
} from '../../../../../utils';
import { useRemoveUserFromWaitlist } from '../../api/deleteUserWaitList';
import { useGetUsersWaitlist } from '../../api/getUsersWaitlist';
import { GET_EVENT_USERS_WAITLIST } from '../../constants';
import { EventDetails } from '../../types';
import { idadeNoEvento } from '../../utils/filtroDeInscritos';
import { ModalSendUserEvent } from '../modalSendUserEvent';
import { Copiavel } from './copiavel';
import {
  BotaoDeOpcoes,
  DuasLinhas,
  LinhaDeAcoes,
  Pessoa,
} from './pecasDoPainel';
import { ReguaDeGrupos } from './reguaDeGrupos';
import { TabelaDoPainel } from './tabelaDoPainel';

interface AbaEsperaProps {
  evento?: EventDetails;
  busca: string;
  onBusca: (busca: string) => void;
}

type NaEspera = User & { waitlistCreatedAt?: string; posicao: number };

/** Quem ficou na fila de um grupo cheio, na ordem em que chegou */
function AbaEspera({ evento, busca, onBusca }: AbaEsperaProps) {
  const navigate = useNavigate();
  const eventId = evento?.id ?? '';
  const [grupoEscolhido, setGrupo] = useState('');
  const [menu, setMenu] = useState<{ ancora: HTMLElement; user: NaEspera }>();
  const [menuAberto, setMenuAberto] = useState(false);
  const [entrando, setEntrando] = useState<User | null>(null);
  const [saindo, setSaindo] = useState<User | null>(null);

  const { data, isLoading } = useGetUsersWaitlist(
    { eventId },
    { enabled: !!eventId }
  );
  const { mutate: tirar } = useRemoveUserFromWaitlist({
    onSuccess: () => {
      queryClient.invalidateQueries(GET_EVENT_USERS_WAITLIST);
    },
  });

  const grupos = evento?.groupRoles ?? [];
  const grupo = grupos.some(({ name }) => name === grupoEscolhido)
    ? grupoEscolhido
    : (grupos[0]?.name ?? '');
  const todos = (data as (User & { waitlistCreatedAt?: string })[]) ?? [];
  const daFila = (nome: string) =>
    todos.filter(
      ({ groupsRegistration }) =>
        !nome || groupsRegistration?.some(({ name }) => name === nome)
    );

  const termo = semAcento(busca);
  const linhas: NaEspera[] = daFila(grupo)
    .slice()
    .sort(
      (a, b) =>
        +new Date(a.waitlistCreatedAt ?? 0) -
        +new Date(b.waitlistCreatedAt ?? 0)
    )
    .map((user, i) => ({
      ...user,
      posicao: i + 1,
      // só o grupo aberto: tirar da espera e registrar usam o primeiro da lista,
      // e quem espera em dois grupos saía da fila errada
      groupsRegistration: user.groupsRegistration?.filter(
        ({ name }) => !grupo || name === grupo
      ),
    }))
    .filter(
      ({ fullName, badgeName, cpf }) =>
        semAcento(fullName).includes(termo) ||
        cpf?.includes(busca) ||
        semAcento(badgeName).includes(termo)
    );

  const colunas: GridColDef<NaEspera>[] = [
    {
      field: 'posicao',
      headerName: 'Lugar',
      width: 76,
      renderCell: ({ value }) => <b>{value}º</b>,
    },
    {
      field: 'fullName',
      headerName: 'Nome e crachá',
      flex: 1.4,
      minWidth: 180,
      renderCell: ({ row }) => (
        <Pessoa
          nome={row.fullName}
          foto={row.profilePhotoUrl}
          apoio={row.badgeName}
        />
      ),
    },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 140,
      valueGetter: ({ row }) => formatCPF(row.cpf ?? ''),
      renderCell: ({ value }) => <Copiavel>{value}</Copiavel>,
    },
    {
      field: 'birthday',
      headerName: 'Nascimento',
      width: 116,
      type: 'date',
      valueGetter: ({ row }) => dataDoCalendario(row.birthday),
      valueFormatter: ({ value }) => value?.toLocaleDateString('pt-BR') ?? '',
      renderCell: ({ row, formattedValue }) => {
        const idade = idadeNoEvento(row.birthday, evento?.startDate);
        return (
          <DuasLinhas
            forte={formattedValue}
            fraca={idade !== null && `${idade} ${idade === 1 ? 'ano' : 'anos'}`}
          />
        );
      },
    },
    {
      field: 'city',
      headerName: 'Endereço',
      width: 160,
      valueGetter: ({ row }) =>
        [row.city, row.neighborhood].filter(Boolean).join(', '),
      renderCell: ({ row }) => (
        <DuasLinhas forte={row.city} fraca={row.neighborhood} />
      ),
    },
    {
      field: 'cellphone',
      headerName: 'Telefone',
      width: 140,
      valueFormatter: ({ value }) => (value ? formatPhoneNumber(value) : ''),
    },
    {
      field: 'groupsRegistration',
      headerName: 'Regra',
      flex: 1,
      minWidth: 140,
      // o texto da célula, que é o que o filtro lê
      valueGetter: ({ row }) =>
        (row.groupsRegistration ?? [])
          .flatMap(({ name, roles }) =>
            roles.map(
              ({ description }: { description: string }) =>
                `${name}, ${description}`
            )
          )
          .join('; '),
      renderCell: ({ row }) => {
        const doGrupo = row.groupsRegistration ?? [];
        return (
          <DuasLinhas
            forte={doGrupo
              .flatMap(({ roles }) =>
                roles.map((r: { description: string }) => r.description)
              )
              .join(', ')}
            fraca={doGrupo.map(({ name }) => name).join(', ')}
          />
        );
      },
    },
    {
      field: 'waitlistCreatedAt',
      headerName: 'Entrou na lista',
      type: 'dateTime',
      width: 130,
      valueGetter: ({ row }) =>
        row.waitlistCreatedAt ? new Date(row.waitlistCreatedAt) : null,
      valueFormatter: ({ value }) => formatDateTime(value),
      renderCell: ({ value }) =>
        value && (
          <DuasLinhas
            forte={value.toLocaleDateString('pt-BR')}
            fraca={value.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          />
        ),
    },
    {
      field: 'actions',
      headerName: '',
      width: 60,
      align: 'center',
      sortable: false,
      filterable: false,
      hideable: false,
      disableColumnMenu: true,
      disableExport: true,
      renderCell: ({ row }) => (
        <BotaoDeOpcoes
          de={row.fullName}
          onAbrir={(ancora) => {
            setMenu({ ancora, user: row });
            setMenuAberto(true);
          }}
        />
      ),
    },
  ];

  const escolher = (faz: (user: NaEspera) => void) => () => {
    setMenuAberto(false);
    if (menu) faz(menu.user);
  };

  return (
    <>
      {grupos.length > 0 && (
        <ReguaDeGrupos
          itens={grupos.map(({ name }) => {
            const quantos = daFila(name).length;
            return {
              valor: name,
              nome: name,
              conta: quantos ? `${quantos} na espera` : 'Ninguém',
            };
          })}
          valor={grupo}
          onChange={setGrupo}
        />
      )}
      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={onBusca}
          exemplo="Nome, CPF ou crachá"
          rotulo="Buscar na lista de espera"
        />
      </LinhaDeAcoes>

      <TabelaDoPainel
        rows={linhas}
        columns={colunas}
        loading={isLoading}
        checkboxSelection
        titulo={
          isLoading
            ? 'Buscando a lista de espera…'
            : `${linhas.length} na espera`
        }
        apoio={linhas.length > 0 && 'Na ordem em que chegaram'}
        esqueleto={[
          { largura: 76, texto: 1 },
          { figura: [32, 32], texto: 2 },
          { largura: 116, texto: 2 },
          { largura: 140, texto: 1 },
          { texto: 2 },
          { largura: 130, texto: 2 },
        ]}
        vazio={
          busca ? (
            <EstadoVazio solto titulo="Ninguém encontrado">
              Confira o nome, o CPF ou o crachá.
            </EstadoVazio>
          ) : (
            <EstadoVazio solto titulo="Ninguém na espera deste grupo">
              Quando o grupo lota, quem chega depois aparece aqui.
            </EstadoVazio>
          )
        }
        ocultas={['cpf', 'city']}
        ocultasNaMedia={['birthday']}
        ocultasNoCelular={[
          'cellphone',
          'groupsRegistration',
          'waitlistCreatedAt',
        ]}
      />

      <Menu
        anchorEl={menu?.ancora}
        open={menuAberto}
        onClose={() => setMenuAberto(false)}
      >
        <MenuItem
          onClick={escolher(({ id }) =>
            navigate(`/admin/usuario/${id}/editar`)
          )}
        >
          <ListItemIcon>
            <VisibilityOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Ver cadastro</ListItemText>
        </MenuItem>
        <MenuItem onClick={escolher(setEntrando)}>
          <ListItemIcon>
            <ExitToAppOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Registrar no evento</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={escolher(setSaindo)} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutline fontSize="small" />
          </ListItemIcon>
          <ListItemText>Tirar da espera</ListItemText>
        </MenuItem>
      </Menu>

      <ModalSendUserEvent
        user={entrando}
        eventId={eventId}
        onClose={() => setEntrando(null)}
      />
      <ConfirmModal
        open={!!saindo}
        onClose={() => setSaindo(null)}
        title="Tirar da lista de espera?"
        message={
          <>
            <strong>{saindo?.fullName}</strong> perde o lugar na fila e sai de
            vez da lista de espera.
          </>
        }
        confirmLabel="Tirar da espera"
        perigo
        onConfirm={() => {
          if (saindo)
            tirar({
              idEvent: eventId,
              idUser: saindo.id,
              roleRegistrationId: saindo.groupsRegistration?.[0].roles[0]?.id,
            });
          setSaindo(null);
        }}
      />
    </>
  );
}

export { AbaEspera };
