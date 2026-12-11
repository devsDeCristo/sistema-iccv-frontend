import {
  Box,
  Button,
  Card,
  IconButton,
  Paper,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { formatCPF, formatCurrency, semAcento } from '../../../../utils';
import {
  DataGrid,
  GridApi,
  GridCellParams,
  GridColDef,
  GridGetRowsToExportParams,
  GridRowId,
  GridToolbar,
  gridFilteredSortedRowIdsSelector,
  ptBR,
  selectedGridRowsSelector,
} from '@mui/x-data-grid';
import { useParams } from 'react-router-dom';
import {
  CheckCircleOutline,
  DoNotDisturbOn,
  Edit,
  History,
  ListAlt,
  MoreVert,
  Reply,
  ShoppingBagOutlined,
} from '@mui/icons-material';
import { PaymentResponse } from '../../../../types/user';
import { useMemo, useState } from 'react';
import CustomChip from '../../../../components/customChip';
import { formatarPercentual } from '../../../events/taxaDeServico';
import { ABA_COMPRAS_DE_PRODUTOS, itensDoPagamento } from '../products';
import {
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PAYMENT_STATUS_COLOR,
  PAYMENT_ORIGIN,
} from '../constants';
import { toast } from 'react-toastify';
import { useGetPayments } from '../api/getPayments';
import { ModalPayment } from './modalPayments';
import { ModalPaymentHistory } from './modalPaymentHistory';
import { PROVIDER_LABEL } from '../../../settings/payments/constants';
import { UserAvatar } from '../../../../components/userAvatar';
import {
  cardTabelaSx,
  dataGridSx,
} from '../../../../components/listPageStyles';
import { NavTabs } from '../../../../components/navTabs';
import Swal from 'sweetalert2';
import { useRevisarComprovante } from '../api/inscricaoSoComPagamento';

/** Pix estático pago por comprovante que a tesouraria ainda não conferiu */
const ACAO_NECESSARIA = 'Pago – ação necessária';

/** O que a leitura do comprovante achou, para a dica do selo */
const dicaDaTriagem = (pagamento?: PaymentResponse) => {
  const triagem = pagamento?.payload?.triagem;
  if (!triagem) return 'Confira o comprovante no extrato da conta da igreja.';
  if (triagem.consistente) {
    return `A leitura do comprovante conferiu (código ${triagem.e2e}). Confirme no extrato.`;
  }
  return `A leitura do comprovante apontou: ${(triagem.motivos ?? []).join('; ')}.`;
};
/** A aba que mostra todos os pagamentos do evento, sem recorte de grupo */
const ABA_TODOS = 'Todos';

/**
 * Em "Todos", uma linha por pessoa: a inscrição e as compras avulsas dela
 * juntas. `pagamentos` guarda os de verdade — é por eles que as ações
 * (editar, histórico) andam, nunca pela linha somada.
 */
type Linha = PaymentResponse & { pagamentos?: PaymentResponse[] };

function porPessoa(lista: PaymentResponse[]): Linha[] {
  const daPessoa = new Map<string, PaymentResponse[]>();
  lista.forEach((pagamento) => {
    const chave = pagamento.userId ?? pagamento.id;
    daPessoa.set(chave, [...(daPessoa.get(chave) ?? []), pagamento]);
  });

  return [...daPessoa.values()].map((pagamentos) => ({
    ...pagamentos[0],
    id: `pessoa-${pagamentos[0].userId ?? pagamentos[0].id}`,
    amount: pagamentos.reduce((soma, p) => soma + (p.amount ?? 0), 0),
    pagamentos,
  }));
}

/** Os valores de um campo nos pagamentos da linha, sem repetição */
const distintos = <K extends keyof PaymentResponse>(linha: Linha, campo: K) => [
  ...new Set((linha.pagamentos ?? [linha]).map((p) => p[campo])),
];

const getSelectedRowsToExport = ({
  apiRef,
}: GridGetRowsToExportParams): GridRowId[] => {
  const selectedRowIds = selectedGridRowsSelector(apiRef);
  if (selectedRowIds.size > 0) {
    return Array.from(selectedRowIds.keys());
  }
  return gridFilteredSortedRowIdsSelector(apiRef);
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
function ListPayments({
  search,
  apiRef,
  event,
}: {
  search: string;
  apiRef: React.MutableRefObject<GridApi>;
  event: any;
}) {
  const { id: eventId = '' } = useParams();
  const { data: paymentsData, isLoading } = useGetPayments(
    {
      eventId: eventId,
    },
    {
      enabled: !!eventId,
    }
  );
  const theme = useTheme();
  const { mutate: revisar } = useRevisarComprovante();
  const payments = paymentsData as PaymentResponse[];
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentResponse | null>(null);
  /**
   * Os pagamentos da linha cujo menu está aberto — mais de um em "Todos". O
   * menu é um só; quem navega entre eles são as abas dos modais.
   */
  const [pagamentosDoMenu, setPagamentosDoMenu] = useState<PaymentResponse[]>(
    []
  );
  const [openModalPayment, setOpenModalPayment] = useState(false);
  const [openModalHistory, setOpenModalHistory] = useState(false);
  // "Todos" de partida: é a primeira aba, e a que mostra o evento inteiro
  const [panel, setPanel] = useState<string>(ABA_TODOS);
  const handleClose = () => {
    setAnchorEl(null);
  };
  const groupsRules = useMemo(
    () => event?.groupRoles?.map((g: any) => g.name) ?? [],
    [event]
  ) as string[];
  /**
   * Compra avulsa de produto não pertence a grupo nenhum, então fica fora da
   * régua de grupos: misturada com eles, ela se lia como se fosse mais um
   * grupo de inscrição.
   */
  const temComprasAvulsas = !!event?.products?.length;
  const handleClickOptions = (
    event: React.MouseEvent<HTMLElement>,
    params: GridCellParams
  ) => {
    const linha = params.row as Linha;
    const pagamentos = linha.pagamentos ?? [linha];
    setPagamentosDoMenu(pagamentos);
    // o modal recebe sempre um pagamento de verdade, não a linha somada
    setSelectedPayment(pagamentos[0]);
    setAnchorEl(event.currentTarget);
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
            }}
          />
        );
      },
    },
    {
      field: 'fullName',
      headerName: 'Nome/CPF',
      flex: 2,
      minWidth: 180,
      // maxWidth: 300,
      renderCell: (params) => (
        <Stack direction="column" gap={1} sx={{ p: 0.5 }}>
          <Typography>{params.value}</Typography>
          <Typography sx={{ mt: -1.5, fontWeight: 300, fontSize: '0.85rem' }}>
            {formatCPF(params.row.cpf)}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'email',
      headerName: 'E-mail',
      width: 220,
    },
    {
      field: 'method',
      headerName: 'Método de Pagamento',
      width: 180,
      // o rótulo, e não o código: é com ele que o filtro e a ordenação do
      // cabeçalho comparam (com `PIX` no valor, filtrar "Pix" não achava nada)
      valueGetter: (params) =>
        distintos(params.row as Linha, 'method').length > 1
          ? 'Vários'
          : PAYMENT_METHODS(params.row.method),
      renderCell: (params) => (
        <CustomChip
          label={params.value}
          customColor={theme.palette.chips.info}
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      // "Reembolsado" chegava como "Reembols…" em 120
      width: 145,
      // pessoa com pagamentos em situações diferentes: "1 de 2 pagos"
      valueGetter: (params) => {
        const linha = params.row as Linha;
        if ((linha.pagamentos ?? [linha]).some((p) => p.reviewRequired)) {
          return ACAO_NECESSARIA;
        }
        if (distintos(linha, 'status').length <= 1) {
          return PAYMENT_STATUS(linha.status);
        }
        const pagamentos = linha.pagamentos ?? [];
        const pagos = pagamentos.filter((p) => p.status === 'PAID').length;
        return `${pagos} de ${pagamentos.length} pagos`;
      },
      renderCell: (params) => {
        const linha = params.row as Linha;
        const aConferir = (linha.pagamentos ?? [linha]).find(
          (p) => p.reviewRequired
        );
        if (aConferir) {
          return (
            // sem envoltório: o span da dica soltava o chip da célula, e ele
            // vazava por cima da coluna Origem. O texto quebra em duas linhas
            // (a linha da grade tem altura automática) em vez de vazar ou cortar
            <Tooltip title={dicaDaTriagem(aConferir)}>
              <CustomChip
                label={params.value}
                customColor={theme.palette.chips.alert}
                sx={{
                  maxWidth: '100%',
                  height: 'auto',
                  '& .MuiChip-label': {
                    whiteSpace: 'normal',
                    lineHeight: 1.25,
                    py: 0.5,
                  },
                }}
              />
            </Tooltip>
          );
        }
        const resumo = distintos(linha, 'status').length > 1;
        return (
          <CustomChip
            label={params.value}
            customColor={
              resumo
                ? theme.palette.chips.alert
                : PAYMENT_STATUS_COLOR(params.row.status, theme)
            }
          />
        );
      },
    },
    {
      field: 'receivedFrom',
      // "Ação" dizia que ali havia um verbo; o campo guarda de onde o dinheiro
      // veio — pelo checkout ou lançado à mão
      headerName: 'Origem',
      // 200: "Aguardando pagamento" e "Gateway de pagamento" são as etiquetas
      // mais longas, e o chip do MUI corta com reticências antes de deixar o
      // texto vazar
      width: 200,
      valueGetter: (params) =>
        distintos(params.row as Linha, 'receivedFrom').length > 1
          ? 'Várias'
          : PAYMENT_ORIGIN(params.row.receivedFrom),
      renderCell: (params) => (
        <CustomChip
          label={params.value}
          customColor={theme.palette.info.main}
        />
      ),
    },
    {
      // por qual gateway o dinheiro entrou: é o que a auditoria confere contra
      // o extrato de cada um. Vazio no lançamento manual e no que não foi pago
      field: 'provider',
      headerName: 'Gateway',
      width: 140,
      valueGetter: (params) => {
        const gateways = distintos(params.row as Linha, 'provider').filter(
          Boolean
        );
        if (gateways.length > 1) return 'Vários';
        return gateways[0] ? (PROVIDER_LABEL[gateways[0]] ?? gateways[0]) : '';
      },
      renderCell: (params) =>
        params.value ? (
          <CustomChip
            label={params.value}
            customColor={theme.palette.info.main}
          />
        ) : (
          '—'
        ),
    },
    {
      field: 'amount',
      headerName: 'Valor',
      // o valor já vem com o desconto (o servidor grava assim); o chip diz
      // quanto foi, para ninguém achar que o preço do ingresso está errado
      width: 175,
      renderCell: (params) => {
        const linha = params.row as Linha;
        const comDesconto = (linha.pagamentos ?? [linha]).filter(
          (p) => (p.discountPercent ?? 0) > 0
        );
        // em reais, com o arredondamento do servidor (`valorDoIngresso`)
        const desconto =
          comDesconto.reduce(
            (soma, p) =>
              soma + Math.round((p.rolePrice ?? 0) * (p.discountPercent ?? 0)),
            0
          ) / 100;
        const percentuais = [
          ...new Set(comDesconto.map((p) => p.discountPercent!)),
        ];

        return (
          <Stack direction="row" alignItems="center" gap={0.75}>
            {renderCellWithCopy(formatCurrency(params.value as number))}
            {comDesconto.length > 0 && (
              <Tooltip
                title={
                  <>
                    Valor real:{' '}
                    {formatCurrency(Number(params.value) + desconto)}
                    <br />
                    Desconto: {formatCurrency(desconto)} (
                    {percentuais.map(formatarPercentual).join(', ')})
                  </>
                }
              >
                <span>
                  <CustomChip
                    size="small"
                    label={
                      percentuais.length === 1
                        ? `-${formatarPercentual(percentuais[0])}`
                        : 'Desconto'
                    }
                    customColor={theme.palette.chips.success}
                  />
                </span>
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
    {
      // ingresso e produtos na mesma coluna: cada linha é uma compra, e o
      // ingresso é um dos itens dela
      field: 'itens',
      headerName: 'Produtos',
      width: 230,
      sortable: false,
      // é o texto que a exportação lê; sem isto a planilha sairia vazia — e é
      // por ela que se separa a entrega das camisas
      valueGetter: (params) => {
        const linha = params.row as Linha;
        return (linha.pagamentos ?? [linha])
          .flatMap(itensDoPagamento)
          .join('; ');
      },
      renderCell: (params) => {
        // em "Todos", os itens de todos os pagamentos da pessoa juntos
        const linha = params.row as Linha;
        const pagamentos = linha.pagamentos ?? [linha];
        const itens = pagamentos.flatMap(itensDoPagamento);
        const temAvulsa = pagamentos.some((p) => p.purchaseType === 'PRODUCTS');

        return (
          <Stack gap={0.25} sx={{ py: 0.75 }}>
            {temAvulsa && (
              <Typography variant="caption" color="text.secondary">
                {pagamentos.length > 1
                  ? 'Inclui compra avulsa'
                  : 'Compra avulsa'}
              </Typography>
            )}
            {itens.map((item) => (
              <Typography key={item} variant="body2">
                {item}
              </Typography>
            ))}
          </Stack>
        );
      },
    },
    {
      field: 'actions',
      headerName: '',
      sortable: false,
      width: 50,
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
  const filteredByGroup = (payments: PaymentResponse[]) => {
    if (!panel || panel === ABA_TODOS || groupsRules.length === 0) {
      return payments;
    }
    return payments.filter((payment) => {
      if (panel === ABA_COMPRAS_DE_PRODUTOS) {
        return payment.purchaseType === 'PRODUCTS';
      }
      return payment.groupName === panel;
    });
  };
  const filteredData = (paymentsData: PaymentResponse[]) => {
    let filtered = paymentsData.filter(
      (payment) =>
        semAcento(payment.fullName).includes(semAcento(search)) ||
        payment.cpf?.includes(search) ||
        payment.email?.toLowerCase().includes(search.toLowerCase()) ||
        // id exato do usuário: é o que a bipagem do QR do crachá joga no campo
        // de busca (aqui `id` é o do pagamento, não o da inscrição)
        payment.userId?.toLowerCase() === search.toLowerCase()
    );
    filtered = filteredByGroup(filtered);
    // "Todos": uma linha por pessoa, com os produtos juntos
    return panel === ABA_TODOS ? porPessoa(filtered) : filtered;
  };
  const comprasAvulsasAtivas = panel === ABA_COMPRAS_DE_PRODUTOS;
  const todosAtivo = panel === ABA_TODOS;

  /** Botão de recorte ao lado da régua de grupos: "Todos" e "Produtos Avulsos" */
  const recorte = (ativo: boolean) => ({
    flex: 1,
    borderRadius: 2,
    minHeight: 36,
    px: 1.5,
    textTransform: 'capitalize',
    whiteSpace: 'nowrap',
    color: ativo ? 'text.primary' : 'text.disabled',
    backgroundColor: ativo ? theme.palette.background.hover : 'transparent',
  });

  return (
    <>
      {Array.isArray(groupsRules) && groupsRules.length > 0 && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems="stretch"
          gap={1}
        >
          {/* "Todos" no começo, no mesmo desenho de "Produtos Avulsos": é um
              recorte ao lado dos grupos — o evento inteiro —, não mais um
              grupo */}
          <Paper
            sx={{ borderRadius: 3, p: 0.5, flexShrink: 0, display: 'flex' }}
          >
            <Button
              fullWidth
              onClick={() => setPanel(ABA_TODOS)}
              startIcon={<ListAlt />}
              sx={recorte(todosAtivo)}
            >
              {ABA_TODOS}
            </Button>
          </Paper>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <NavTabs
              fullWidth
              // a régua fica com o grupo ativo; em "Todos" e nas compras
              // avulsas nenhum grupo está selecionado, e `false` é como o MUI
              // diz isso
              value={comprasAvulsasAtivas || todosAtivo ? false : panel}
              onChange={setPanel}
              options={groupsRules.map((groupName) => ({
                value: groupName,
                label: groupName,
              }))}
            />
          </Box>

          {/* flex para o botão preencher a superfície: ela estica junto com a
              régua de abas (`alignItems="stretch"`), e o botão sozinho parava
              na altura mínima dele, sobrando faixa vazia embaixo */}
          {temComprasAvulsas && (
            <Paper
              sx={{
                borderRadius: 3,
                p: 0.5,
                flexShrink: 0,
                display: 'flex',
              }}
            >
              {/* mesma pílula das abas, em superfície própria: é um recorte
                  ao lado dos grupos, não mais um deles */}
              <Button
                fullWidth
                onClick={() =>
                  setPanel(
                    comprasAvulsasAtivas ? ABA_TODOS : ABA_COMPRAS_DE_PRODUTOS
                  )
                }
                startIcon={<ShoppingBagOutlined />}
                sx={recorte(comprasAvulsasAtivas)}
              >
                {ABA_COMPRAS_DE_PRODUTOS}
              </Button>
            </Paper>
          )}
        </Stack>
      )}
      <Card sx={cardTabelaSx}>
        <DataGrid
          // disableColumnFilter
          // disableDensitySelector
          // disableColumnSelector
          apiRef={apiRef}
          getRowHeight={() => 'auto'}
          rows={filteredData(payments || [])}
          columns={columns}
          loading={isLoading}
          autoHeight={true}
          slots={{
            toolbar: GridToolbar,
          }}
          pageSizeOptions={[25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
          }}
          slotProps={{
            toolbar: {
              printOptions: { getRowsToExport: getSelectedRowsToExport },
            },
          }}
          columnHeaderHeight={44}
          sx={dataGridSx(theme)}
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        />
        <ModalPayment
          open={openModalPayment}
          handleClose={() => setOpenModalPayment(false)}
          payment={selectedPayment}
          pagamentos={pagamentosDoMenu}
          onTrocarPagamento={setSelectedPayment}
        />
        <ModalPaymentHistory
          open={openModalHistory}
          handleClose={() => setOpenModalHistory(false)}
          payment={selectedPayment}
          eventId={eventId}
          pagamentos={pagamentosDoMenu}
          onTrocarPagamento={setSelectedPayment}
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
          {[
            <MenuItem
              key="editar"
              onClick={() => {
                setOpenModalPayment(true);
                handleClose();
              }}
            >
              <ListItemIcon>
                <Edit fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText>Editar </ListItemText>
            </MenuItem>,
            // o comprovante do Pix estático: conferir é decidir pela linha
            ...pagamentosDoMenu
              .filter((p) => p.reviewRequired)
              // um basta: a conferência vale para o pedido inteiro
              .slice(0, 1)
              .flatMap((p) => [
                <MenuItem
                  key={`aprovar-${p.id}`}
                  onClick={() => {
                    revisar({ paymentId: p.id, approved: true });
                    handleClose();
                  }}
                >
                  <ListItemIcon>
                    <CheckCircleOutline fontSize="small" color="success" />
                  </ListItemIcon>
                  <ListItemText>Aprovar comprovante</ListItemText>
                </MenuItem>,
                <MenuItem
                  key={`recusar-${p.id}`}
                  onClick={() => {
                    handleClose();
                    Swal.fire({
                      title: 'Recusar o comprovante?',
                      text: 'A inscrição paga por ele é desfeita e a vaga fica livre. A pessoa pode se inscrever de novo.',
                      icon: 'warning',
                      showCancelButton: true,
                      confirmButtonText: 'Recusar',
                      cancelButtonText: 'Voltar',
                    }).then(({ isConfirmed }) => {
                      if (isConfirmed) {
                        revisar({ paymentId: p.id, approved: false });
                      }
                    });
                  }}
                >
                  <ListItemIcon>
                    <DoNotDisturbOn fontSize="small" color="error" />
                  </ListItemIcon>
                  <ListItemText>Recusar comprovante</ListItemText>
                </MenuItem>,
              ]),
            <MenuItem key="estornar" sx={{ opacity: 0.3 }}>
              <ListItemIcon>
                <Reply fontSize="small" color="error" />
              </ListItemIcon>
              <ListItemText>Extornar </ListItemText>
            </MenuItem>,
            // Depois de editar e estornar: as duas mexem no dinheiro, esta
            // só conta o que já fizeram com ele. É a pergunta que vem antes
            // de decidir — quem baixou, quando, e se foi gente ou a
            // conferência automática.
            <MenuItem
              key="historico"
              onClick={() => {
                setOpenModalHistory(true);
                handleClose();
              }}
            >
              <ListItemIcon>
                <History fontSize="small" color="action" />
              </ListItemIcon>
              <ListItemText>Ver histórico</ListItemText>
            </MenuItem>,
          ]}
        </Menu>
      </Card>
    </>
  );
}

export { ListPayments };
