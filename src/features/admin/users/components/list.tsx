import {
  alpha,
  Box,
  Card,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  Stack,
  Tooltip,
  MenuItem,
  useTheme,
  Button,
  Typography,
} from '@mui/material';
import {
  DataGrid,
  GridColDef,
  GridRowId,
  gridFilteredSortedRowIdsSelector,
  GridGetRowsToExportParams,
  GridToolbar,
  selectedGridRowsSelector,
  GridCellParams,
  GridRowSelectionModel,
  ptBR,
} from '@mui/x-data-grid';
import { useGetUsers } from '../api/getUsers';
import { Role, ROLE_LABELS } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import {
  formatCPF,
  dataDoCalendario,
  formatDateTime,
  formatPhoneNumber,
  semAcento,
} from '../../../../utils';
// import { useNavigate } from 'react-router-dom';
import {
  AdminPanelSettingsOutlined,
  BlockOutlined,
  Key,
  LockOpenOutlined,
  PersonRemoveOutlined,
  MailOutline,
  MoreVert,
  SmartphoneOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { useState } from 'react';
import { User } from '../../../../types/user';
import { ModalEditRole } from './modalEditRole';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { ModalPermissaoEmMassa } from './modalPermissaoEmMassa';
import CustomChip from '../../../../components/customChip';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { UserAvatar } from '../../../../components/userAvatar';
import { cardTabelaSx, dataGridSx } from '../../../../components/listPageStyles';
import { ModalBloqueio } from './modalBloqueio';
import { ModalExcluirConta } from './modalExcluirConta';
import { getStoredUser } from '../../../../auth/session';
import { useLiberarLogin } from '../api/acoesDaConta';

/** Login travado por senha errada: o fim do bloqueio, se ainda não passou */
const travadoAte = (user?: User | null) => {
  const ate = user?.loginBloqueadoAte ? new Date(user.loginBloqueadoAte) : null;
  return ate && ate > new Date() ? ate : null;
};
/**
 * Exporta a seleção quando existe e, sem seleção, tudo o que o filtro deixou na
 * tela — mesma regra das listas de evento.
 */
const getSelectedRowsToExport = ({
  apiRef,
}: GridGetRowsToExportParams): GridRowId[] => {
  const selectedRowIds = selectedGridRowsSelector(apiRef);
  if (selectedRowIds.size > 0) {
    return Array.from(selectedRowIds.keys());
  }

  return gridFilteredSortedRowIdsSelector(apiRef);
};
/**
 * O evento ainda vai acontecer ou está acontecendo: termina hoje ou depois.
 * Conta o dia, e não a hora — o que termina hoje à tarde ainda aparece de
 * manhã. Compara só a data ("2026-10-12"): o fim vem como meia-noite UTC, e
 * lido no horário de Brasília cairia no dia anterior, sumindo no último dia.
 */
const naoTerminou = (endDate?: string) => {
  if (!endDate) return true;
  const agora = new Date();
  const hoje = [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0'),
  ].join('-');
  return endDate.slice(0, 10) >= hoje;
};

/** Um evento da pessoa, como vem na lista de usuários */
type EventoDaPessoa = {
  event: { status: string; endDate: string; name: string };
};

const renderCellWithCopy = (value: string | number) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(String(value));
    //alert('Conteúdo copiado para a área de transferência!');
    toast.success('Conteúdo copiado para a área de transferência!');
  };

  return (
    <Tooltip title="Clique para copiar">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          cursor: 'copy',
          wordBreak: 'break-word',
          whiteSpace: 'normal',
        }}
        onClick={handleCopy}
      >
        {value}
      </Box>
    </Tooltip>
  );
};

function List({ search }: { search: string }) {
  const { data = [], isLoading } = useGetUsers({});
  // const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const [openModalEditRole, setOpenModalEditRole] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [rowSelected, setRowSelected] = useState<User | null>(null);
  const { isDev } = useRole();
  // O backend recusa com 403 qualquer alteração numa conta dev feita por outro
  // perfil; aqui a ação nem é oferecida, para o admin não esbarrar no erro.
  const devRowBlocked = rowSelected?.role === Role.DEV && !isDev;
  const theme = useTheme();
  const navigate = useNavigate();
  const liberarLogin = useLiberarLogin();
  const { isSuperAdmin, isAdmin } = useRole();
  /** marcados na tabela: alimentam a barra flutuante e a exportação */
  const [selecionados, setSelecionados] = useState<GridRowSelectionModel>([]);
  const [emMassaAberto, setEmMassaAberto] = useState(false);
  /** a pessoa do diálogo de bloquear/desbloquear */
  const [paraBloqueio, setParaBloqueio] = useState<User | null>(null);
  /** a conta do diálogo de exclusão */
  const [paraExcluir, setParaExcluir] = useState<User | null>(null);
  /** excluir conta é só do dev, e nunca a própria — a mesma regra do servidor */
  const podeExcluir =
    isDev && !!rowSelected && rowSelected.id !== getStoredUser()?.id;
  /**
   * Bloquear é do super admin e do dev, e as mesmas travas do servidor: nunca
   * a própria conta, e conta de super admin ou dev só um dev bloqueia.
   */
  const podeBloquear =
    isSuperAdmin &&
    !!rowSelected &&
    rowSelected.id !== getStoredUser()?.id &&
    (isDev ||
      (rowSelected.role !== Role.SUPER_ADMIN && rowSelected.role !== Role.DEV));

  /** Cor de cada perfil de acesso, na paleta de chips do tema */
  const ROLE_CHIP_COLOR: Record<number, string> = {
    [Role.DEV]: theme.palette.chips.default,
    [Role.SUPER_ADMIN]: theme.palette.chips.info,
    [Role.ADMIN]: theme.palette.chips.alert,
    [Role.TESOURARIA]: theme.palette.chips.pending,
    [Role.USER]: theme.palette.chips.success,
  };

  if (!Array.isArray(data)) {
    return null;
  }
  const handleClose = () => {
    setAnchorEl(null);
  };
  const handleClickOptions = (
    event: React.MouseEvent<HTMLElement>,
    params: GridCellParams
  ) => {
    setRowSelected(params.row);
    setSelectedUser(params.row as User);
    setAnchorEl(event.currentTarget);
  };
  const onClickEvent = (id: string) => {
    navigate(`/admin/eventos/${id}/detalhes/usuarios`);
  };

  const columns: GridColDef[] = [
    {
      sortable: false,
      field: 'foto',
      headerName: '',
      width: 60,
      renderCell: (params) => {
        return (
          <UserAvatar
            name={params?.row?.fullName}
            photoUrl={params?.row?.profilePhotoUrl}
            sx={{
              width: '30px',
              height: '30px',
              // anel discreto, do mesmo jeito que o ponto de status dos cards
              boxShadow: `0 0 0 2px ${alpha(theme.palette.primary.main, 0.22)}`,
            }}
          />
        );
      },
    },
    {
      field: 'fullName',
      cellClassName: 'celula-destaque',
      headerName: 'Nome/Crachá',
      flex: 2,
      minWidth: 200,
      // maxWidth: 300,
      // o nome do crachá embaixo, como na lista de inscritos do evento
      renderCell: (params) => (
        <Box>
          {/* só o super admin recebe o bloqueio; o motivo fica no tooltip */}
          {params.row.block && (
            <Tooltip title={`Motivo: ${params.row.block.reason}`}>
              <Box component="span" sx={{ display: 'inline-flex', mb: 0.5 }}>
                <CustomChip
                  label="Bloqueada"
                  size="small"
                  customColor={theme.palette.error.main}
                />
              </Box>
            </Tooltip>
          )}
          {params.row.loginExigeRedefinicao && (
            <Tooltip title="Errou a senha 9 vezes: só entra redefinindo a senha">
              <Box component="span" sx={{ display: 'inline-flex', mb: 0.5 }}>
                <CustomChip
                  label="Login travado · redefinir senha"
                  size="small"
                  customColor={theme.palette.error.main}
                />
              </Box>
            </Tooltip>
          )}
          {travadoAte(params.row) && (
            <Tooltip
              title={`Senha errada demais. Libera às ${travadoAte(
                params.row
              )!.toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}`}
            >
              <Box component="span" sx={{ display: 'inline-flex', mb: 0.5 }}>
                <CustomChip
                  label={`Login travado · ${Math.ceil(
                    (travadoAte(params.row)!.getTime() - Date.now()) / 60000
                  )} min`}
                  size="small"
                  customColor={theme.palette.chips.alert}
                />
              </Box>
            </Tooltip>
          )}
          {renderCellWithCopy(params.row.fullName)}
          {params.row.badgeName && (
            <Typography
              sx={{ fontWeight: 300, fontSize: '0.85rem', lineHeight: 1.3 }}
            >
              {params.row.badgeName}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'cpf',
      cellClassName: 'celula-numerica',
      headerName: 'CPF',
      flex: 1,
      minWidth: 140,
      renderCell: (params) => renderCellWithCopy(formatCPF(params.row.cpf)),
    },
    {
      field: 'birthday',
      cellClassName: 'celula-numerica',
      headerName: 'Data de nascimento',
      flex: 1,
      minWidth: 120,
      type: 'date',
      valueGetter: (params) => dataDoCalendario(params.row.birthday),
      valueFormatter: (params) =>
        params.value ? (params.value as Date).toLocaleDateString('pt-BR') : '',
    },
    {
      field: 'contato',
      headerName: 'Contato',
      flex: 1,
      minWidth: 250,
      // a linha não tem `contato`: sem isto o filtro e a ordenação da coluna
      // não tinham o que comparar
      valueGetter: (params) =>
        [formatPhoneNumber(params.row.cellphone), params.row.email]
          .filter(Boolean)
          .join(' · '),
      renderCell: (params) => {
        return (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}
          >
            {params.row.cellphone && (
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                }}
              >
                <SmartphoneOutlined color="action" fontSize="small" />
                <Box>
                  {renderCellWithCopy(formatPhoneNumber(params.row.cellphone))}
                </Box>
              </Box>
            )}
            {params.row.email && (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <MailOutline color="action" fontSize="small" />
                <Box>{renderCellWithCopy(params.row.email)}</Box>
              </Box>
            )}
          </Box>
        );
      },

      // valueGetter: (params) => formatPhoneNumber(params.row.cellphone),
    },
    // {
    //   field: 'cellphone',
    //   headerName: 'Telefone',
    //   flex: 1,
    // minWidth: 128,
    //   valueGetter: (params) => formatPhoneNumber(params.row.cellphone),
    // },
    { field: 'religion', headerName: 'Religião', minWidth: 180 },
    {
      field: 'events',
      headerName: 'Eventos',
      minWidth: 240,
      flex: 3,
      // os nomes dos eventos que aparecem nos chips (a lista vem com objetos)
      valueGetter: (params) =>
        ((params.row.events || []) as EventoDaPessoa[])
          .filter(
            (event) =>
              event?.event?.status === 'ACTIVE' &&
              naoTerminou(event.event.endDate)
          )
          .map((event) => event.event.name)
          .join(', '),
      renderCell: (params) => {
        return (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {(params.row.events || [])
              .filter(
                (event: any) =>
                  event?.event?.status === 'ACTIVE' &&
                  naoTerminou(event.event.endDate)
              )
              .map((event: any) => (
                <Button
                  key={event.event.id}
                  onClick={() => onClickEvent(event.event.id)}
                  sx={{ borderRadius: 5, p: 0, minWidth: 'auto' }}
                >
                  <CustomChip
                    customColor={theme.palette.chips.default}
                    label={event.event.name}
                    size="small"
                  />
                </Button>
              ))}
          </Box>
        );
      },
    },
    { field: 'notes', headerName: 'Observações', flex: 1, minWidth: 80 },
    {
      field: 'role',
      headerName: 'Permissão',
      flex: 1,
      // cabe "Admin · " mais um nome curto de igreja; o que passar disso corta
      // com reticências e aparece inteiro na dica
      minWidth: 200,
      // o texto dos chips: com o número do perfil no valor, filtrar "Admin"
      // não achava ninguém, e ordenar seguia o número
      valueGetter: (params) => {
        const label =
          ROLE_LABELS[Number(params.row.role)] ?? ROLE_LABELS[Role.USER];
        const vinculos = isSuperAdmin
          ? (params.row as User).churchRoles ?? []
          : [];
        return vinculos.length
          ? vinculos
              .map(
                (vinculo) =>
                  `${ROLE_LABELS[vinculo.role] ?? label} · ${vinculo.church.name}`
              )
              .join(', ')
          : label;
      },
      renderCell: (params: GridCellParams) => {
        // perfil desconhecido cai em Usuário, como antes
        const role = Number(params.row.role);
        // `??` e não `||`: perfil futuro em 0 é valor válido e cairia no
        // padrão silenciosamente
        const cor = ROLE_CHIP_COLOR[role] ?? theme.palette.chips.success;
        const label = ROLE_LABELS[role] ?? ROLE_LABELS[Role.USER];
        /**
         * A permissão só diz metade: é a igreja que decide qual painel a
         * pessoa enxerga, e a mesma pessoa pode ser admin de uma e tesouraria
         * de outra. Sai um chip por vínculo — o super admin vê os de todas as
         * igrejas, e sem o nome junto não dá para saber de quem é qual.
         *
         * Inscrito não tem vínculo nenhum: fica só o perfil.
         */
        const vinculos = isSuperAdmin
          ? (params.row as User).churchRoles ?? []
          : [];

        const chips = vinculos.length
          ? vinculos.map((vinculo) => {
              const nome = ROLE_LABELS[vinculo.role] ?? label;

              return {
                key: vinculo.church.id,
                cor: ROLE_CHIP_COLOR[vinculo.role] ?? cor,
                label: `${nome} · ${vinculo.church.name}`,
                dica: `${nome} da ${vinculo.church.name} — enxerga no painel só os eventos e os inscritos dessa igreja`,
              };
            })
          : [
              {
                key: 'perfil',
                cor,
                label,
                dica: `Perfil de acesso: ${label}`,
              },
            ];

        return (
          <Stack
            direction="row"
            gap={0.5}
            flexWrap="wrap"
            alignItems="center"
            sx={{ width: '100%', minWidth: 0, overflow: 'hidden' }}
          >
            {chips.map((chip) => (
              <Tooltip key={chip.key} title={chip.dica}>
                {/* o `span` do Tooltip cresce com o conteúdo: sem prendê-lo à
                    largura da célula, o `maxWidth` do chip não tem a que se
                    referir e o nome comprido vaza por cima da coluna vizinha */}
                <Box
                  component="span"
                  sx={{ display: 'inline-flex', minWidth: 0, maxWidth: '100%' }}
                >
                  <CustomChip
                    label={chip.label}
                    customColor={chip.cor}
                    size="small"
                    sx={{ maxWidth: '100%' }}
                  />
                </Box>
              </Tooltip>
            ))}
          </Stack>
        );
      },
    },
    {
      field: 'createdAt',
      cellClassName: 'celula-numerica',
      headerName: 'Cadastrado em',
      type: 'dateTime',
      flex: 1,
      minWidth: 160,
      valueGetter: (params) =>
        params.row.createdAt ? new Date(params.row.createdAt) : null,
      renderCell: (params) => formatDateTime(params.row.createdAt),
    },
    {
      field: 'actions',
      headerName: '',
      sortable: false,
      width: 60,
      //flex: 1,
      renderCell: (params: GridCellParams) => {
        // const user = JSON.parse(localStorage.getItem('user') || '{}') as User;
        // const disabledButton = user ? params.row.id === user.id : false;

        return (
          <Box key={params.id}>
            <Tooltip
              title={'Opções'}
              id="basic-button"
              onClick={(event) => handleClickOptions(event, params)}
            >
              <IconButton size="small">
                <MoreVert color="inherit" />
              </IconButton>
            </Tooltip>
          </Box>
        );
      },
    },
  ];
  // Função para abrir o link em uma nova aba caso o Ctrl ou o Command (em Mac) esteja pressionado
  // const handleRowClick = (params: any, event: React.MouseEvent) => {
  //   if (event.ctrlKey || event.metaKey) {
  //     const link = `${window.location.origin}/user/${params.row.id}/editar`;
  //     window.open(link, '_blank');
  //   }
  // };
  const handleClickEdit = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate(`/admin/usuario/${rowSelected?.id}/editar`);
    handleClose();
  };
  const handleClickEditRole = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!rowSelected) return;
    setOpenModalEditRole(true);
    handleClose();
  };
  const filteredData = (usersData: User[]) =>
    usersData.filter(
      (user) =>
        semAcento(user.fullName).includes(semAcento(search)) ||
        semAcento(user.badgeName).includes(semAcento(search)) ||
        user.cpf?.includes(search)
    );

  return (
    <Card
      elevation={0}
      sx={{
        ...cardTabelaSx,
        // o lugar da barra flutuante no fim da página: a página rola o
        // bastante para a tabela e a paginação saírem de trás dela. É a
        // barra (52px de altura + 16/24px do fundo) mais 8px de folga, menos
        // os 32px de respiro que a página já tem embaixo (`PageStyle`)
        mb: selecionados.length ? { xs: 5.5, sm: 6.5 } : 0,
      }}
    >
      <BarraDeSelecao
        quantos={selecionados.length}
        rotuloDaRegiao="Usuários selecionados"
        acao={
          isAdmin
            ? {
                rotulo: 'Editar permissão',
                rotuloCurto: 'Permissão',
                icone: <AdminPanelSettingsOutlined />,
                onClick: () => setEmMassaAberto(true),
              }
            : undefined
        }
        onLimpar={() => setSelecionados([])}
      />
      <DataGrid
        rows={filteredData(data || [])}
        // onRowClick={handleRowClick}
        // onRowDoubleClick={(params) => {
        //   navigate(`/user/${params.row.id}/editar`);
        // }}
        // a linha cresce com os chips de eventos, que quebram em várias linhas;
        // com altura fixa eles vazavam por cima da linha de baixo
        getRowHeight={() => 'auto'}
        autoHeight={true}
        // marcar é pela caixa, e não pelo clique na linha: as células copiam
        // o valor no clique, e cada cópia marcaria a pessoa sem querer
        checkboxSelection
        disableRowSelectionOnClick
        rowSelectionModel={selecionados}
        onRowSelectionModelChange={setSelecionados}
        // a busca esconde linhas, mas não desmarca quem já foi marcado
        keepNonExistentRowsSelected
        // a contagem fica na barra flutuante; no rodapé seria a mesma coisa duas vezes
        hideFooterSelectedRowCount
        columns={columns}
        loading={isLoading}
        slots={{ toolbar: GridToolbar }}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        slotProps={{
          toolbar: {
            printOptions: { getRowsToExport: getSelectedRowsToExport },
          },
        }}
        columnHeaderHeight={44}
        initialState={{
          pagination: { paginationModel: { pageSize: 5 } },
          columns: {
            columnVisibilityModel: {
              birthday: false,
              notes: false,
              // profession: false,
              // religion: false,
              // indicatedBy: false,
              // emergencyContact: false,
              // email: false,
              // cpf: false,
              // cellphone: false,
              // badgeName: false,
              // diabetes: false,
              // hypertensive: false,
              // notes: false,
              // leadershipPosition: false,
              // createdAt: false,
            },
          },
        }}
        sx={{
          ...dataGridSx(theme),
          // os 65px de antes viram piso: linha sem chips não encolhe
          '& .MuiDataGrid-row--dynamicHeight > .MuiDataGrid-cell': {
            minHeight: 65,
            py: 1,
          },
        }}
        localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
      />
      <ModalPermissaoEmMassa
        open={emMassaAberto}
        userIds={selecionados.map(String)}
        onClose={() => setEmMassaAberto(false)}
        onConcluir={(recusados) => {
          setEmMassaAberto(false);
          setSelecionados(recusados);
        }}
      />
      <ModalBloqueio
        user={paraBloqueio}
        onFechar={() => setParaBloqueio(null)}
      />
      <ModalExcluirConta
        user={paraExcluir}
        onFechar={() => setParaExcluir(null)}
      />
      <ModalEditRole
        open={openModalEditRole}
        user={selectedUser}
        handleClose={() => setOpenModalEditRole(false)}
        userId={rowSelected?.id || ''}
      />
      <Menu
        id="basic-menu-user-options"
        anchorEl={anchorEl}
        open={openMenu}
        onClose={handleClose}
        MenuListProps={{
          'aria-labelledby': 'options-button',
        }}
      >
        <MenuItem onClick={handleClickEdit} disabled={devRowBlocked}>
          <ListItemIcon>
            <VisibilityOutlined fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText>Ver detalhes do usuário</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleClickEditRole} disabled={devRowBlocked}>
          <ListItemIcon>
            <Key fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText>Editar Permissões</ListItemText>
        </MenuItem>
        {podeBloquear && (
          <MenuItem
            onClick={(event) => {
              event.stopPropagation();
              setParaBloqueio(rowSelected);
              handleClose();
            }}
          >
            <ListItemIcon>
              {rowSelected?.block ? (
                <LockOpenOutlined fontSize="small" color="success" />
              ) : (
                <BlockOutlined fontSize="small" color="error" />
              )}
            </ListItemIcon>
            <ListItemText>
              {rowSelected?.block ? 'Desbloquear conta' : 'Bloquear conta'}
            </ListItemText>
          </MenuItem>
        )}
        {isSuperAdmin &&
          (travadoAte(rowSelected) || rowSelected?.loginExigeRedefinicao) && (
            <MenuItem
              disabled={liberarLogin.isLoading}
              onClick={(event) => {
                event.stopPropagation();
                liberarLogin.mutate(rowSelected!.id, {
                  onSuccess: () => {
                    toast.success('Login liberado');
                  },
                  onError: () => {
                    toast.error('Não foi possível liberar o login');
                  },
                });
                handleClose();
              }}
            >
              <ListItemIcon>
                <LockOpenOutlined fontSize="small" color="warning" />
              </ListItemIcon>
              <ListItemText>Liberar login</ListItemText>
            </MenuItem>
          )}
        {podeExcluir && (
          <MenuItem
            onClick={(event) => {
              event.stopPropagation();
              setParaExcluir(rowSelected);
              handleClose();
            }}
          >
            <ListItemIcon>
              <PersonRemoveOutlined fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText>Excluir conta</ListItemText>
          </MenuItem>
        )}
        {devRowBlocked && (
          <Typography
            fontSize={12}
            color="text.secondary"
            sx={{ px: 2, py: 1, maxWidth: 240 }}
          >
            Conta Dev: somente outro Dev pode alterar.
          </Typography>
        )}
      </Menu>
    </Card>
  );
}
export { List };
