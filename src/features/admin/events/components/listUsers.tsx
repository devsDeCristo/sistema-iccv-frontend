import {
  Box,
  Button,
  Card,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  formatCPF,
  dataDoCalendario,
  formatDateTime,
  semAcento,
} from '../../../../utils';
import {
  DataGrid,
  GridApi,
  GridCellParams,
  GridColDef,
  GridGetRowsToExportParams,
  GridRowId,
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarDensitySelector,
  GridToolbarExport,
  GridToolbarFilterButton,
  gridFilteredSortedRowIdsSelector,
  ptBR,
  selectedGridRowsSelector,
} from '@mui/x-data-grid';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Add,
  Badge,
  Delete,
  MoreVert,
  SwapHoriz,
  VisibilityOutlined,
} from '@mui/icons-material';
import { ModalGenerateBadge } from './pdfGenerator/modalGenerateBadge';
import { User } from '../../../../types/user';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { useRemoveUserFromEvent } from '../api/deleteUser';
import { ModalEditWork } from './modalEditWork';
import { useEventRole } from '../../../../hooks/useEventRole';
import { useGetUsers } from '../api/getUsers';
import { filterUsers, GroupRole } from '../types';
import {
  filtrarInscritos,
  idadeNoEvento,
} from '../utils/filtroDeInscritos';
import CustomChip from '../../../../components/customChip';
import { GET_EVENT_USERS } from '../constants';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { toast } from 'react-toastify';
import { ModalAddUserOnEvent } from './modalAddUser';
import { ModalGuardianApproval } from './modalGuardianApproval';
import { ModalAlterarInscricao } from './modalAlterarInscricao';
import { UserAvatar } from '../../../../components/userAvatar';
import {
  cardTabelaSx,
  dataGridSx,
} from '../../../../components/listPageStyles';
import { NavTabs } from '../../../../components/navTabs';
const getSelectedRowsToExport = ({
  apiRef,
}: GridGetRowsToExportParams): GridRowId[] => {
  const selectedRowIds = selectedGridRowsSelector(apiRef);
  if (selectedRowIds.size > 0) {
    return Array.from(selectedRowIds.keys());
  }
  return gridFilteredSortedRowIdsSelector(apiRef);
};
/** A palavra da liberação de menor, uma por estado: a coluna é estreita */
const LIBERACAO: Record<string, string> = {
  NOT_REQUIRED: 'Liberado',
  PENDING: 'Aguardando',
  APPROVED: 'Autorizado',
  REJECTED: 'Recusado',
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
        }}
        onClick={handleCopy}
      >
        {value}
      </Box>
    </Tooltip>
  );
};
function ListUsers({
  search,
  apiRef,
  filters,
  event,
}: {
  search: string;
  filters: filterUsers;
  apiRef: React.MutableRefObject<GridApi>;
  event: any;
}) {
  const { id: eventId = '' } = useParams();
  const navigate = useNavigate();
  // ações de inscrição são de quem administra a igreja deste evento — o
  // tesouraria abre a mesma lista, mas só para olhar
  const { isAdminDoEvento } = useEventRole(event?.churchId, eventId);
  const { data: usersData, isLoading } = useGetUsers(
    {
      eventId: eventId,
    },
    {
      enabled: !!eventId,
    }
  );
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const [openModalAddUser, setOpenModalAddUser] = useState(false);
  const [rowSelected, setRowSelected] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [openModalEditWork, setOpenModalEditWork] = useState(false);
  /** inscrito cujo crachá está sendo gerado; o modal abre com ele */
  const [badgeUser, setBadgeUser] = useState<User | null>(null);
  const [alterandoUser, setAlterandoUser] = useState<User | null>(null);
  /** inscrito cuja liberação de menor de idade está sendo revisada */
  const [guardianReviewUser, setGuardianReviewUser] = useState<User | null>(
    null
  );
  // já inicia no primeiro grupo: com '1' nenhuma aba casa no primeiro render
  const [panel, setPanel] = useState<string>(
    () => event?.groupRoles?.[0]?.name ?? '1'
  );
  const theme = useTheme();
  /**
   * O botão vive dentro da toolbar do DataGrid: assim ele acompanha a largura da
   * tabela e quebra de linha em telas pequenas, em vez de flutuar sobre ela.
   */
  const CustomToolbar = useCallback(
    () => (
      <GridToolbarContainer
        sx={{
          gap: 1,
          p: 1.5,
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <GridToolbarColumnsButton />
          <GridToolbarFilterButton />
          <GridToolbarDensitySelector />
          <GridToolbarExport
            printOptions={{ getRowsToExport: getSelectedRowsToExport }}
          />
        </Box>
        {isAdminDoEvento && (
          <Button
            onClick={() => setOpenModalAddUser(true)}
            startIcon={<Add />}
            variant="outlined"
            size="small"
            sx={{
              ml: 'auto',
              whiteSpace: 'nowrap',
              width: { xs: '100%', sm: 'auto' },
            }}
          >
            Nova Inscrição
          </Button>
        )}
      </GridToolbarContainer>
    ),
    [isAdminDoEvento]
  );
  const handleClose = () => {
    setAnchorEl(null);
  };
  const { mutateAsync: mutateRemoveUserFromEvent } = useRemoveUserFromEvent();
  const groupsRules = useMemo(
    () => event?.groupRoles?.map((g: any) => g.name) ?? [],
    [event]
  ) as string[];
  /**
   * Chip embaixo do nome do grupo: inscritos/vagas e a ocupação, com o fundo
   * enchendo até ela. Sem teto, só os inscritos.
   */
  const ocupacaoDoGrupo = (grupo?: GroupRole) => {
    if (!grupo) return {};
    const inscritos = (grupo.roles ?? []).reduce(
      (total, regra) => total + (regra.registered ?? 0),
      0
    );
    if (!grupo.capacity) return { apoio: `${inscritos}` };
    const progresso = inscritos / grupo.capacity;
    return {
      progresso,
      apoio: (
        <>
          {inscritos}/{grupo.capacity}
          <Box component="span" sx={{ ml: 0.75, fontWeight: 500, opacity: 0.75 }}>
            {Math.round(progresso * 100)}%
          </Box>
        </>
      ),
    };
  };
  useEffect(() => {
    if (groupsRules.length > 0) {
      setPanel(groupsRules[0]);
    }
  }, [groupsRules]);
  if (!usersData || !Array.isArray(usersData)) {
    return null;
  }
  // const { mutate: mutateDeleteEventUser } = useDeleteRelationEventUser({});
  const handleClickOptions = (
    event: React.MouseEvent<HTMLElement>,
    params: GridCellParams
  ) => {
    setRowSelected(params.row);
    setSelectedUser(params.row as User);
    setAnchorEl(event.currentTarget);
  };
  /**
   * A regra em que a pessoa se inscreveu, no grupo da aba aberta (sem abas,
   * todas). É ela que define o valor: antes o painel inscrevia sempre na
   * primeira regra do grupo, e daqui não dava para ver quem ficou em qual.
   */
  const regrasDaLinha = (row: User) =>
    (row.groupsRegistration ?? [])
      .filter((grupo) => !panel || grupo.name === panel)
      .flatMap((grupo) => (grupo.roles ?? []) as { description: string }[]);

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
            }}
          />
        );
      },
    },
    {
      field: 'fullName',
      headerName: 'Nome/Crachá',
      flex: 2,
      minWidth: 180,
      // maxWidth: 300,
      renderCell: (params) => (
        <Stack direction="column" gap={1} sx={{ p: 0.5 }}>
          <Typography>{params.value}</Typography>
          <Typography sx={{ mt: -1.5, fontWeight: 300, fontSize: '0.85rem' }}>
            {params.row.badgeName}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 140,
      renderCell: (params) => renderCellWithCopy(formatCPF(params.row.cpf)),
    },
    {
      field: 'birthday',
      headerName: 'Nascimento',
      width: 130,
      type: 'date',
      valueGetter: (params) => dataDoCalendario(params.row.birthday),
      valueFormatter: (params) =>
        params.value ? (params.value as Date).toLocaleDateString('pt-BR') : '',
      // a idade embaixo é a do primeiro dia do evento, e não a de hoje: é ela
      // que decide se a pessoa é menor e precisa de liberação
      renderCell: (params) => {
        const idade = idadeNoEvento(params.row.birthday, event?.startDate);
        return (
          <Stack sx={{ py: 1 }}>
            <Typography variant="body2" noWrap>
              {params.formattedValue}
            </Typography>
            {idade !== null && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {idade} {idade === 1 ? 'ano' : 'anos'}
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      field: 'regra',
      headerName: 'Regra',
      minWidth: 140,
      flex: 1,
      valueGetter: (params) =>
        regrasDaLinha(params.row)
          .map((regra) => regra.description)
          .join(', '),
      // um chip por regra, um embaixo do outro quando há mais de uma (sem
      // abas de grupo). Azul, a cor neutra: verde, laranja e vermelho já dizem
      // estado na Liberação, ao lado
      renderCell: (params) => (
        <Stack sx={{ py: 1 }} gap={0.5} alignItems="flex-start">
          {regrasDaLinha(params.row).map((regra, i) => (
            <CustomChip
              key={i}
              label={regra.description}
              customColor={theme.palette.chips.info}
              size="small"
            />
          ))}
        </Stack>
      ),
    },
    {
      field: 'minorApprovalStatus',
      headerName: 'Liberação',
      width: 120,
      sortable: false,
      // a palavra do chip, para o filtro achar "Aguardando"
      valueGetter: (params) =>
        LIBERACAO[params.row.minorApprovalStatus || 'NOT_REQUIRED'],
      renderCell: (params) => {
        const status = params.row.minorApprovalStatus || 'NOT_REQUIRED';
        // a pergunta da coluna é "pode participar?": maior de idade já está
        // liberado, e é verde como o menor que o responsável autorizou — o
        // chip neutro de antes não dizia nada. Aguardando em laranja, a cor
        // de atenção do sistema. Uma palavra por estado, para a coluna ser
        // estreita.
        const color: Record<string, string> = {
          NOT_REQUIRED: theme.palette.chips.success,
          PENDING: theme.palette.chips.alert,
          APPROVED: theme.palette.chips.success,
          REJECTED: theme.palette.chips.canceled,
        };
        const label = params.value;
        const clickable = status !== 'NOT_REQUIRED' && isAdminDoEvento;

        return (
          <CustomChip
            label={label}
            customColor={color[status]}
            size="small"
            onClick={
              clickable
                ? () => setGuardianReviewUser(params.row as User)
                : undefined
            }
            sx={clickable ? { cursor: 'pointer' } : undefined}
          />
        );
      },
    },
    {
      field: 'city',
      headerName: 'Endereço',
      width: 170,
      // cidade e bairro: o filtro acha pelos dois
      valueGetter: (params) =>
        [params.row.city, params.row.neighborhood].filter(Boolean).join(' · '),
      renderCell: (params) => (
        <Stack direction="column" gap={1} sx={{ p: 0.5 }}>
          <Typography>{params.row.city}</Typography>
          <Typography sx={{ mt: -1.5, fontWeight: 300, fontSize: '0.85rem' }}>
            {params.row.neighborhood}
          </Typography>
        </Stack>
      ),
    },
    { field: 'leadershipPosition', headerName: 'Cargo na igreja', flex: 1 },
    {
      field: 'hypertensive',
      headerName: 'Hipertenso',
      flex: 1,
      valueGetter: (params) =>
        params.row.hypertensive == null
          ? 'Não informado'
          : params.row.hypertensive
            ? 'Sim'
            : 'Não',
    },
    {
      field: 'diabetes',
      headerName: 'Diabético',
      flex: 1,
      valueGetter: (params) =>
        params.row.diabetes == null
          ? 'Não informado'
          : params.row.diabetes
            ? 'Sim'
            : 'Não',
    },
    { field: 'notes', headerName: 'Observações', flex: 1, minWidth: 80 },
    {
      field: 'cellphone',
      headerName: 'Telefone',
      width: 128,
    },
    {
      field: 'email',
      headerName: 'E-mail',
      flex: 1,
    },
    {
      field: 'emergencyContact',
      headerName: 'Contato de emergência',
      flex: 1,
    },
    {
      field: 'indicatedBy',
      headerName: 'Indicado por',
      flex: 1,
    },
    {
      field: 'religion',
      headerName: 'Religião',
      flex: 1,
    },
    {
      field: 'profession',
      headerName: 'Profissão',
      flex: 1,
    },
    {
      field: 'registeredAt',
      headerName: 'Data da inscrição',
      type: 'dateTime',
      width: 140,
      valueGetter: (params) =>
        params.row.registeredAt ? new Date(params.row.registeredAt) : null,
      // a exportação segue com data e hora juntas
      valueFormatter: (params) => formatDateTime(params.value),
      // na tela, a hora embaixo da data, como o nascimento e a idade
      renderCell: (params) => {
        if (!params.value) return null;
        const quando = params.value as Date;
        return (
          <Stack sx={{ py: 1 }}>
            <Typography variant="body2" noWrap>
              {quando.toLocaleDateString('pt-BR')}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {quando.toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Typography>
          </Stack>
        );
      },
    },
    {
      field: 'bedrooms',
      headerName: 'Quartos',
      width: 200,
      // os nomes, e não a lista de objetos: é o que o filtro compara
      valueGetter: (params) =>
        (params.row.bedrooms ?? [])
          .map((b: { name: string }) => b.name)
          .join(', '),
      renderCell: (params) => (
        <Stack
          direction="row"
          gap={1}
          flexWrap="wrap"
          sx={{ pt: 1, pb: 1, overflow: 'hidden' }}
        >
          {params.row.bedrooms?.map((bedroom: any) => (
            <CustomChip
              key={bedroom.id}
              label={bedroom.name}
              customColor={theme.palette.chips.default}
              size="small"
            />
          )) || 'Nenhum'}
        </Stack>
      ),
    },
    {
      field: 'teams',
      headerName: 'Equipes',
      width: 200,
      valueGetter: (params) =>
        (params.row.teams ?? [])
          .map((t: { name: string }) => t.name)
          .join(', '),
      renderCell: (params) => (
        <Stack
          direction="row"
          gap={1}
          flexWrap="wrap"
          sx={{ pt: 1, pb: 1, overflow: 'hidden' }}
        >
          {params.row.teams?.map((team: any) => (
            <CustomChip
              key={team.id}
              label={team.name}
              customColor={theme.palette.chips.default}
              size="small"
            />
          )) || 'Nenhuma'}
        </Stack>
      ),
    },
    {
      field: 'actions',
      headerName: '',
      sortable: false,
      width: 80,
      renderCell: (params: GridCellParams) => {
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
  const handleClickEdit = (event: React.MouseEvent) => {
    event.stopPropagation();
    navigate(`/admin/usuario/${rowSelected?.id}/editar`);
    handleClose();
  };
  const handleClickDownloadBadge = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!rowSelected) return;
    // o crachá tem opções (QR, formatação do nome): pergunta antes de gerar
    setBadgeUser(rowSelected);
    handleClose();
  };
  const handleClickRemoveUser = async () => {
    if (!rowSelected) return;
    const grupo = rowSelected.groupsRegistration?.find(
      (group: any) => group.name === panel
    );
    const roleRegistrationId = grupo?.roles[0]?.id;
    if (!roleRegistrationId) return;
    handleClose();

    /**
     * A remoção tira a pessoa só do grupo da aba aberta e apaga o pagamento
     * do ingresso dele (com os produtos comprados junto). Sendo o último
     * grupo dela, sai do evento inteiro. Quem já pagou perde o registro do
     * pagamento, e o dinheiro não volta sozinho. Em análise conta como pago:
     * o dinheiro já entrou. O gratuito não: é pago sem dinheiro nenhum
     * (`pagoSemCobranca`).
     */
    const ultimoGrupo = (rowSelected.groupsRegistration?.length ?? 0) <= 1;
    const jaPagou = (grupo?.roles ?? []).some(
      (regra: any) =>
        ['PAID', 'IN_ANALYSIS'].includes(regra.paymentStatus) &&
        !regra.pagoSemCobranca
    );
    const aviso = ultimoGrupo
      ? 'É o único grupo dela: ela sai do evento.'
      : 'Ela continua inscrita nos outros grupos.';

    const result = await Swal.fire({
      title: jaPagou
        ? 'Esta pessoa já pagou a inscrição'
        : `Remover do grupo ${panel}?`,
      text: jaPagou
        ? `${aviso} Ao remover, o pagamento do ingresso deste grupo (e dos produtos comprados junto) é apagado do sistema e some da Tesouraria. O dinheiro não é devolvido automaticamente: se houver devolução, ela é feita à parte. Esta ação não poderá ser desfeita.`
        : `${aviso} Esta ação não poderá ser desfeita!`,
      icon: 'warning',
      showCancelButton: true,
      showLoaderOnConfirm: true,
      // com pagamento, o botão de remover vira o vermelho e o foco começa no
      // cancelar: um Enter distraído não pode apagar dinheiro recebido
      ...(jaPagou && { customClass: { confirmButton: 'swal2-perigo' } }),
      focusCancel: jaPagou,
      confirmButtonText: jaPagou
        ? 'Remover mesmo assim'
        : 'Sim, remover do grupo!',
      cancelButtonText: 'Cancelar',
      allowOutsideClick: () => !Swal.isLoading(),
      allowEscapeKey: () => !Swal.isLoading(),
      preConfirm: async () => {
        const cancelButton = Swal.getCancelButton();
        if (cancelButton) cancelButton.disabled = true;
        try {
          await mutateRemoveUserFromEvent({
            idEvent: eventId,
            idUser: rowSelected.id.toString(),
            roleRegistrationId,
          });
          return true;
        } catch (error) {
          if (cancelButton) cancelButton.disabled = false;
          Swal.showValidationMessage(
            'Não foi possível remover do grupo. Tente novamente.'
          );
          return false;
        }
      },
    });
    if (result.isConfirmed && result.value) {
      queryClient.invalidateQueries(GET_EVENT_USERS);
      await Swal.fire({
        title: 'Removido!',
        text: ultimoGrupo
          ? 'Usuário removido do grupo e do evento.'
          : 'Usuário removido do grupo.',
        icon: 'success',
      });
    }
  };
  const filteredByGroup = (usersData: User[]) => {
    if (!panel || groupsRules.length === 0) return usersData;
    return usersData.filter((user) => {
      return user.groupsRegistration?.some(
        (group: any) => group.name === panel
      );
    });
  };
  const filteredData = (usersData: User[]) => {
    let filtered = usersData.filter(
      (user) =>
        semAcento(user.fullName).includes(semAcento(search)) ||
        user.cpf?.includes(search) ||
        semAcento(user.badgeName).includes(semAcento(search)) ||
        // id exato: é o que a bipagem do QR do crachá joga no campo de busca
        user.id?.toLowerCase() === search.toLowerCase()
    );
    filtered = filtrarInscritos(filtered, filters, event);
    filtered = filteredByGroup(filtered);
    return filtered;
  };
  // const handleClickEditWork = (event: React.MouseEvent) => {
  //   event.stopPropagation();
  //   if (!rowSelected) return;
  //   setOpenModalEditWork(true);
  //   handleClose();
  // };
  return (
    <>
      {Array.isArray(groupsRules) && groupsRules.length > 0 && (
        <NavTabs
          fullWidth
          value={panel}
          onChange={setPanel}
          options={groupsRules.map((groupName) => ({
            value: groupName,
            label: groupName,
            ...ocupacaoDoGrupo(
              event?.groupRoles?.find((g: any) => g.name === groupName)
            ),
          }))}
        />
      )}
      <Card sx={cardTabelaSx}>
        <DataGrid
          // disableColumnFilter
          // disableDensitySelector
          // disableColumnSelector
          apiRef={apiRef}
          getRowHeight={() => 'auto'}
          rows={filteredData(usersData || [])}
          columns={columns}
          loading={isLoading}
          autoHeight={true}
          slots={{
            toolbar: CustomToolbar,
          }}
          pageSizeOptions={[25, 50, 100]}
          checkboxSelection
          initialState={{
            columns: {
              columnVisibilityModel: {
                profession: false,
                religion: false,
                indicatedBy: false,
                emergencyContact: false,
                email: false,
                leadershipPosition: false,
                // cpf: false,
                cellphone: false,
                // badgeName: false,
                diabetes: false,
                hypertensive: false,
                notes: false,
                // leadershipPosition: false,
              },
            },
            pagination: { paginationModel: { pageSize: 25 } },
          }}
          columnHeaderHeight={44}
          sx={dataGridSx(theme)}
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        />
        <ModalEditWork
          open={openModalEditWork}
          user={selectedUser}
          eventId={eventId}
          handleClose={() => setOpenModalEditWork(false)}
        />
        <ModalGenerateBadge
          open={!!badgeUser}
          user={badgeUser}
          event={event}
          onClose={() => setBadgeUser(null)}
        />
        <ModalAddUserOnEvent
          open={openModalAddUser}
          handleClose={() => setOpenModalAddUser(false)}
          eventId={eventId}
          usersAdded={filteredByGroup(usersData)}
          // todas as regras do grupo: o admin escolhe qual, e com ela o valor
          regras={
            event?.groupRoles?.find((g: GroupRole) => g.name === panel)
              ?.roles ?? []
          }
          roleName={panel}
          churchId={event?.churchId}
        />
        <ModalAlterarInscricao
          user={alterandoUser}
          onClose={() => setAlterandoUser(null)}
          eventId={eventId}
          grupos={event?.groupRoles ?? []}
          grupoAtual={panel}
        />
        <ModalGuardianApproval
          open={!!guardianReviewUser}
          user={guardianReviewUser}
          eventId={eventId}
          idade={idadeNoEvento(guardianReviewUser?.birthday, event?.startDate)}
          onClose={() => setGuardianReviewUser(null)}
        />
        <Menu
          id="basic-menu"
          anchorEl={anchorEl}
          open={openMenu}
          onClose={handleClose}
          MenuListProps={{
            'aria-labelledby': 'options-button',
          }}
        >
          {isAdminDoEvento && (
            <MenuItem onClick={handleClickEdit}>
              <ListItemIcon>
                <VisibilityOutlined fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText>Ver detalhes do usuário</ListItemText>
            </MenuItem>
          )}
          <MenuItem onClick={handleClickDownloadBadge}>
            <ListItemIcon>
              <Badge fontSize="small" color="primary" />
            </ListItemIcon>
            <ListItemText>Baixar Crachá</ListItemText>
          </MenuItem>
          {/* trocar a regra (o valor) ou o grupo; sem abas não há qual mudar */}
          {isAdminDoEvento && panel && (
            <MenuItem
              onClick={() => {
                setAlterandoUser(rowSelected);
                handleClose();
              }}
            >
              <ListItemIcon>
                <SwapHoriz fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText>Alterar inscrição</ListItemText>
            </MenuItem>
          )}
          {isAdminDoEvento && <Divider />}
          {isAdminDoEvento && (
            <MenuItem onClick={handleClickRemoveUser}>
              <ListItemIcon>
                <Delete fontSize="small" color="error" />
              </ListItemIcon>
              <ListItemText>Remover do grupo</ListItemText>
            </MenuItem>
          )}
        </Menu>
      </Card>
    </>
  );
}

export { ListUsers };
