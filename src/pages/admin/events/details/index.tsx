import { Header } from '../../../../components/header';
import { BotaoDaBarra } from '../../../../components/botaoDaBarra';
import { useGetPayments } from '../../../../features/admin/events/api/getPayments';
import {
  filtrarPedidos,
  pedidosDeProdutos,
  relatorioComComprador,
  relatorioParaPedido,
} from '../../../../features/admin/events/products';
import { buildFileName } from '../../../../features/admin/events/components/exportUsers/exportFile';
import { PdfDoEvento } from '../../../../features/admin/events/pdfDoEvento';
import { getStoredUser } from '../../../../auth/session';
import { formatDate, formatDateTime } from '../../../../utils';
import { PageStyle } from '../../../../components/pageStyle';
import {
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Paper,
  InputAdornment,
  Chip,
  LinearProgress,
  ListItemText,
  Menu,
  MenuItem,
  IconButton,
  Tooltip,
} from '@mui/material';

import { useNavigate, useParams } from 'react-router-dom';
import { ListTeams } from '../../../../features/admin/events/components/listTeams';
import { ListBedRooms } from '../../../../features/admin/events/components/listBedRooms';
import { ListTransports } from '../../../../features/admin/events/components/listTransports';
import { ModalTransport } from '../../../../features/admin/events/components/modalTransport';
import {
  ModuloDoEvento,
  moduloAtivo,
  quadranteAtivo,
} from '../../../../features/admin/events/eventModules';
import { ModalBedRoom } from '../../../../features/admin/events/components/modalBedRoom';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from 'react-query';
import { ModalTeam } from '../../../../features/admin/events/components/modalTeam';
import { ListUsers } from '../../../../features/admin/events/components/listUsers';
import FileSaver from 'file-saver';
import { pdf } from '@react-pdf/renderer';
import {
  EventDetails,
  filterUsers,
  Team,
} from '../../../../features/admin/events/types';
import { useGetTeams } from '../../../../features/admin/events/api/getTeams';
import { useGetBedrooms } from '../../../../features/admin/events/api/getBedrooms';
import PdfBedRooms from '../../../../components/pdfRooms';
import {
  fetchEventWithImages,
  useGetEvents,
} from '../../../../features/admin/events/api/getEvents';
import { ModalAddUserOnEvent } from '../../../../features/admin/events/components/modalAddUser';
import {
  BadgeOutlined,
  BedOutlined,
  Download,
  EmailOutlined,
  ExpandMore,
  CalendarMonthOutlined,
  EditOutlined,
  FilterAltOutlined,
  DirectionsBusOutlined,
  WorkspacePremiumOutlined,
  GroupsOutlined,
  HourglassEmptyOutlined,
  HowToReg,
  LocalOfferOutlined,
  PaymentsOutlined,
  People,
  PeopleOutlined,
  QrCode2Outlined,
  QrCodeScannerOutlined,
  Search,
  ShoppingBagOutlined,
  Sync,
  ViewModuleOutlined,
} from '@mui/icons-material';
import {
  gridFilteredSortedRowIdsSelector,
  selectedGridRowsSelector,
  useGridApiRef,
} from '@mui/x-data-grid';
import { ModalExportUsers } from '../../../../features/admin/events/components/exportUsers/modalExportUsers';
import { ModalGeneratePdf } from '../../../../features/admin/events/components/pdfGenerator/modalGeneratePdf';
import { PdfDocType } from '../../../../features/admin/events/components/pdfGenerator/types';
import { ExportFormat } from '../../../../features/admin/events/components/exportUsers/types';
import { useGetUsers } from '../../../../features/admin/events/api/getUsers';
import { usePostReconcilePayments } from '../../../../features/admin/events/api/postReconcilePayments';
import { CardsProductOrders } from '../../../../features/admin/events/components/cardsProductOrders';
import { useRole } from '../../../../hooks/useRole';
import FilterModal from '../../../../features/admin/events/components/filtersUserModal';
import {
  FILTROS_VAZIOS,
  quantosFiltros,
} from '../../../../features/admin/events/utils/filtroDeInscritos';
import PdfTeams from '../../../../components/pdfTeams';

import ModalQrCode from '../../../../features/admin/events/components/modalQrCode';
import { QrScannerModal } from '../../../../components/qrScanner';
import { parseBadgeCode } from '../../../../utils/qrcode';
import {
  barraLarguraCheiaNoCelularSx,
  superficieSx,
} from '../../../../components/listPageStyles';
import { NavTabs } from '../../../../components/navTabs';
import { ListaDePresenca } from '../../../../features/admin/events/components/listaDePresenca';
import { PaymentResponse, User } from '../../../../types/user';
import { ListUsersWaitList } from '../../../../features/admin/events/components/listUsersWaitList';
import { ListPayments } from '../../../../features/admin/events/components/listPayments';
import { EstornosManuais } from '../../../../features/admin/events/components/estornosManuais';
import { ModalVouchers } from '../../../../features/admin/events/components/modalVouchers';
import { ListProductOrders } from '../../../../features/admin/events/components/listProductOrders';
import {
  PAYMENT_STATUS,
  statusPaymentOptions,
} from '../../../../features/admin/events/constants';
import {
  BotaoEsconderValores,
  CardsPayments,
  useValoresEscondidos,
} from '../../../../features/admin/events/components/cardsPayments';
import { CardsRegistrations } from '../../../../features/admin/events/components/cardsRegistrations';
import { toast } from 'react-toastify';
import { useEventRole } from '../../../../hooks/useEventRole';
import { TESOURARIA_EVENT_TABS } from '../../../../constants/roles';
import { propsDeSelectDeFiltro } from '../../../../components/filtroDeLista';

/**
 * Ícones em `small` (20px), o mesmo tamanho dos cards de status: em tamanho
 * cheio eles esticavam a pílula e a régua ficava mais alta que as outras do
 * sistema.
 */
const EVENT_TABS = [
  {
    label: 'Inscritos',
    value: 'usuarios',
    icon: <PeopleOutlined fontSize="small" />,
  },
  {
    label: 'Lista de Espera',
    value: 'lista-espera',
    icon: <HourglassEmptyOutlined fontSize="small" />,
  },
  {
    label: 'Tesouraria',
    value: 'pagamentos',
    icon: <PaymentsOutlined fontSize="small" />,
  },
  {
    label: 'Pedidos de Produtos',
    value: 'produtos',
    icon: <ShoppingBagOutlined fontSize="small" />,
  },
  {
    label: 'Quartos',
    value: 'quartos',
    icon: <BedOutlined fontSize="small" />,
  },
  {
    label: 'Equipes',
    value: 'equipes',
    icon: <GroupsOutlined fontSize="small" />,
  },
  {
    label: 'Transporte',
    value: 'transporte',
    icon: <DirectionsBusOutlined fontSize="small" />,
  },
  {
    label: 'Presença e certificados',
    value: 'certificados',
    icon: <WorkspacePremiumOutlined fontSize="small" />,
  },
];

/** Abas que só existem quando o módulo correspondente está ligado no evento */
const ABA_DO_MODULO: Record<string, ModuloDoEvento> = {
  quartos: 'bedrooms',
  equipes: 'teams',
  transporte: 'transport',
};

function Details() {
  const { id, subPage } = useParams();
  const navigate = useNavigate();
  const apiRefUsers = useGridApiRef();
  const [openModalBedRoom, setOpenModalBedRoom] = useState(false);
  const [openModalTeam, setOpenModalTeam] = useState(false);
  const [searchBedroom, setSearchBedroom] = useState('');
  const [openModalTransport, setOpenModalTransport] = useState(false);
  const [searchTransport, setSearchTransport] = useState('');
  const [searchTeam, setSearchTeam] = useState('');
  const [searchUser, setSearchUser] = useState('');
  const { isDev } = useRole();
  const { mutate: reconciliar, isLoading: reconciliando } =
    usePostReconcilePayments();
  const [pageValue, setPageValue] = useState(subPage || 'usuarios');
  const [valoresEscondidos, setValoresEscondidos] = useValoresEscondidos();
  const [openModalAddUser, setOpenModalAddUser] = useState(false);
  const [openModalFilter, setOpenModalFilter] = useState(false);
  const [loadingPdfTeams, setLoadingPdfTeams] = useState(false);
  const [loadingPdfRooms, setLoadingPdfRooms] = useState(false);
  const [filtersUsers, setFiltersUsers] = useState<filterUsers>(FILTROS_VAZIOS);
  const filtersUsersSelected = quantosFiltros(filtersUsers);
  const { id: eventId = '' } = useParams();
  // exportação e PDFs: escolha do dropdown + fotografia da grade no clique
  const [anchorElExport, setAnchorElExport] = useState<null | HTMLElement>(
    null
  );
  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);
  const [pdfType, setPdfType] = useState<PdfDocType | null>(null);
  const [gridFilteredUsers, setGridFilteredUsers] = useState<User[]>([]);
  const [gridSelectedUsers, setGridSelectedUsers] = useState<User[]>([]);
  // filtros da aba Produtos; vazio é "todos"
  const [produtoFiltro, setProdutoFiltro] = useState('');
  const [statusProdutoFiltro, setStatusProdutoFiltro] = useState('');
  const [openModalQrCode, setOpenModalQrCode] = useState(false);
  const [openQrScanner, setOpenQrScanner] = useState(false);
  const [openVouchers, setOpenVouchers] = useState(false);

  const handleCloseModalQrCode = () => setOpenModalQrCode(false);
  const { data: eventData, isLoading: loadingEventDetails } = useGetEvents(
    {
      eventId: eventId,
      painel: true,
    },
    {
      enabled: !!eventId,
    }
  );
  const event = eventData as EventDetails;
  /**
   * O perfil desta pessoa na igreja *deste* evento. Um admin de uma igreja
   * pode ser tesouraria em outra: usar o perfil efetivo aqui abriria as abas
   * de admin num evento onde a API só a reconhece como tesouraria.
   */
  const { isAdminDoEvento, isTesoureiroDoEvento, resolvido } = useEventRole(
    event?.churchId,
    eventId
  );

  /**
   * "Conferir no gateway" só faz sentido com cobrança online de pé: módulo de
   * cobrança ligado na igreja e gateway ativo. É o `chargesOnline` que o
   * servidor já manda junto do evento (`igrejaCobraOnline`) — sem consulta a
   * mais. Sem isso não há cobrança para conferir, e o botão só confundiria.
   */
  const temGatewayAtivo = !!event?.church?.chargesOnline;

  // quartos e equipes são carregados aqui só para os PDFs dessas abas.
  // Quem não administra esta igreja não tem acesso a esses endpoints: sem o
  // `enabled` a página dispararia as duas queries no mount e a pessoa veria
  // vários toasts de 403 sem ter clicado em nada.
  const { data: teamsData = [], isLoading: loadingTeams } = useGetTeams(
    {
      eventId,
    },
    {
      enabled: !!eventId && isAdminDoEvento,
    }
  );
  const teams = teamsData as unknown as Team[];
  const { data: bedroomsData = [], isLoading: loadingBedrooms } =
    useGetBedrooms(
      {
        eventId: eventId,
      },
      {
        enabled: !!eventId && isAdminDoEvento,
      }
    );
  // os inscritos são da aba Inscritos: o tesoureiro(a) do evento não a vê, e
  // a API recusaria
  const { data: usersData, isLoading: loadingUsers } = useGetUsers(
    {
      eventId: eventId,
    },
    {
      enabled: !!eventId && resolvido && !isTesoureiroDoEvento,
    }
  );
  const users = usersData as User[];
  const queryClient = useQueryClient();

  /**
   * Evento com logo e capa em base64, para os PDFs — o `@react-pdf/renderer`
   * não busca imagem remota, precisa delas embutidas.
   *
   * Buscado só na hora de gerar, nunca na abertura da tela: embutir as imagens
   * obriga o servidor a baixá-las do Firebase Storage e custa ~1,5s na resposta.
   * Aqui esse custo cai dentro do loading do próprio gerador, e só para quem
   * realmente pediu um PDF.
   */
  async function carregarEventoParaPdf(): Promise<EventDetails> {
    if (!eventId) return event;

    try {
      const comImagens = await fetchEventWithImages(queryClient, eventId);

      return (comImagens as EventDetails) || event;
    } catch {
      // sem as imagens o PDF ainda sai, só que sem logo e capa
      return event;
    }
  }

  /**
   * Bipagem do QR do crachá: o código traz o id do inscrito, que vai para o
   * mesmo campo de busca que o operador digita — a grade filtra por ele e sobra
   * exatamente uma linha.
   *
   * Quem confere se a inscrição pertence a este evento é a própria lista: id de
   * outro evento não aparece nela e cai no aviso.
   */
  const handleQrRead = (raw: string) => {
    // fecha em qualquer leitura, inclusive na recusada: o leitor trava no
    // primeiro código lido e reabrir é um toque
    setOpenQrScanner(false);

    const userId = parseBadgeCode(raw);
    if (!userId) {
      toast.error('QR Code não reconhecido.');
      return;
    }

    setSearchUser(userId);

    const inscrito = users?.find((user) => user.id === userId);
    if (inscrito) {
      toast.success(`${inscrito.fullName} encontrado.`);
    } else {
      toast.warning('Crachá lido, mas essa inscrição não está nesta lista.');
    }
  };

  /** Adorno do campo de busca: bipar sai de dentro da própria busca */
  const qrSearchAdornment = (
    <InputAdornment position="end">
      <Tooltip title="Buscar pelo QR Code do crachá">
        <IconButton
          size="small"
          edge="end"
          onClick={() => setOpenQrScanner(true)}
        >
          <QrCodeScannerOutlined />
        </IconButton>
      </Tooltip>
    </InputAdornment>
  );

  const styles = {
    boxFilterAndPdf: {
      display: 'flex',
      // flexDirection: { xs: 'column', sm: 'row' },
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      width: '100%',
      gap: 2,
      // sem `mt`: quem separa o bloco das abas é o `Stack` da aba, e aqui o
      // espaçamento já vem do `gap` dele — somados, davam vão dobrado
      p: 2,
      ...superficieSx,
      // no celular, busca, selects e botões ocupam a linha inteira
      ...barraLarguraCheiaNoCelularSx,
    },
    // no celular os botões viram só ícone (`BotaoDaBarra`) e ficam numa
    // linha só, ocupando a largura toda; antes cada um ocupava uma linha
    stackButtons: {
      flexDirection: 'row',
      flexWrap: { xs: 'nowrap', sm: 'wrap' },
      alignItems: 'center',
      width: { xs: '100%', sm: 'fit-content' },
      gap: { xs: 1, sm: 2 },
      // no celular dividem a linha inteira: cada um cresce a partir do
      // próprio tamanho, então o "Adicionar ..." (com texto) fica mais largo
      // que os de ícone
      '& > *': { flexGrow: { xs: 1, sm: 0 } },
      // botão embrulhado (contador do Filtros, dica do gateway, barra de
      // carregamento do PDF) ocupa a largura do embrulho, que é quem cresce
      '& > :not(.MuiButton-root) > .MuiButton-root': {
        width: { xs: '100%', sm: 'auto' },
      },
    },
    textField: {
      width: { xs: '100%', sm: '350px' },
    },
    selectFiltro: {
      width: { xs: '100%', sm: 210 },
    },
  };

  async function generatePdfRooms() {
    setLoadingPdfRooms(true);
    const eventoComImagens = await carregarEventoParaPdf();
    setTimeout(async () => {
      let blob;

      blob = await pdf(
        <PdfBedRooms data={bedroomsData} event={eventoComImagens} />
      ).toBlob();
      FileSaver.saveAs(blob, 'quartos.pdf');

      setLoadingPdfRooms(false);
    }, 50);
  }
  async function generatePDFTeams() {
    if (!teams?.length) {
      toast.error(
        'Não é possível gerar o PDF: este evento ainda não possui equipes cadastradas.'
      );
      return;
    }

    setLoadingPdfTeams(true);
    const eventoComImagens = await carregarEventoParaPdf();
    const orderUsersByRoleTeam = teams?.map((team) => ({
      ...team,
      usersLeaders:
        team.users?.filter((user) => user.roleTeam === 'LEADER') || [],
      usersMembers:
        team.users?.filter((user) => user.roleTeam === 'MEMBER') || [],
      event: eventoComImagens, // Add the event property
      note: team.note || '', // Add the note property, default to empty string if undefined
    }));

    setTimeout(async () => {
      let blob;

      blob = await pdf(
        <PdfTeams data={orderUsersByRoleTeam} event={eventoComImagens} />
      ).toBlob();
      FileSaver.saveAs(blob, 'equipes.pdf');

      setLoadingPdfTeams(false);
    }, 50);
  }

  const handleChange = (newValue: string) => {
    setPageValue(newValue);
    navigate(`/admin/eventos/${id}/detalhes/${newValue}`);
  };

  /**
   * Só quem administra a igreja deste evento vê as cinco abas. As outras — o
   * tesouraria, e o intervalo em que o evento ainda está carregando — ficam em
   * Inscritos e Pagamentos: começar pelo conjunto menor e abrir depois nunca
   * chega a oferecer uma aba que a API vai recusar.
   */
  const visibleTabs = useMemo(() => {
    // o tesoureiro(a) do evento vê só a aba Tesouraria
    const porPerfil = isAdminDoEvento
      ? EVENT_TABS
      : isTesoureiroDoEvento
        ? EVENT_TABS.filter((tab) => tab.value === 'pagamentos')
        : EVENT_TABS.filter((tab) => TESOURARIA_EVENT_TABS.includes(tab.value));

    /**
     * Módulo desligado tira a aba do ar. Evento sem a chave `modules` — todos
     * os que existem hoje — continua com as três, porque ausente é ligado.
     */
    return porPerfil.filter((tab) => {
      const modulo = ABA_DO_MODULO[tab.value];
      return !modulo || moduloAtivo(event?.data, modulo);
    });
  }, [isAdminDoEvento, isTesoureiroDoEvento, event?.data]);

  // acesso direto pela URL a uma aba bloqueada volta para a primeira liberada.
  // Só depois do evento chegar: antes disso todo mundo parece tesouraria, e um
  // link direto para Quartos seria jogado fora antes de dar tempo de decidir
  useEffect(() => {
    if (!resolvido) return;

    if (!visibleTabs.some((tab) => tab.value === pageValue)) {
      const fallback = visibleTabs[0].value;
      setPageValue(fallback);
      navigate(`/admin/eventos/${id}/detalhes/${fallback}`, { replace: true });
    }
  }, [resolvido, visibleTabs, pageValue, id, navigate]);
  /**
   * Lê da grade o que o usuário vê e o que marcou. `gridFilteredSortedRowIds`
   * já reflete busca, filtros e aba de grupo; `selectedGridRows` traz as linhas
   * marcadas no checkbox.
   */
  const readGridSelection = () => {
    const api = apiRefUsers.current;
    if (!api) return { filtered: [], selected: [] };

    const filtered = gridFilteredSortedRowIdsSelector(apiRefUsers)
      .map((rowId) => api.getRow(rowId) as User)
      .filter(Boolean);
    const selected = Array.from(
      selectedGridRowsSelector(apiRefUsers).values()
    ) as User[];

    return { filtered, selected };
  };

  /** Aba de pagamentos: outro conjunto de dados, segue no CSV nativo da grade */
  const handleExportPayments = () => {
    apiRefUsers.current?.exportDataAsCsv();
  };

  /**
   * Aba Produtos: dois PDFs a partir das compras que os filtros deixam
   * na tela — com comprador (uma linha por item) ou para pedido (produto,
   * variação e quantidade somada, para o fornecedor). Os pagamentos já estão
   * no cache da tabela: a mesma consulta, sem chamada nova.
   */
  const [anchorElExportProdutos, setAnchorElExportProdutos] =
    useState<null | HTMLElement>(null);
  const { data: pagamentosDoEvento } = useGetPayments(
    { eventId },
    { enabled: !!eventId && pageValue === 'produtos' }
  );

  const exportarPedidos = async (tipo: 'comprador' | 'pedido') => {
    setAnchorElExportProdutos(null);
    const pedidos = filtrarPedidos(
      pedidosDeProdutos(pagamentosDoEvento as PaymentResponse[]),
      {
        search: searchUser,
        produtoId: produtoFiltro,
        status: statusProdutoFiltro,
      }
    );

    if (!pedidos.length) {
      toast.info('Nenhuma compra com os filtros atuais para exportar.');
      return;
    }

    const produto = produtoFiltro || undefined;
    const { colunas, linhas } =
      tipo === 'comprador'
        ? relatorioComComprador(pedidos, produto, PAYMENT_STATUS)
        : relatorioParaPedido(pedidos, produto);

    // o que valeu na hora de exportar: quem abre o arquivo depois precisa
    // saber que ele não é "tudo", e sim o recorte da tela
    const filtros = [
      produto &&
        `Produto: ${
          event?.products?.find((item) => item.id === produto)?.name ?? '—'
        }`,
      statusProdutoFiltro &&
        `Pagamento: ${PAYMENT_STATUS(statusProdutoFiltro as any)}`,
      searchUser.trim() && `Busca: "${searchUser.trim()}"`,
    ].filter(Boolean);
    const quem = getStoredUser()?.fullName;

    const comprador = tipo === 'comprador';
    // a logo do evento vem só na consulta com imagens, a mesma dos crachás
    const eventoComImagens = await carregarEventoParaPdf();

    try {
      const blob = await pdf(
        <PdfDoEvento
          titulo={
            comprador
              ? 'Pedidos de produtos · com comprador'
              : 'Pedido de produtos · para o fornecedor'
          }
          evento={{
            nome: event?.name ?? 'Evento',
            igreja: event?.church?.name,
            periodo: event
              ? [event.startDate, event.endDate]
                  .map((data) => formatDate(data))
                  .filter((data, i, datas) => i === 0 || data !== datas[0])
                  .join(' a ')
              : undefined,
          }}
          capa={eventoComImagens?.data?.coverBase64}
          logo={eventoComImagens?.data?.logoBase64}
          cores={event?.data?.colors}
          detalhes={[
            `Filtros: ${filtros.length ? filtros.join('  ·  ') : 'nenhum'}`,
            `Exportado em ${formatDateTime(new Date())}${
              quem ? ` por ${quem}` : ''
            }`,
          ]}
          colunas={colunas}
          linhas={linhas}
          // nove colunas não cabem em pé
          orientacao={comprador ? 'landscape' : 'portrait'}
          rodape={
            comprador
              ? `${pedidos.length} ${pedidos.length === 1 ? 'compra' : 'compras'}`
              : 'Quantidades somadas de todas as compras listadas'
          }
        />
      ).toBlob();

      FileSaver.saveAs(
        blob,
        buildFileName(
          event?.name ?? '',
          'pdf',
          comprador ? 'pedidos-com-comprador' : 'pedido-de-produtos'
        )
      );
    } catch {
      toast.error('Não foi possível gerar o PDF.');
    }
  };

  const handleOpenExport = (format: ExportFormat) => {
    const { filtered, selected } = readGridSelection();
    setGridFilteredUsers(filtered);
    setGridSelectedUsers(selected);
    setExportFormat(format);
    setAnchorElExport(null);
  };

  /** Crachás e envelopes: a mesma fotografia da grade, escolhas no modal */
  const handleOpenPdf = (type: PdfDocType) => {
    const { filtered, selected } = readGridSelection();
    setGridFilteredUsers(filtered);
    setGridSelectedUsers(selected);
    setPdfType(type);
  };
  // const handlePrint = ({ apiRef, columns }) => {
  //     // Obter TODAS as linhas diretamente do estado do grid
  //     const allRows = apiRef.current.getSortedRows();

  //     // Mapear as colunas e linhas corretamente
  //     const pdfColumns = columns.map((col) => col.headerName);
  //     const pdfRows = allRows.map((row) =>
  //       columns.map((col) => row[col.field])
  //     );

  //     // Criar PDF
  //     const doc = new jsPDF();

  //     autoTable(doc, {
  //       head: [pdfColumns],
  //       body: pdfRows,
  //       styles: {
  //         fontSize: 8,
  //         cellPadding: 2,
  //       },
  //       theme: "grid",
  //       headStyles: {
  //         fillColor: theme.palette.easyLog.primary,
  //       },
  //       alternateRowStyles: {
  //         fillColor: [240, 240, 240], // cor de fundo das linhas alternadas
  //       },
  //       margin: { top: 25, bottom: 25 },
  //       willDrawPage: (data) => {
  //         doc.addImage(
  //           LogoEasyLogSVG,
  //           "PNG",
  //           data.settings.margin.right,
  //           data.settings.margin.top - 12,
  //           36,
  //           8
  //         );
  //       },
  //       didDrawPage: (data) => {
  //         const pageHeight = doc.internal.pageSize.height;
  //         const marginRight = doc.internal.pageSize.width - 14;
  //         const marginLeft = data.settings.margin.left;

  //         doc.setDrawColor(0, 0, 0); // Cor da linha (preto)
  //         doc.setLineWidth(0.1); // Largura da linha
  //         doc.line(marginLeft, pageHeight - 15, marginRight, pageHeight - 15); // Linha horizontal
  //         // Exibe o número da página atual no rodapé
  //         doc.setFontSize(8);

  //         doc.text(`${data.pageNumber}`, marginRight - 3, pageHeight - 10);
  //         doc.text(
  //           `Made by EasyLogs - MW Solucoes LTDA. Emitido em ${new Date().toLocaleString()}`,
  //           marginLeft + 1,
  //           pageHeight - 10
  //         );
  //       },
  //     });

  //     // Salvar o PDF
  //     doc.save("todas-linhas.pdf");
  //   };

  return (
    // menos respiro no topo: cabeçalho e abas sobem, e a tabela ganha altura
    <PageStyle sx={{ pt: 2 }}>
      <Header
        title={event?.name}
        // compacto: o cabeçalho fica em cima de todas as abas, e cada pixel
        // dele sai da tabela
        compacto
        description={
          event ? (
            <Stack direction="row" alignItems="center" gap={0.5}>
              <CalendarMonthOutlined sx={{ fontSize: 14 }} />
              {[event.startDate, event.endDate]
                .map((data) =>
                  new Date(data).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: '2-digit',
                  })
                )
                .join(' – ')}
            </Stack>
          ) : null
        }
        buttonBack
        pageBack="/admin/eventos"
        // a mesma regra do "Editar" da lista de eventos: admin da igreja,
        // admin deste evento ou super admin
        aoLadoDoTitulo={
          isAdminDoEvento && (
            <Tooltip title="Editar evento">
              <IconButton
                size="small"
                aria-label="Editar evento"
                onClick={() => navigate(`/admin/eventos/${eventId}/editar`)}
                sx={{ color: 'text.secondary', p: 0.5 }}
              >
                <EditOutlined sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )
        }
      />

      {/* sem `mb`: o Paper de filtros logo abaixo já traz `mt: 2`. O check-in
          divide a linha com as abas, alinhado a elas: é a ação da tela
          inteira, operada em tela cheia, fora das abas de detalhe. No celular
          desce para baixo das abas. */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-end', sm: 'center' }}
        gap={1.5}
      >
        <NavTabs
          value={pageValue}
          onChange={handleChange}
          options={visibleTabs}
          sx={{
            minWidth: 0,
            alignSelf: { xs: 'stretch', sm: 'auto' },
            // empurra as ações para a direita
            mr: { sm: 'auto' },
          }}
        />
        {/* não encolhe: no aperto quem cede são as abas, que rolam */}
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ flexShrink: 0 }}
        >
          {pageValue === 'pagamentos' && (
            <BotaoEsconderValores
              escondidos={valoresEscondidos}
              onAlternar={() => setValoresEscondidos((atual) => !atual)}
            />
          )}
          {isAdminDoEvento && (
            <Button
              variant="contained"
              startIcon={<HowToReg />}
              sx={{ flexShrink: 0 }}
              onClick={() => navigate(`/admin/eventos/${id}/checkin`)}
            >
              Abrir check-in
            </Button>
          )}
        </Stack>
      </Stack>

      {pageValue === 'usuarios' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          {/* acima da busca: o resumo é do evento inteiro, e não do que a
              busca deixou na tela */}
          <CardsRegistrations
            event={event}
            users={users}
            isLoading={loadingEventDetails || loadingUsers}
          />

          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar usuário por nome ou CPF"
              variant="outlined"
              size="small"
              value={searchUser}
              sx={styles.textField}
              onChange={(e) => setSearchUser(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
                endAdornment: qrSearchAdornment,
              }}
            />
            {/* <Typography color="#000">Usuários</Typography> */}
            <Stack sx={styles.stackButtons}>
              <Stack sx={{ position: 'relative' }}>
                <BotaoDaBarra
                  variant="outlined"
                  onClick={() => setOpenModalFilter(true)}
                  startIcon={<FilterAltOutlined />}
                >
                  Filtros
                </BotaoDaBarra>
                {filtersUsersSelected > 0 && (
                  <Chip
                    label={filtersUsersSelected}
                    size="small"
                    color="primary"
                    sx={{
                      p: 0,
                      position: 'absolute',
                      top: -7,
                      right: -7,
                    }}
                  />
                )}
              </Stack>
              <BotaoDaBarra
                variant="outlined"
                onClick={(e) => setAnchorElExport(e.currentTarget)}
                startIcon={<Download />}
                endIcon={<ExpandMore />}
              >
                Exportar
              </BotaoDaBarra>
              <BotaoDaBarra
                variant="outlined"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleOpenPdf('envelope');
                }}
                startIcon={<EmailOutlined />}
                disabled={loadingEventDetails || loadingUsers}
              >
                PDF Envelopes
              </BotaoDaBarra>
              <BotaoDaBarra
                variant="outlined"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleOpenPdf('badge');
                }}
                disabled={loadingEventDetails || loadingUsers}
                startIcon={<BadgeOutlined />}
              >
                PDF Crachás
              </BotaoDaBarra>
              {/* <Button
                variant="contained"
                onClick={() => setOpenModalAddUser(true)}
              >
                Adicionar usuário
              </Button> */}
            </Stack>
          </Paper>

          {/* grupos e grade vêm de queries diferentes: só monta com as duas
              prontas, senão uma aparece antes da outra */}
          {loadingEventDetails || loadingUsers ? (
            <LinearProgress />
          ) : (
            <ListUsers
              apiRef={apiRefUsers}
              search={searchUser}
              filters={filtersUsers}
              event={event}
            />
          )}
        </Stack>
      )}
      {pageValue === 'lista-espera' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar usuário por nome ou CPF"
              variant="outlined"
              size="small"
              value={searchUser}
              sx={styles.textField}
              onChange={(e) => setSearchUser(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
          </Paper>

          <ListUsersWaitList
            apiRef={apiRefUsers}
            search={searchUser}
            event={event}
          />
        </Stack>
      )}
      {pageValue === 'pagamentos' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <CardsPayments eventId={eventId} escondidos={valoresEscondidos} />

          {/* inscrição só com pagamento: pagou e não coube */}
          <EstornosManuais eventId={eventId} />

          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar usuário por nome ou CPF"
              variant="outlined"
              size="small"
              value={searchUser}
              sx={styles.textField}
              onChange={(e) => setSearchUser(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
                endAdornment: qrSearchAdornment,
              }}
            />
            {/* <Typography color="#000">Usuários</Typography> */}
            <Stack sx={styles.stackButtons}>
              {/*
                Para o retorno que se perdeu: o inscrito pagou, o gateway não
                avisou, e a cobrança continua pendente na tela. A rotina que
                roda sozinha de três em três horas resolveria — este botão é
                para não esperar por ela.

                Só para o dev, e a rota recusa o resto: cada clique fala com o
                gateway uma vez por cobrança pendente, e numa fila grande isso
                vira uma rajada de chamadas na conta da igreja. Quem administra
                espera o relógio ou lança a baixa manual.
              */}
              {isDev && temGatewayAtivo && (
                <Tooltip title="Pergunta ao gateway o que aconteceu com as cobranças pendentes deste evento">
                  <span>
                    <BotaoDaBarra
                      variant="outlined"
                      onClick={() => reconciliar({ eventId })}
                      disabled={reconciliando}
                      startIcon={
                        reconciliando ? (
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
                onClick={() => setOpenVouchers(true)}
                startIcon={<LocalOfferOutlined />}
              >
                Gerar voucher
              </BotaoDaBarra>

              <BotaoDaBarra
                variant="outlined"
                onClick={handleExportPayments}
                startIcon={<Download />}
              >
                Exportar
              </BotaoDaBarra>
            </Stack>
          </Paper>

          <ListPayments
            apiRef={apiRefUsers}
            search={searchUser}
            event={event}
          />
        </Stack>
      )}

      {pageValue === 'produtos' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <CardsProductOrders
            eventId={eventId}
            products={event?.products}
            produtoId={produtoFiltro}
            onSelecionarProduto={setProdutoFiltro}
          />

          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar por nome, CPF ou produto"
              variant="outlined"
              size="small"
              value={searchUser}
              sx={styles.textField}
              onChange={(e) => setSearchUser(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />

            <Stack sx={styles.stackButtons}>
              <TextField
                select
                {...propsDeSelectDeFiltro}
                size="small"
                label="Produto"
                value={produtoFiltro}
                sx={styles.selectFiltro}
                onChange={(e) => setProdutoFiltro(e.target.value)}
              >
                <MenuItem value="">Todos os produtos</MenuItem>
                {(event?.products ?? []).map((produto) => (
                  <MenuItem key={produto.id} value={produto.id}>
                    {produto.name}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                {...propsDeSelectDeFiltro}
                size="small"
                label="Status do pagamento"
                value={statusProdutoFiltro}
                sx={styles.selectFiltro}
                onChange={(e) => setStatusProdutoFiltro(e.target.value)}
              >
                <MenuItem value="">Todos os status</MenuItem>
                {statusPaymentOptions.map((opcao) => (
                  <MenuItem key={opcao.value} value={opcao.value}>
                    {opcao.label}
                  </MenuItem>
                ))}
              </TextField>

              <BotaoDaBarra
                variant="outlined"
                onClick={(e) => setAnchorElExportProdutos(e.currentTarget)}
                startIcon={<Download />}
                endIcon={<ExpandMore />}
              >
                Exportar
              </BotaoDaBarra>
            </Stack>
          </Paper>

          {/* o status leva para a aba de pagamentos já procurando por quem
              comprou: o CPF é o que a busca de lá entende sem ambiguidade */}
          <ListProductOrders
            search={searchUser}
            produtoId={produtoFiltro}
            status={statusProdutoFiltro}
            products={event?.products}
            onVerPagamento={(pedido) => {
              setSearchUser(pedido.cpf || pedido.fullName || '');
              handleChange('pagamentos');
            }}
          />
        </Stack>
      )}

      {pageValue === 'quartos' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <Paper sx={styles.boxFilterAndPdf} component="div">
            <TextField
              placeholder="Pesquisar quarto"
              variant="outlined"
              size="small"
              value={searchBedroom}
              sx={styles.textField}
              onChange={(e) => setSearchBedroom(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
            {/* <Typography color="#000">Quartos</Typography> */}
            <Stack sx={styles.stackButtons}>
              <Box>
                <BotaoDaBarra
                  variant="outlined"
                  onClick={() => generatePdfRooms()}
                  startIcon={<BedOutlined />}
                  disabled={
                    loadingPdfRooms || loadingEventDetails || loadingBedrooms
                  }
                >
                  PDF quartos
                </BotaoDaBarra>

                {loadingPdfRooms && <LinearProgress />}
              </Box>
              <Button
                variant="contained"
                disabled={loadingEventDetails}
                onClick={() => setOpenModalBedRoom(true)}
              >
                Adicionar quarto
              </Button>
            </Stack>
          </Paper>

          <ListBedRooms
            search={searchBedroom}
            groupNames={(event?.groupRoles || []).map((grupo) => grupo.name)}
          />
        </Stack>
      )}

      {pageValue === 'equipes' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar equipe"
              variant="outlined"
              size="small"
              value={searchTeam}
              sx={styles.textField}
              onChange={(e) => setSearchTeam(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
            {/* <Typography color="#000">Times</Typography> */}
            <Stack sx={styles.stackButtons}>
              <Box>
                <BotaoDaBarra
                  variant="outlined"
                  onClick={() => generatePDFTeams()}
                  startIcon={<People />}
                  disabled={
                    loadingPdfTeams || loadingEventDetails || loadingTeams
                  }
                >
                  PDF Equipes
                </BotaoDaBarra>
                {loadingPdfTeams && <LinearProgress />}{' '}
              </Box>
              {/* o quadrante tem tela própria: é lá que se imprime e se baixa
                  o PDF, que agora é gerado no servidor. Desligado nas
                  configurações do evento, o botão nem aparece */}
              {quadranteAtivo(event?.data) && (
                <BotaoDaBarra
                  variant="outlined"
                  onClick={() => navigate(`/admin/eventos/${id}/quadrante`)}
                  startIcon={<ViewModuleOutlined />}
                  disabled={loadingEventDetails || loadingTeams}
                >
                  Ver Quadrante
                </BotaoDaBarra>
              )}
              <BotaoDaBarra
                variant="outlined"
                onClick={() => setOpenModalQrCode(true)}
                startIcon={<QrCode2Outlined />}
                // disabled={loadingPdf}
              >
                Gerar QR Code
              </BotaoDaBarra>
              <Button
                variant="contained"
                onClick={() => setOpenModalTeam(true)}
                disabled={loadingEventDetails || loadingTeams}
              >
                Adicionar Equipe
              </Button>
            </Stack>
          </Paper>

          <ListTeams search={searchTeam} />
        </Stack>
      )}

      {pageValue === 'transporte' && (
        <Stack gap={2} sx={{ mt: 2 }}>
          <Paper component="div" sx={styles.boxFilterAndPdf}>
            <TextField
              placeholder="Pesquisar transporte"
              variant="outlined"
              size="small"
              value={searchTransport}
              sx={styles.textField}
              onChange={(e) => setSearchTransport(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />

            <Stack sx={styles.stackButtons}>
              <Button
                variant="contained"
                disabled={loadingEventDetails}
                onClick={() => setOpenModalTransport(true)}
              >
                Adicionar transporte
              </Button>
            </Stack>
          </Paper>

          <ListTransports
            search={searchTransport}
            groupNames={(event?.groupRoles || []).map((grupo) => grupo.name)}
          />
        </Stack>
      )}

      {pageValue === 'certificados' && <ListaDePresenca eventId={id || ''} />}

      <FilterModal
        open={openModalFilter}
        filtros={filtersUsers}
        inscritos={users ?? []}
        evento={event}
        onClose={() => setOpenModalFilter(false)}
        onApply={(filters) => {
          setFiltersUsers(filters);
          setOpenModalFilter(false);
        }}
      />

      <ModalBedRoom
        open={openModalBedRoom}
        handleClose={() => setOpenModalBedRoom(false)}
        eventId={id || ''}
        groupNames={(event?.groupRoles || []).map((grupo) => grupo.name)}
      />

      <ModalTransport
        open={openModalTransport}
        handleClose={() => setOpenModalTransport(false)}
        eventId={id || ''}
        groupNames={(event?.groupRoles || []).map((grupo) => grupo.name)}
      />

      <ModalAddUserOnEvent
        open={openModalAddUser}
        handleClose={() => setOpenModalAddUser(false)}
        eventId={id || ''}
        usersAdded={users || []}
        churchId={event?.churchId}
      />

      <ModalTeam
        open={openModalTeam}
        handleClose={() => setOpenModalTeam(false)}
        eventId={id || ''}
      />

      <ModalVouchers
        open={openVouchers}
        eventId={eventId}
        onClose={() => setOpenVouchers(false)}
      />
      <ModalQrCode
        open={openModalQrCode}
        handleClose={handleCloseModalQrCode}
      />

      <QrScannerModal
        open={openQrScanner}
        onClose={() => setOpenQrScanner(false)}
        onRead={handleQrRead}
      />

      <Menu
        anchorEl={anchorElExport}
        open={Boolean(anchorElExport)}
        onClose={() => setAnchorElExport(null)}
      >
        <MenuItem onClick={() => handleOpenExport('csv')}>.csv</MenuItem>
        <MenuItem onClick={() => handleOpenExport('xlsx')}>
          .xlsx (planilha Excel)
        </MenuItem>
        <MenuItem onClick={() => handleOpenExport('pdf')}>.pdf</MenuItem>
      </Menu>

      <Menu
        anchorEl={anchorElExportProdutos}
        open={Boolean(anchorElExportProdutos)}
        onClose={() => setAnchorElExportProdutos(null)}
      >
        <MenuItem onClick={() => exportarPedidos('comprador')}>
          <ListItemText
            primary="Com comprador"
            secondary="Uma linha por item, com quem comprou"
          />
        </MenuItem>
        <MenuItem onClick={() => exportarPedidos('pedido')}>
          <ListItemText
            primary="Para pedido"
            secondary="Produto, variação e quantidade somada"
          />
        </MenuItem>
      </Menu>

      <ModalExportUsers
        open={Boolean(exportFormat)}
        format={exportFormat}
        onClose={() => setExportFormat(null)}
        event={event}
        loadEventImages={carregarEventoParaPdf}
        teams={teams}
        allUsers={users || []}
        filteredUsers={gridFilteredUsers}
        selectedUsers={gridSelectedUsers}
      />

      <ModalGeneratePdf
        open={Boolean(pdfType)}
        type={pdfType}
        onClose={() => setPdfType(null)}
        event={event}
        loadEventImages={carregarEventoParaPdf}
        teams={teams}
        allUsers={users || []}
        filteredUsers={gridFilteredUsers}
        selectedUsers={gridSelectedUsers}
      />
    </PageStyle>
  );
}

export { Details };
