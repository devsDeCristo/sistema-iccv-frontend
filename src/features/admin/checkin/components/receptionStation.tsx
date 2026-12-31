import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Link,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  DataGrid,
  GridColDef,
  GridColumnVisibilityModel,
  ptBR,
} from '@mui/x-data-grid';
import {
  BadgeOutlined,
  Check,
  PaymentsOutlined,
  Undo,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useSearchCheckin } from '../api/getCheckin';
import { useDeliverBadge, useUndoBadgeDelivery } from '../api/postCheckin';
import { useGetPayments } from '../../events/api/getPayments';
import { ModalPayment } from '../../events/components/modalPayments';
import { PaymentResponse } from '../../../../types/user';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import CustomChip from '../../../../components/customChip';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { Buscando } from '../../../../components/loading';
import { UserAvatar } from '../../../../components/userAvatar';
import { BadgeDeliveredModal } from './badgeDeliveredModal';
import { useGetEvents } from '../../events/api/getEvents';
import { moduloAtivo } from '../../events/eventModules';
import { EventDetails } from '../../events/types';
import {
  cardTabelaSx,
  dataGridSx,
  semCabecalhoNoCelularSx,
} from '../../../../components/listPageStyles';
import { formatCPF, formatCurrency, semAcento } from '../../../../utils';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import {
  CHECKIN_REFETCH_MS,
  CHECKIN_STATUS_LABEL,
  GET_CHECKIN_SEARCH,
  corDoStatusCheckin,
  esperaEmMinutos,
} from '../constants';
import { equipesEmTexto, filtrarPorGrupo } from '../utils';
import { CheckinParticipant, CheckinStatus } from '../types';

interface ReceptionStationProps {
  eventId: string;
  /**
   * O financeiro é o mesmo balcão com outra ação na linha: dá baixa no que a
   * pessoa deve, e a baixa é a liberação. A recepção só entrega o crachá a
   * quem não tem nada em aberto.
   */
  posto: 'financeiro' | 'recepcao';
  /** Recorte escolhido pelo operador; vazio mostra o evento inteiro */
  grupo: string;
  /** A etapa escolhida na faixa dos números */
  situacao: CheckinStatus | null;
  onSituacao: (situacao: CheckinStatus | null) => void;
  buscaInicial: string;
  /** Da recepção para o financeiro, já com a pessoa procurada */
  onFinanceiro: (nome: string) => void;
}

const espera = (desde: string) => {
  const minutos = esperaEmMinutos(desde);
  return minutos ? `espera há ${minutos} min` : 'chegou agora';
};

const chegou = ({ status }: CheckinParticipant) => status !== 'PENDING';

/** Cobrança que o financeiro ainda tem a receber, como no servidor */
const EM_ABERTO = ['WAITING', 'DECLINED'];

function DuasLinhas({
  forte,
  fraca,
}: {
  forte: string;
  fraca?: string | null;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        noWrap
        title={forte}
        sx={{
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1.3,
          color: 'text.primary',
        }}
      >
        {forte}
      </Typography>
      {fraca && (
        <Typography
          noWrap
          title={fraca}
          sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {fraca}
        </Typography>
      )}
    </Box>
  );
}

function Esqueleto() {
  return (
    <EsqueletoDaTabela
      linhas={8}
      colunas={[
        { figura: [36, 36], texto: 2 },
        { largura: 170, texto: 2 },
        { texto: 2 },
        { largura: 136, texto: 1 },
        { largura: 176, selos: 1 },
      ]}
    />
  );
}

/** Só quem é a vez deste posto, ou todo mundo */
type Recorte = 'daVez' | 'todos';

/**
 * Posto 1 — financeiro; posto 2 — reconhecimento e entrega do crachá.
 *
 * A lista inteira do evento fica na tela e o campo apenas filtra, como no resto
 * do sistema: a recepção precisa enxergar quem ainda não chegou sem depender de
 * lembrar o nome exato de quem está no balcão.
 */
function ReceptionStation({
  eventId,
  posto,
  grupo,
  situacao,
  onSituacao,
  buscaInicial,
  onFinanceiro,
}: ReceptionStationProps) {
  const noFinanceiro = posto === 'financeiro';
  /**
   * Evento sem o módulo de quartos não aloca ninguém — o modal da entrega não
   * pode mandar o recepcionista "definir o quarto na aba Quartos", que nem
   * existe nesse evento.
   */
  const { data: eventoData } = useGetEvents(
    { eventId },
    { enabled: !!eventId }
  );
  const evento = eventoData as EventDetails | undefined;
  const comQuartos = moduloAtivo(evento?.data, 'bedrooms');
  const [filtro, setFiltro] = useState(buscaInicial);
  const [recorte, setRecorte] = useState<Recorte>(
    noFinanceiro ? 'daVez' : 'todos'
  );
  const [colunas, setColunas] = useState<GridColumnVisibilityModel>({});
  /** Participante aguardando confirmação para ter o check-in revertido */
  const [revertendo, setRevertendo] = useState<CheckinParticipant | null>(null);
  /** Última entrega, para o modal mostrar o quarto alocado */
  const [entregue, setEntregue] = useState<CheckinParticipant | null>(null);
  const campoFiltro = useRef<HTMLInputElement>(null);
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const estreita = useMediaQuery(theme.breakpoints.down('md'));
  // com o menu aberto ao lado, a tabela inteira só cabe daqui para cima
  const media = useMediaQuery('(max-width: 1379.95px)');

  /**
   * A baixa é a do painel de pagamentos, no mesmo modal, sem sair do
   * check-in.
   */
  const { data: pagamentosDoEvento, refetch: buscarPagamentos } =
    useGetPayments({ eventId }, { enabled: !!eventId && noFinanceiro });
  /** As cobranças em aberto de quem está no balcão, uma aba para cada */
  const [aReceber, setAReceber] = useState<PaymentResponse[]>([]);
  const [pagamentoAberto, setPagamentoAberto] =
    useState<PaymentResponse | null>(null);

  const darBaixa = async (participante: CheckinParticipant) => {
    const emAbertoDe = (pagamentos?: PaymentResponse[]) =>
      (pagamentos || []).filter(
        (pagamento) =>
          pagamento.userId === participante.userId &&
          EM_ABERTO.includes(pagamento.status)
      );
    let abertos = emAbertoDe(pagamentosDoEvento);
    // a cobrança pode ter nascido depois que a lista carregou (diferença de
    // troca de grupo, compra nova): busca de novo antes de desistir
    if (!abertos.length) abertos = emAbertoDe((await buscarPagamentos()).data);
    if (!abertos.length) {
      toast.error(
        'Não encontrei as cobranças em aberto. Confira na aba Pagamentos do evento.'
      );
      return;
    }
    setAReceber(abertos);
    setPagamentoAberto(abertos[0]);
  };

  const fecharPagamento = () => {
    setPagamentoAberto(null);
    setAReceber([]);
    // o valor em aberto da linha vem da lista do check-in
    queryClient.invalidateQueries(GET_CHECKIN_SEARCH);
  };

  /**
   * Baixa é um pagamento por vez. Sobrando outro em aberto, o modal segue
   * nele em vez de fechar, que dava a impressão de que todos tinham ido.
   */
  const aposBaixa = (pagamentoId: string) => {
    const restantes = aReceber.filter((p) => p.id !== pagamentoId);
    if (!restantes.length) {
      fecharPagamento();
      return;
    }
    setAReceber(restantes);
    setPagamentoAberto(restantes[0]);
    queryClient.invalidateQueries(GET_CHECKIN_SEARCH);
    toast.info(
      restantes.length === 1
        ? 'Falta dar baixa em mais 1 pagamento.'
        : `Faltam dar baixa em mais ${restantes.length} pagamentos.`
    );
  };

  // a lista vem inteira de uma vez e o filtro roda no cliente — sem ida ao
  // servidor a cada tecla, o resultado aparece instantâneo no balcão
  const {
    data: inscritos,
    isLoading,
    isError,
    refetch,
  } = useSearchCheckin(eventId, '', {
    enabled: !!eventId,
    refetchInterval: CHECKIN_REFETCH_MS,
  });

  const todos = useMemo(
    () => filtrarPorGrupo(inscritos || [], grupo),
    [inscritos, grupo]
  );
  const daVez = useMemo(
    () =>
      todos.filter((p) =>
        noFinanceiro ? p.amountDue > 0 : !chegou(p) && !(p.amountDue > 0)
      ),
    [todos, noFinanceiro]
  );

  const termo = semAcento(filtro.trim());
  const lista = useMemo(() => {
    // a etapa escolhida em cima vale para todo mundo, e não só para os da vez
    const base = situacao
      ? todos.filter(({ status }) => status === situacao)
      : recorte === 'daVez'
        ? daVez
        : todos;
    if (!termo) return base;

    const digitos = termo.replace(/\D/g, '');
    return base.filter(
      ({ fullName, badgeName, cpf, registrationNumber }) =>
        semAcento(`${fullName} ${badgeName ?? ''}`).includes(termo) ||
        (!!digitos &&
          ((cpf || '').includes(digitos) ||
            String(registrationNumber).includes(digitos)))
    );
  }, [todos, daVez, recorte, situacao, termo]);

  const limparFiltros = () => {
    setFiltro('');
    onSituacao(null);
    campoFiltro.current?.focus();
  };

  const resumoDaLista = () => {
    if (noFinanceiro) {
      const devendo = lista.filter(({ amountDue }) => amountDue > 0);
      return recorte === 'daVez' && !situacao
        ? `${formatCurrency(devendo.reduce((soma, p) => soma + p.amountDue, 0))} a receber`
        : `${devendo.length} com valor em aberto`;
    }
    const semCracha = lista.filter((p) => !chegou(p)).length;
    return semCracha ? `${semCracha} ainda sem crachá` : 'todas já com crachá';
  };

  const listaVazia = () => {
    if (isError)
      return {
        titulo: 'Não deu para buscar os participantes',
        texto: 'Confira a internet e tente de novo.',
        acao: (
          <Button variant="outlined" onClick={() => refetch()}>
            Tentar de novo
          </Button>
        ),
      };
    if (termo)
      return {
        titulo: 'Ninguém encontrado',
        texto:
          recorte === 'daVez' && !situacao
            ? 'Confira o nome ou procure em Todos.'
            : 'Confira o nome, o CPF ou o número da inscrição.',
      };
    if (!todos.length)
      return {
        titulo: 'Nenhum inscrito ainda',
        texto: 'Quem se inscrever no evento aparece aqui.',
      };
    if (noFinanceiro && recorte === 'daVez' && !situacao)
      return {
        titulo: 'Nenhum valor em aberto',
        texto: 'Todo mundo pode seguir para a recepção.',
      };
    return {
      titulo: 'Ninguém nesta situação',
      texto: 'Escolha outra etapa nos números acima.',
    };
  };

  const { mutate: entregarCracha, isLoading: entregando } = useDeliverBadge({
    /**
     * O resultado vai para um modal, não para um toast: o quarto é alocado
     * junto com a entrega e o operador precisa ler o nome dele para a pessoa
     * que está no balcão. Toast some sozinho e passa batido.
     */
    onSuccess: (participante) => setEntregue(participante),
  });

  /** O balcão volta a digitar assim que a confirmação é fechada. */
  const fecharConfirmacao = () => {
    setEntregue(null);
    setFiltro('');
    campoFiltro.current?.focus();
  };

  const { mutate: reverterEntrega, isLoading: revertendoEntrega } =
    useUndoBadgeDelivery({
      onSuccess: (participante) => {
        toast.success(
          `${participante.fullName} voltou para "não chegou". O crachá pode ser entregue de novo.`
        );
        setRevertendo(null);
        campoFiltro.current?.focus();
      },
      onError: () => setRevertendo(null),
    });

  /**
   * O botão da linha. Na tela média, sem a coluna Em aberto, o valor vai nele;
   * no celular, a linha de baixo do nome já diz.
   */
  const acaoDoParticipante = (participante: CheckinParticipant) => {
    const { fullName, amountDue, status } = participante;
    const valor = formatCurrency(amountDue);

    // a baixa é a liberação; sem nada em aberto, não há o que fazer
    if (noFinanceiro)
      return amountDue > 0 ? (
        <Button
          variant="outlined"
          startIcon={<PaymentsOutlined />}
          aria-label={`Dar baixa em ${valor} de ${fullName}`}
          onClick={() => darBaixa(participante)}
        >
          Dar baixa{estreita && !celular && ` ${valor}`}
        </Button>
      ) : (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            pr: 1.5,
            fontSize: 14,
            fontWeight: 600,
            color: 'success.main',
          }}
        >
          <Check sx={{ fontSize: 18 }} />
          Quitado
        </Box>
      );

    // o servidor também recusa: a baixa no financeiro vem antes do crachá
    if (!chegou(participante) && amountDue > 0)
      return (
        <Tooltip title="O participante passa primeiro no financeiro">
          <Button
            variant="outlined"
            color="warning"
            startIcon={<PaymentsOutlined />}
            aria-label={`${fullName} tem ${valor} em aberto, abrir no financeiro`}
            onClick={() => onFinanceiro(fullName)}
          >
            {!celular && 'Falta pagar '}
            {valor}
          </Button>
        </Tooltip>
      );

    if (!chegou(participante))
      return (
        <Button
          variant="outlined"
          startIcon={<BadgeOutlined />}
          disabled={entregando}
          aria-label={`Entregar o crachá de ${fullName}`}
          onClick={() =>
            entregarCracha({ eventId, userId: participante.userId })
          }
        >
          Entregar{!celular && ' crachá'}
        </Button>
      );

    /**
     * Entregou por engano? A mesma linha que entregou o crachá reverte. Quem já
     * passou da fila da foto pede confirmação antes: reverter ali descarta o
     * atendimento que o outro posto já fez.
     */
    return (
      <Tooltip title='Reverte a entrega do crachá: a pessoa volta para "não chegou"'>
        <Button
          startIcon={<Undo />}
          disabled={revertendoEntrega}
          aria-label={`Reverter a entrega do crachá de ${fullName}`}
          sx={{
            fontWeight: 500,
            color: 'text.secondary',
            '&:hover': { color: 'warning.main' },
          }}
          onClick={() =>
            status === 'QUEUED'
              ? reverterEntrega({ eventId, userId: participante.userId })
              : setRevertendo(participante)
          }
        >
          Reverter
        </Button>
      </Tooltip>
    );
  };

  const quartoDe = ({ bedroom }: CheckinParticipant) =>
    bedroom || (comQuartos ? 'Sem quarto' : '');

  /** Embaixo do nome no celular, no lugar das colunas que não cabem */
  const resumoDaLinha = (p: CheckinParticipant) => {
    const agora =
      noFinanceiro && p.amountDue > 0
        ? `deve ${formatCurrency(p.amountDue)}`
        : chegou(p)
          ? CHECKIN_STATUS_LABEL[p.status].toLowerCase()
          : p.bedroom || quartoDe(p).toLowerCase();
    return [`nº ${p.registrationNumber}`, agora].filter(Boolean).join(', ');
  };

  const columns: GridColDef<CheckinParticipant>[] = [
    {
      field: 'fullName',
      headerName: 'Participante',
      flex: 1.5,
      minWidth: 170,
      valueGetter: ({ row }) => `${row.fullName} ${row.badgeName ?? ''}`.trim(),
      renderCell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap={1.5} minWidth={0}>
          <UserAvatar
            name={row.fullName}
            photoUrl={row.profilePhotoUrl}
            sx={{ width: 36, height: 36, fontSize: 13 }}
          />
          <DuasLinhas
            forte={row.fullName}
            fraca={
              celular
                ? resumoDaLinha(row)
                : [
                    media && `nº ${row.registrationNumber}`,
                    row.badgeName && `Crachá: ${row.badgeName}`,
                  ]
                    .filter(Boolean)
                    .join(', ')
            }
          />
        </Stack>
      ),
    },
    {
      field: 'registrationNumber',
      headerName: 'Inscrição e CPF',
      width: 170,
      renderCell: ({ row }) => (
        <DuasLinhas
          forte={`nº ${row.registrationNumber}`}
          fraca={formatCPF(row.cpf || '')}
        />
      ),
    },
    {
      field: 'bedroom',
      headerName: comQuartos ? 'Quarto e equipe' : 'Equipe',
      flex: 1,
      minWidth: 130,
      valueGetter: ({ row }) =>
        [row.bedroom, equipesEmTexto(row)].filter(Boolean).join(', '),
      renderCell: ({ row }) => {
        const equipes = equipesEmTexto(row) || 'Sem equipe';
        const quarto = quartoDe(row);
        return (
          <DuasLinhas forte={quarto || equipes} fraca={quarto && equipes} />
        );
      },
    },
    {
      field: 'amountDue',
      headerName: 'Em aberto',
      width: 136,
      type: 'number',
      align: 'left',
      headerAlign: 'left',
      renderCell: ({ row }) =>
        row.amountDue > 0 ? (
          <Box component="b" sx={{ fontWeight: 600, color: 'warning.main' }}>
            {formatCurrency(row.amountDue)}
          </Box>
        ) : (
          <Box component="span" sx={{ color: 'text.secondary' }}>
            Nada
          </Box>
        ),
    },
    {
      field: 'status',
      headerName: 'Situação',
      width: 176,
      // o rótulo, que é o que o filtro e a ordenação comparam
      valueGetter: ({ row }) => CHECKIN_STATUS_LABEL[row.status],
      renderCell: ({ row, value }) => (
        <Box>
          <CustomChip
            size="small"
            label={value}
            customColor={corDoStatusCheckin(theme)[row.status]}
          />
          <Typography sx={{ pl: 0.5, fontSize: 12, color: 'text.secondary' }}>
            {row.status === 'QUEUED' && row.badgeDeliveredAt
              ? espera(row.badgeDeliveredAt)
              : row.status === 'IN_PROGRESS' &&
                row.calledBy &&
                `com ${row.calledBy}`}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'acao',
      headerName: '',
      width: celular ? 132 : estreita || !noFinanceiro ? 206 : 140,
      align: 'right',
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: ({ row }) => acaoDoParticipante(row),
    },
  ];
  const vazia = listaVazia();
  const recortes: { valor: Recorte; rotulo: string }[] = [
    {
      valor: 'daVez',
      rotulo: `${noFinanceiro ? 'Em aberto' : 'Podem receber'} ${daVez.length}`,
    },
    { valor: 'todos', rotulo: `Todos ${todos.length}` },
  ];

  return (
    <Stack gap={1.5}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        gap={1}
        sx={{ '& > *': { flexShrink: 0 } }}
      >
        <CampoDeBusca
          valor={filtro}
          onChange={setFiltro}
          exemplo="Nome, crachá, CPF ou inscrição"
          rotulo="Buscar participante"
          autoFocus
          inputRef={campoFiltro}
          sx={{ flex: { xs: 'none', md: '1 1 170px' } }}
        />
        <FiltroEmBotoes<Recorte | ''>
          rotulo="Mostrar"
          valor={situacao ? '' : recorte}
          onChange={(valor) => {
            if (valor) setRecorte(valor);
            onSituacao(null);
          }}
          opcoes={noFinanceiro ? recortes : [...recortes].reverse()}
          sx={{
            width: { md: 'auto' },
            '& > button': { minHeight: { lg: 40 } },
          }}
        />
      </Stack>

      <Box
        aria-live="polite"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          columnGap: 1.5,
          fontSize: 14,
          color: 'text.secondary',
        }}
      >
        {isLoading ? (
          <Buscando>Buscando participantes</Buscando>
        ) : isError ? null : (
          <>
            <Box
              component="strong"
              sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}
            >
              {lista.length} {lista.length === 1 ? 'pessoa' : 'pessoas'}
            </Box>
            {lista.length > 0 && resumoDaLista()}
            {(!!termo || situacao) && (
              <Link
                component="button"
                underline="none"
                onClick={limparFiltros}
                sx={{ py: 0.5, fontWeight: 600 }}
              >
                Limpar filtros
              </Link>
            )}
          </>
        )}
      </Box>

      <Paper sx={cardTabelaSx}>
        <DataGrid
          ignoreDiacritics
          rows={lista}
          columns={columns}
          getRowId={(row) => row.userId}
          loading={isLoading}
          autoHeight
          rowHeight={56}
          columnHeaderHeight={40}
          disableRowSelectionOnClick
          columnVisibilityModel={{
            registrationNumber: !media,
            bedroom: !estreita,
            amountDue: !estreita,
            status: !celular,
            ...colunas,
          }}
          onColumnVisibilityModelChange={setColunas}
          pageSizeOptions={[25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
          }}
          slots={{
            loadingOverlay: Esqueleto,
            noRowsOverlay: () => (
              <EstadoVazio solto titulo={vazia.titulo} acao={vazia.acao}>
                {vazia.texto}
              </EstadoVazio>
            ),
          }}
          sx={[
            dataGridSx(theme),
            semCabecalhoNoCelularSx,
            {
              '--DataGrid-overlayHeight': isLoading ? '448px' : '180px',
              '& .MuiDataGrid-columnHeaders': { borderTop: 0 },
            },
          ]}
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
        />
      </Paper>

      <BadgeDeliveredModal
        comQuartos={comQuartos}
        participante={entregue}
        onClose={fecharConfirmacao}
      />

      <ConfirmModal
        open={!!revertendo}
        title="Reverter a entrega do crachá?"
        message={
          revertendo && (
            <>
              <Stack direction="row" alignItems="center" gap={1.5} mb={1.5}>
                <UserAvatar
                  name={revertendo.fullName}
                  photoUrl={revertendo.profilePhotoUrl}
                  sx={{ width: 48, height: 48 }}
                />
                <DuasLinhas
                  forte={revertendo.fullName}
                  fraca={CHECKIN_STATUS_LABEL[revertendo.status]}
                />
              </Stack>
              {revertendo.status === 'DONE'
                ? 'O check-in já foi concluído. Ao reverter, a pessoa volta para o começo e o atendimento registrado é apagado.'
                : 'A pessoa está no posto de foto. Ao reverter, o atendimento é encerrado e ela volta para o começo.'}
            </>
          )
        }
        confirmLabel="Reverter"
        onClose={() => setRevertendo(null)}
        onConfirm={() =>
          revertendo && reverterEntrega({ eventId, userId: revertendo.userId })
        }
      />

      {pagamentoAberto && (
        <ModalPayment
          open
          handleClose={fecharPagamento}
          payment={pagamentoAberto}
          pagamentos={aReceber}
          onTrocarPagamento={setPagamentoAberto}
          onSalvo={aposBaixa}
        />
      )}
    </Stack>
  );
}

export { ReceptionStation };
