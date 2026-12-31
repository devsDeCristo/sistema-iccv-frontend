import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  useTheme,
} from '@mui/material';
import { Download, ShoppingBagOutlined, Undo } from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';
import dayjs from 'dayjs';
import FileSaver from 'file-saver';
import { toast } from 'react-toastify';
import { getStoredUser } from '../../../../../auth/session';
import { BotaoDaBarra } from '../../../../../components/botaoDaBarra';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import CustomChip from '../../../../../components/customChip';
import { EstadoVazio } from '../../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { UserAvatar } from '../../../../../components/userAvatar';
import { PaymentResponse } from '../../../../../types/user';
import { formatCPF, formatDateTime } from '../../../../../utils';
import { useGetPayments } from '../../api/getPayments';
import { usePatchProductsDelivery } from '../../api/patchProductsDelivery';
import {
  PAYMENT_STATUS,
  PAYMENT_STATUS_COLOR,
  statusPaymentOptions,
} from '../../constants';
import {
  capaDoProduto,
  descreverItemDoPedido,
  filtrarPedidos,
  FiltrosDosPedidos,
  PedidoDeProduto,
  pedidosDeProdutos,
  relatorioComComprador,
  relatorioParaPedido,
  resumoDeProdutos,
} from '../../products';
import { EventDetails } from '../../types';
import { buildFileName } from '../exportUsers/exportFile';
import { DuasLinhas, LinhaDeAcoes, Pessoa } from './pecasDoPainel';
import { ReguaDeGrupos } from './reguaDeGrupos';
import { TabelaDoPainel } from './tabelaDoPainel';

type FiltrosDaAba = Omit<FiltrosDosPedidos, 'search'>;

interface AbaPedidosProps {
  evento?: EventDetails;
  eventId: string;
  busca: string;
  onBusca: (busca: string) => void;
  /** Vazio é "todos" */
  filtros: FiltrosDaAba;
  onFiltros: (filtros: FiltrosDaAba) => void;
  /** O status leva para a Tesouraria, já procurando por quem comprou */
  onVerPagamento: (pedido: PedidoDeProduto) => void;
  /** O evento com logo e capa embutidas, buscado só na hora do PDF */
  comImagens: () => Promise<EventDetails>;
}

const pecas = (quantas: number) =>
  `${quantas} ${quantas === 1 ? 'peça' : 'peças'}`;

/** O que foi comprado, uma linha por compra, e o que já foi entregue */
function AbaPedidos({
  evento,
  eventId,
  busca,
  onBusca,
  filtros,
  onFiltros,
  onVerPagamento,
  comImagens,
}: AbaPedidosProps) {
  const theme = useTheme();
  const { produtoId = '', status = '' } = filtros;
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  const { data, isLoading } = useGetPayments(
    { eventId },
    { enabled: !!eventId }
  );
  const { mutate: registrarEntrega, isLoading: salvando } =
    usePatchProductsDelivery();

  const todos = useMemo(
    () => pedidosDeProdutos(data as PaymentResponse[]),
    [data]
  );
  // o resumo é do evento inteiro: não muda com a busca nem com os filtros
  const resumo = useMemo(() => resumoDeProdutos(todos), [todos]);
  const pedidos = filtrarPedidos(todos, { search: busca, produtoId, status });
  // em peças, como a conta de cada produto
  const entregues = resumo.porProduto.reduce(
    (soma, item) => soma + item.entregues,
    0
  );
  const doProduto = resumo.porProduto.find(
    (item) => item.produtoId === produtoId
  );
  const produtos = evento?.products ?? [];
  const fotos = useMemo(
    () =>
      new Map(
        (evento?.products ?? []).map((produto) => [
          produto.id,
          capaDoProduto(produto),
        ])
      ),
    [evento]
  );

  const exportar = async (tipo: 'comprador' | 'pedido') => {
    setMenu(null);
    if (!pedidos.length) {
      toast.info('Nenhuma compra com os filtros atuais para exportar.');
      return;
    }
    const comprador = tipo === 'comprador';
    const { colunas, linhas } = comprador
      ? relatorioComComprador(pedidos, produtoId || undefined, PAYMENT_STATUS)
      : relatorioParaPedido(pedidos, produtoId || undefined);

    // quem abre o arquivo depois precisa saber que ele é o recorte da tela
    const recorte = [
      produtoId &&
        `Produto: ${produtos.find(({ id }) => id === produtoId)?.name ?? 'removido'}`,
      status &&
        `Pagamento: ${PAYMENT_STATUS(status as PedidoDeProduto['status'])}`,
      busca.trim() && `Busca: "${busca.trim()}"`,
    ].filter(Boolean);
    const quem = getStoredUser()?.fullName;

    // a logo do evento vem só na consulta com imagens, a mesma dos crachás
    const eventoComImagens = await comImagens();

    try {
      const [{ pdf }, { PdfDoEvento }, { periodoNaFaixa }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../../pdfDoEvento'),
        import('../../../../../components/pdfPurim'),
      ]);
      const blob = await pdf(
        <PdfDoEvento
          titulo={
            comprador
              ? 'Pedidos de produtos, com comprador'
              : 'Pedido de produtos, para o fornecedor'
          }
          evento={{
            nome: evento?.name ?? 'Evento',
            igreja: evento?.church?.name,
            periodo: evento && periodoNaFaixa(evento),
          }}
          capa={eventoComImagens?.data?.coverBase64}
          logo={eventoComImagens?.data?.logoBase64}
          cores={evento?.data?.colors}
          detalhes={[
            `Filtros: ${recorte.length ? recorte.join(', ') : 'nenhum'}`,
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
          evento?.name ?? '',
          'pdf',
          comprador ? 'pedidos-com-comprador' : 'pedido-de-produtos'
        )
      );
    } catch {
      toast.error('Não foi possível gerar o PDF.');
    }
  };

  const selo = (pedido: PedidoDeProduto) => (
    <Tooltip title="Ver na Tesouraria">
      <CustomChip
        size="small"
        clickable
        onClick={() => onVerPagamento(pedido)}
        label={PAYMENT_STATUS(pedido.status)}
        customColor={PAYMENT_STATUS_COLOR(pedido.status, theme)}
      />
    </Tooltip>
  );

  const colunas: GridColDef<PedidoDeProduto>[] = [
    {
      field: 'fullName',
      headerName: 'Comprador',
      flex: 1,
      minWidth: 170,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Pessoa
            nome={row.fullName}
            foto={row.profilePhotoUrl}
            apoio={formatCPF(row.cpf ?? '')}
          />
          {/* no celular, a coluna dos produtos vem para baixo do nome */}
          <Box
            sx={{
              display: { sm: 'none' },
              mt: 0.5,
              fontSize: 13,
              color: 'text.secondary',
            }}
          >
            {row.itens.map(descreverItemDoPedido).join(', ')}
          </Box>
        </Box>
      ),
    },
    {
      field: 'itens',
      headerName: 'Produtos',
      flex: 1.1,
      minWidth: 240,
      sortable: false,
      // o texto que a exportação lê
      valueGetter: ({ row }) => row.itens.map(descreverItemDoPedido).join('; '),
      renderCell: ({ row }) => (
        <Stack gap={0.5}>
          {row.itens.map((item) => (
            <Stack key={item.id} direction="row" alignItems="center" gap={1}>
              <UserAvatar
                name={item.produto}
                photoUrl={fotos.get(item.produtoId)}
                variant="rounded"
                sx={{ width: 28, height: 28, fontSize: 12 }}
              />
              <Box component="span" sx={{ fontSize: 14 }}>
                <b>{item.quantidade}×</b> {item.produto}
              </Box>
              <Box
                component="span"
                sx={(tema) => ({
                  px: 0.75,
                  borderRadius: 1,
                  fontSize: 12,
                  fontWeight: 600,
                  backgroundColor: tema.palette.action.selected,
                })}
              >
                {item.opcao}
              </Box>
            </Stack>
          ))}
        </Stack>
      ),
    },
    { field: 'unidades', headerName: 'Peças', width: 80 },
    {
      field: 'avulsa',
      headerName: 'Compra',
      width: 140,
      valueGetter: ({ row }) => (row.avulsa ? 'Avulsa' : 'Com a inscrição'),
    },
    {
      field: 'status',
      headerName: 'Pagamento',
      width: 130,
      // o rótulo: com o código no valor, filtrar "Pago" não achava nada
      valueGetter: ({ row }) => PAYMENT_STATUS(row.status),
      renderCell: ({ row }) => selo(row),
    },
    {
      field: 'entregueEm',
      headerName: 'Entrega',
      width: 160,
      valueGetter: ({ row }) =>
        row.entregueEm ? dayjs(row.entregueEm).format('DD/MM/YYYY HH:mm') : '',
      renderCell: ({ row, value }) => {
        if (row.entregueEm)
          return (
            <Stack direction="row" alignItems="center" gap={0.5} minWidth={0}>
              <DuasLinhas
                forte={
                  <Box component="b" sx={{ color: 'success.main' }}>
                    Entregue
                  </Box>
                }
                fraca={value}
              />
              <Tooltip title="Desfazer a entrega">
                <span>
                  <IconButton
                    aria-label={`Desfazer a entrega de ${row.fullName}`}
                    disabled={salvando}
                    onClick={() =>
                      registrarEntrega({ paymentId: row.id, delivered: false })
                    }
                  >
                    <Undo sx={{ fontSize: 18 }} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          );

        // o servidor também recusa: não se entrega antes de receber
        if (row.status !== 'PAID')
          return (
            <Tooltip title="Só depois que o pagamento estiver pago">
              <Box>
                <Box
                  component="span"
                  sx={{
                    display: { xs: 'none', sm: 'inline' },
                    fontSize: 13,
                    color: 'text.secondary',
                  }}
                >
                  Falta pagar
                </Box>
                <Box sx={{ display: { sm: 'none' } }}>{selo(row)}</Box>
              </Box>
            </Tooltip>
          );

        return (
          <Button
            variant="outlined"
            disabled={salvando}
            aria-label={`Entregar a compra de ${row.fullName}`}
            onClick={() =>
              registrarEntrega({ paymentId: row.id, delivered: true })
            }
            sx={{ minHeight: { xs: 44, lg: 36 } }}
          >
            Entregar
          </Button>
        );
      },
    },
  ];

  const compras = `${pedidos.length} ${pedidos.length === 1 ? 'compra' : 'compras'}`;

  return (
    <>
      {produtos.length > 0 && (
        <ReguaDeGrupos
          oQue="produtos"
          valor={produtoId}
          onChange={(novo) => onFiltros({ ...filtros, produtoId: novo })}
          itens={[
            {
              valor: '',
              nome: 'Todos',
              conta: `${entregues} de ${resumo.unidades} entregues`,
              parte: resumo.unidades ? entregues / resumo.unidades : 0,
              entrega: true,
              figura: <ShoppingBagOutlined sx={{ fontSize: 24 }} />,
            },
            ...produtos.map(({ id = '', name }) => {
              const { unidades, entregues } = resumo.porProduto.find(
                (item) => item.produtoId === id
              ) ?? { unidades: 0, entregues: 0 };
              return {
                valor: id,
                nome: name,
                conta: unidades
                  ? `${entregues} de ${unidades} entregues`
                  : 'Nenhuma venda',
                parte: unidades ? entregues / unidades : undefined,
                entrega: true,
                figura: (
                  <UserAvatar
                    name={name}
                    photoUrl={fotos.get(id)}
                    variant="rounded"
                    disablePreview
                    sx={{ width: 34, height: 34, fontSize: 12 }}
                  />
                ),
              };
            }),
          ]}
        />
      )}

      <LinhaDeAcoes>
        <CampoDeBusca
          valor={busca}
          onChange={onBusca}
          exemplo="Nome, CPF ou produto"
          rotulo="Buscar pedido"
        />
        <FiltroEmBotoes
          rotulo="Filtrar pelo pagamento"
          valor={status}
          onChange={(novo) => onFiltros({ ...filtros, status: novo })}
          opcoes={[
            { valor: '', rotulo: 'Todos' },
            // só os que existem nas compras deste evento
            ...statusPaymentOptions
              .filter(
                ({ value }) =>
                  value === status || todos.some((p) => p.status === value)
              )
              .map(({ value, label }) => ({ valor: value, rotulo: label })),
          ]}
          sx={{ order: { xs: 1, lg: 0 }, flexWrap: 'wrap' }}
        />
        <BotaoDaBarra
          variant="outlined"
          startIcon={<Download />}
          disabled={isLoading}
          aria-haspopup="menu"
          onClick={({ currentTarget }) => setMenu(currentTarget)}
        >
          Exportar
        </BotaoDaBarra>
      </LinhaDeAcoes>

      <TabelaDoPainel
        rows={pedidos}
        columns={colunas}
        loading={isLoading}
        titulo={isLoading ? 'Buscando pedidos…' : compras}
        apoio={
          !isLoading &&
          (doProduto
            ? `${doProduto.produto}, vendidas: ${doProduto.variantes
                .map(({ opcao, unidades }) => `${opcao} ${unidades}`)
                .join(', ')}. ${doProduto.aEntregar} a entregar, ${
                doProduto.pendentes
              } aguardando pagamento.`
            : resumo.pedidos > 0 &&
              `No evento: ${pecas(resumo.unidades)}, ${resumo.aEntregar} a entregar, ${resumo.pagamentosPendentes} a pagar`)
        }
        esqueleto={[
          { figura: [32, 32], texto: 2 },
          { figura: [28, 28], texto: 1 },
          { largura: 140, texto: 1 },
          { largura: 130, selos: 1 },
          { largura: 150, texto: 2 },
        ]}
        vazio={
          todos.length ? (
            <EstadoVazio
              solto
              titulo="Nada com esses filtros"
              acao={
                <Button
                  variant="outlined"
                  onClick={() => {
                    onBusca('');
                    onFiltros({});
                  }}
                >
                  Limpar busca e filtros
                </Button>
              }
            >
              Mude a busca ou limpe os filtros.
            </EstadoVazio>
          ) : (
            <EstadoVazio solto titulo="Nenhum pedido ainda">
              O que for comprado na loja deste evento aparece aqui.
            </EstadoVazio>
          )
        }
        ocultas={['unidades']}
        ocultasNaMedia={['avulsa']}
        ocultasNoCelular={['itens', 'status']}
      />

      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => exportar('comprador')}>
          <ListItemText
            primary="Com comprador"
            secondary="Uma linha por item, com quem comprou"
          />
        </MenuItem>
        <MenuItem onClick={() => exportar('pedido')}>
          <ListItemText
            primary="Para pedido"
            secondary="Produto, variação e quantidade somada"
          />
        </MenuItem>
      </Menu>
    </>
  );
}

export { AbaPedidos };
