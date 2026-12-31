import { ReactNode, useMemo, useState } from 'react';
import {
  Box,
  CircularProgress,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  CheckCircleOutline,
  DoNotDisturbOn,
  Download,
  Edit,
  History,
  LocalOfferOutlined,
  Reply,
  Sync,
} from '@mui/icons-material';
import { GridColDef, useGridApiRef } from '@mui/x-data-grid';
import { BotaoDaBarra } from '../../../../../components/botaoDaBarra';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../../components/ConfirmModal';
import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { useRole } from '../../../../../hooks/useRole';
import { PaymentResponse } from '../../../../../types/user';
import { formatCPF, formatCurrency, semAcento } from '../../../../../utils';
import { formatarPercentual } from '../../../../events/taxaDeServico';
import { PROVIDER_LABEL } from '../../../../settings/payments/constants';
import { useGetPayments } from '../../api/getPayments';
import { useRevisarComprovante } from '../../api/inscricaoSoComPagamento';
import { usePostReconcilePayments } from '../../api/postReconcilePayments';
import {
  PAYMENT_METHODS,
  PAYMENT_ORIGIN,
  PAYMENT_STATUS,
  PAYMENT_STATUS_COLOR,
} from '../../constants';
import { ABA_COMPRAS_DE_PRODUTOS, itensDoPagamento } from '../../products';
import { EventDetails } from '../../types';
import { EstornosManuais } from '../estornosManuais';
import { ModalPaymentHistory } from '../modalPaymentHistory';
import { ModalPayment } from '../modalPayments';
import { ModalVouchers } from '../modalVouchers';
import { Copiavel } from './copiavel';
import { DinheiroDoEvento } from './dinheiroDoEvento';
import {
  BotaoDeOpcoes,
  DuasLinhas,
  LinhaDeAcoes,
  Pessoa,
} from './pecasDoPainel';
import { ReguaDeGrupos } from './reguaDeGrupos';
import { TabelaDoPainel } from './tabelaDoPainel';

interface AbaTesourariaProps {
  evento?: EventDetails;
  eventId: string;
  busca: string;
  onBusca: (busca: string) => void;
  /** O leitor do QR do crachá, dentro da busca */
  botaoDoQr: ReactNode;
}

/** Pix estático pago por comprovante que a tesouraria ainda não conferiu */
const ACAO_NECESSARIA = 'Pago, ação necessária';
const TODOS = 'Todos';

/** O que a leitura do comprovante achou, para a dica do selo */
const dicaDaTriagem = (pagamento: PaymentResponse) => {
  const triagem = pagamento.payload?.triagem;
  if (!triagem) return 'Confira o comprovante no extrato da conta da igreja.';
  if (triagem.consistente)
    return `A leitura do comprovante conferiu (código ${triagem.e2e}). Confirme no extrato.`;
  return `A leitura do comprovante apontou: ${(triagem.motivos ?? []).join('; ')}.`;
};

/**
 * Em "Todos", uma linha por pessoa: a inscrição e as compras avulsas dela
 * juntas. As ações andam pelos `pagamentos`, nunca pela linha somada.
 */
type Linha = PaymentResponse & { pagamentos: PaymentResponse[] };

function porPessoa(lista: PaymentResponse[]): Linha[] {
  const daPessoa = new Map<string, PaymentResponse[]>();
  lista.forEach((pagamento) => {
    const chave = pagamento.userId ?? pagamento.id;
    daPessoa.set(chave, [...(daPessoa.get(chave) ?? []), pagamento]);
  });
  return [...daPessoa.entries()].map(([chave, pagamentos]) => ({
    ...pagamentos[0],
    id: `pessoa-${chave}`,
    amount: pagamentos.reduce((soma, { amount }) => soma + (amount ?? 0), 0),
    pagamentos,
  }));
}

/** Os valores de um campo nos pagamentos da linha, sem repetição */
const distintos = <K extends keyof PaymentResponse>(linha: Linha, campo: K) => [
  ...new Set(linha.pagamentos.map((p) => p[campo])),
];

const pagamentos = (quantos: number) =>
  `${quantos} ${quantos === 1 ? 'pagamento' : 'pagamentos'}`;

/** O dinheiro do evento e, embaixo, quem pagou, quanto e como */
function AbaTesouraria({
  evento,
  eventId,
  busca,
  onBusca,
  botaoDoQr,
}: AbaTesourariaProps) {
  const theme = useTheme();
  const { chips } = theme.palette;
  const { isDev } = useRole();
  const grade = useGridApiRef();
  const { data, isLoading } = useGetPayments(
    { eventId },
    { enabled: !!eventId }
  );
  const { mutate: conferir, isLoading: conferindo } =
    usePostReconcilePayments();
  const { mutate: revisar } = useRevisarComprovante();
  const [recorte, setRecorte] = useState(TODOS);
  const [vouchers, setVouchers] = useState(false);
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  /** Os pagamentos da linha escolhida: as janelas andam entre eles por abas */
  const [daLinha, setDaLinha] = useState<PaymentResponse[]>([]);
  const [aberto, setAberto] = useState<PaymentResponse | null>(null);
  const [janela, setJanela] = useState<'editar' | 'historico' | null>(null);
  const [recusando, setRecusando] = useState<PaymentResponse | null>(null);

  const todos = (data as PaymentResponse[]) ?? [];
  const grupos = evento?.groupRoles ?? [];

  const linhas = useMemo(() => {
    const doRecorte = (p: PaymentResponse) =>
      recorte === TODOS ||
      (recorte === ABA_COMPRAS_DE_PRODUTOS
        ? p.purchaseType === 'PRODUCTS'
        : p.groupName === recorte);
    const achados = ((data as PaymentResponse[]) ?? []).filter(
      (p) =>
        doRecorte(p) &&
        (semAcento(p.fullName).includes(semAcento(busca)) ||
          p.cpf?.includes(busca) ||
          p.email?.toLowerCase().includes(busca.toLowerCase()) ||
          // id exato: é o que a leitura do QR do crachá põe na busca
          p.userId?.toLowerCase() === busca.toLowerCase())
    );
    return recorte === TODOS
      ? porPessoa(achados)
      : achados.map((p): Linha => ({ ...p, pagamentos: [p] }));
  }, [data, busca, recorte]);

  const statusDe = (linha: Linha) => {
    const aConferir = linha.pagamentos.find((p) => p.reviewRequired);
    if (aConferir)
      return {
        texto: ACAO_NECESSARIA,
        cor: chips.alert,
        dica: dicaDaTriagem(aConferir),
      };
    if (distintos(linha, 'status').length === 1)
      return {
        texto: PAYMENT_STATUS(linha.status),
        cor: PAYMENT_STATUS_COLOR(linha.status, theme),
      };
    const pagos = linha.pagamentos.filter(({ status }) => status === 'PAID');
    return {
      texto: `${pagos.length} de ${linha.pagamentos.length} pagos`,
      cor: chips.alert,
    };
  };
  const metodoDe = (linha: Linha) =>
    distintos(linha, 'method').length > 1
      ? 'Vários'
      : PAYMENT_METHODS(linha.method);
  const origemDe = (linha: Linha) => {
    const origens = new Set(linha.pagamentos.map(PAYMENT_ORIGIN));
    return origens.size > 1 ? 'Várias' : [...origens][0];
  };
  const gatewayDe = (linha: Linha) => {
    const gateways = distintos(linha, 'provider').filter(Boolean) as string[];
    if (gateways.length > 1) return 'Vários';
    return gateways[0] ? (PROVIDER_LABEL[gateways[0]] ?? gateways[0]) : '';
  };
  const itensDe = (linha: Linha) =>
    linha.pagamentos.flatMap(itensDoPagamento).join(', ');

  /** O preço sem o desconto, e quanto ele tirou */
  const descontoDe = (linha: Linha) => {
    const comDesconto = linha.pagamentos.filter(
      (p) => (p.discountPercent ?? 0) > 0
    );
    if (!comDesconto.length) return null;
    return {
      valor:
        comDesconto.reduce(
          (soma, p) =>
            soma + Math.round((p.rolePrice ?? 0) * (p.discountPercent ?? 0)),
          0
        ) / 100,
      percentuais: [...new Set(comDesconto.map((p) => p.discountPercent!))].map(
        formatarPercentual
      ),
    };
  };

  const selo = (linha: Linha) => {
    const { texto, cor, dica } = statusDe(linha);
    return (
      <Tooltip title={dica ?? ''}>
        <CustomChip size="small" label={texto} customColor={cor} />
      </Tooltip>
    );
  };

  const colunas: GridColDef<Linha>[] = [
    {
      field: 'fullName',
      headerName: 'Nome e CPF',
      flex: 1.3,
      minWidth: 170,
      renderCell: ({ row }) => (
        <Pessoa
          nome={row.fullName ?? ''}
          foto={row.profilePhotoUrl}
          apoio={
            <>
              <Box
                component="span"
                sx={{ display: { xs: 'none', sm: 'inline' } }}
              >
                {formatCPF(row.cpf ?? '')}
              </Box>
              <Box component="span" sx={{ display: { sm: 'none' } }}>
                {metodoDe(row)}
              </Box>
            </>
          }
        />
      ),
    },
    { field: 'email', headerName: 'E-mail', width: 220 },
    {
      field: 'itens',
      headerName: 'Itens',
      flex: 1,
      minWidth: 170,
      sortable: false,
      valueGetter: ({ row }) => itensDe(row),
      renderCell: ({ row, value }) => (
        <Box sx={{ fontSize: 14, color: 'text.secondary' }}>
          {row.pagamentos.some((p) => p.purchaseType === 'PRODUCTS') && (
            <Box component="b" sx={{ fontSize: 13, fontWeight: 600 }}>
              {row.pagamentos.length > 1
                ? 'Inclui compra avulsa: '
                : 'Compra avulsa: '}
            </Box>
          )}
          {value}
        </Box>
      ),
    },
    {
      field: 'method',
      headerName: 'Método e origem',
      width: 178,
      valueGetter: ({ row }) => metodoDe(row),
      renderCell: ({ row, value }) => (
        <DuasLinhas forte={value} fraca={gatewayDe(row) || origemDe(row)} />
      ),
    },
    {
      field: 'receivedFrom',
      headerName: 'Origem',
      width: 180,
      valueGetter: ({ row }) => origemDe(row),
    },
    {
      field: 'provider',
      headerName: 'Gateway',
      width: 140,
      valueGetter: ({ row }) => gatewayDe(row),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 176,
      valueGetter: ({ row }) => statusDe(row).texto,
      renderCell: ({ row }) => selo(row),
    },
    {
      field: 'amount',
      headerName: 'Valor',
      width: 132,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => {
        const desconto = descontoDe(row);
        return (
          <Box sx={{ textAlign: 'right' }}>
            <Box sx={{ fontWeight: 600 }}>
              <Copiavel>{formatCurrency(row.amount)}</Copiavel>
            </Box>
            {desconto && (
              <Tooltip
                title={`Sem o desconto: ${formatCurrency(row.amount + desconto.valor)}. Desconto de ${formatCurrency(desconto.valor)} (${desconto.percentuais.join(', ')}).`}
              >
                <Box
                  component="span"
                  tabIndex={0}
                  sx={{ fontSize: 13, fontWeight: 600, color: 'success.main' }}
                >
                  {desconto.percentuais.length === 1
                    ? `-${desconto.percentuais[0]}`
                    : 'Desconto'}
                </Box>
              </Tooltip>
            )}
            {/* no celular, a coluna do status vem para cá */}
            <Box sx={{ display: { sm: 'none' } }}>{selo(row)}</Box>
          </Box>
        );
      },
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
          de={row.fullName ?? ''}
          onAbrir={(botao) => {
            setDaLinha(row.pagamentos);
            setAberto(row.pagamentos[0]);
            setAncora(botao);
          }}
        />
      ),
    },
  ];

  const abrir = (qual: 'editar' | 'historico') => {
    setAncora(null);
    setJanela(qual);
  };
  const aConferir = daLinha.find((p) => p.reviewRequired);
  const quantos = linhas.length;

  return (
    <>
      <DinheiroDoEvento pagamentos={todos} carregando={isLoading} />

      {/* inscrição só com pagamento: pagou e não coube */}
      <EstornosManuais eventId={eventId} />

      {grupos.length > 0 && (
        <ReguaDeGrupos
          itens={[
            {
              valor: TODOS,
              nome: TODOS,
              conta: `${porPessoa(todos).length} pessoas`,
            },
            ...grupos.map(({ name }) => ({
              valor: name,
              nome: name,
              conta: pagamentos(
                todos.filter(({ groupName }) => groupName === name).length
              ),
            })),
            // compra avulsa não é de grupo nenhum: tem o recorte dela
            ...(evento?.products?.length
              ? [
                  {
                    valor: ABA_COMPRAS_DE_PRODUTOS,
                    nome: 'Produtos avulsos',
                    conta: pagamentos(
                      todos.filter((p) => p.purchaseType === 'PRODUCTS').length
                    ),
                  },
                ]
              : []),
          ]}
          valor={recorte}
          onChange={setRecorte}
        />
      )}

      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={onBusca}
          exemplo="Nome, CPF ou e-mail"
          rotulo="Buscar pagamento"
          noFim={botaoDoQr}
        />
        {/* cada clique fala com o gateway uma vez por cobrança pendente: a
            rota só aceita o dev, e quem administra espera a rotina */}
        {isDev && evento?.church?.chargesOnline && (
          <Tooltip title="Pergunta ao gateway o que aconteceu com as cobranças pendentes deste evento">
            <span>
              <BotaoDaBarra
                variant="outlined"
                onClick={() => conferir({ eventId })}
                disabled={conferindo}
                startIcon={
                  conferindo ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <Sync />
                  )
                }
              >
                Conferir no gateway
              </BotaoDaBarra>
            </span>
          </Tooltip>
        )}
        <BotaoDaBarra
          variant="outlined"
          startIcon={<LocalOfferOutlined />}
          onClick={() => setVouchers(true)}
        >
          Vouchers
        </BotaoDaBarra>
        <BotaoDaBarra
          variant="outlined"
          startIcon={<Download />}
          disabled={isLoading}
          onClick={() => grade.current.exportDataAsCsv({ allColumns: true })}
        >
          Exportar
        </BotaoDaBarra>
      </LinhaDeAcoes>

      <TabelaDoPainel
        apiRef={grade}
        rows={linhas}
        columns={colunas}
        loading={isLoading}
        titulo={
          isLoading
            ? 'Buscando pagamentos…'
            : recorte === TODOS
              ? `${quantos} ${quantos === 1 ? 'pessoa' : 'pessoas'}`
              : pagamentos(quantos)
        }
        apoio={recorte === TODOS && 'Inscrição e compras avulsas somadas'}
        esqueleto={[
          { figura: [32, 32], texto: 2 },
          { texto: 1 },
          { largura: 178, texto: 2 },
          { largura: 176, selos: 1 },
          { largura: 132, texto: 1 },
          { largura: 60, botoes: 1 },
        ]}
        vazio={
          busca ? (
            <EstadoVazio solto titulo="Nenhum pagamento encontrado">
              Confira o nome, o CPF ou o e-mail.
            </EstadoVazio>
          ) : (
            <EstadoVazio solto titulo="Nenhum pagamento ainda">
              O que for cobrado neste evento aparece aqui.
            </EstadoVazio>
          )
        }
        ocultas={['email', 'receivedFrom', 'provider']}
        ocultasNaMedia={['itens']}
        ocultasNoCelular={['method', 'status']}
      />

      <Menu anchorEl={ancora} open={!!ancora} onClose={() => setAncora(null)}>
        <MenuItem onClick={() => abrir('editar')}>
          <ListItemIcon>
            <Edit fontSize="small" />
          </ListItemIcon>
          <ListItemText>Editar pagamento</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => abrir('historico')}>
          <ListItemIcon>
            <History fontSize="small" />
          </ListItemIcon>
          <ListItemText>Ver histórico</ListItemText>
        </MenuItem>
        {aConferir && <Divider />}
        {aConferir && (
          <MenuItem
            onClick={() => {
              setAncora(null);
              revisar({ paymentId: aConferir.id, approved: true });
            }}
          >
            <ListItemIcon>
              <CheckCircleOutline fontSize="small" color="success" />
            </ListItemIcon>
            <ListItemText>Aprovar comprovante</ListItemText>
          </MenuItem>
        )}
        {aConferir && (
          <MenuItem
            onClick={() => {
              setAncora(null);
              setRecusando(aConferir);
            }}
          >
            <ListItemIcon>
              <DoNotDisturbOn fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText>Recusar comprovante</ListItemText>
          </MenuItem>
        )}
        <Divider />
        <MenuItem disabled>
          <ListItemIcon>
            <Reply fontSize="small" />
          </ListItemIcon>
          <ListItemText>Estornar</ListItemText>
        </MenuItem>
      </Menu>

      <ModalPayment
        open={janela === 'editar'}
        handleClose={() => setJanela(null)}
        payment={aberto}
        pagamentos={daLinha}
        onTrocarPagamento={setAberto}
      />
      <ModalPaymentHistory
        open={janela === 'historico'}
        handleClose={() => setJanela(null)}
        payment={aberto}
        eventId={eventId}
        pagamentos={daLinha}
        onTrocarPagamento={setAberto}
      />
      <ModalVouchers
        open={vouchers}
        eventId={eventId}
        onClose={() => setVouchers(false)}
      />
      <ConfirmModal
        open={!!recusando}
        onClose={() => setRecusando(null)}
        title="Recusar o comprovante?"
        message="A inscrição paga por ele é desfeita e a vaga fica livre. A pessoa pode se inscrever de novo."
        confirmLabel="Recusar"
        cancelLabel="Voltar"
        perigo
        onConfirm={() => {
          if (recusando) revisar({ paymentId: recusando.id, approved: false });
          setRecusando(null);
        }}
      />
    </>
  );
}

export { AbaTesouraria };
