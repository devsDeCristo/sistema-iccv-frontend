import { useMemo, useState } from 'react';
import { Box, Button, Card, Stack, Tooltip, useTheme } from '@mui/material';
import {
  ChevronRight,
  GppMaybeOutlined,
  PeopleOutlined,
  PowerOffOutlined,
  Wifi,
  WifiOff,
} from '@mui/icons-material';
import {
  DataGrid,
  GRID_CHECKBOX_SELECTION_COL_DEF,
  GridColDef,
  GridRowProps,
  GridRowSelectionModel,
  ptBR,
} from '@mui/x-data-grid';
import { toast } from 'react-toastify';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import {
  alturaAutomatica,
  cardTabelaSx,
} from '../../../../components/listPageStyles';
import { NavTabs } from '../../../../components/navTabs';
import { PontoAoVivo } from '../../../../components/pontoAoVivo';
import { useVisao } from '../../../../components/trocaDeVisao';
import { semAcento } from '../../../../utils';
import { handleResponseThrowError } from '../../../../utils/service';
import {
  PainelDeSessoes as Painel,
  PessoaComSessao,
  useEncerrarSessoes,
} from '../api';
import { contarSessoes, dividir } from '../utils';
import { CaboSolto } from './cabos';
import { CartaoDaPessoa } from './cartaoDaPessoa';
import {
  AparelhoNaLinha,
  IpDaSessao,
  MaisSessoes,
  Pessoa,
  Seguranca,
} from './celulas';
import { CenaDoPlugue } from './cenaDoPlugue';
import { gradeSx } from './grade';

/** o teto do `POST /sessions/end` por pedido */
const IDS_POR_PEDIDO = 200;

/** O que dá para encerrar da pessoa: tudo menos a sessão de quem está vendo (essa é o Sair) */
const encerraveis = (u: PessoaComSessao) => u.sessoes.filter((s) => !s.minha);

type Filtro = 'todos' | 'online' | 'inativos' | 'alerta';

const NO_FILTRO: Record<Filtro, (u: PessoaComSessao) => boolean> = {
  todos: () => true,
  online: (u) => u.online,
  inativos: (u) => !u.online,
  alerta: (u) => u.alertas.length > 0,
};

const FILTROS = [
  { value: 'todos', label: 'Todos', icon: <PeopleOutlined /> },
  { value: 'online', label: 'Online', icon: <Wifi /> },
  { value: 'inativos', label: 'Inativos', icon: <WifiOff /> },
  { value: 'alerta', label: 'Com alerta', icon: <GppMaybeOutlined /> },
] as const;

/** Tudo que a busca alcança: a pessoa, os IPs, os aparelhos e as telas */
const textoDaBusca = (u: PessoaComSessao) =>
  [
    u.name,
    ...u.sessoes.flatMap((s) => [
      ...s.ips,
      s.lastIp,
      s.dispositivo.navegador,
      s.dispositivo.sistema,
      s.dispositivo.resumo,
      s.lastPath,
      ...s.abas.map((a) => a.pagina),
    ]),
  ]
    .filter(Boolean)
    .map(semAcento)
    .join(' ');

/** O painel só muda pelo socket: caiu, avisa que está parado */
const AoVivo = ({ aoVivo, em }: { aoVivo: boolean; em?: string }) => (
  <Tooltip
    title={
      aoVivo
        ? 'Atualiza sozinho a cada login, aba aberta ou fechada e sessão encerrada'
        : 'Sem conexão em tempo real: o painel volta a atualizar quando ela voltar'
    }
  >
    <Box
      role="status"
      tabIndex={0}
      sx={{
        display: 'grid',
        gridTemplateColumns: '8px auto',
        alignItems: 'center',
        columnGap: 1,
        fontSize: 12,
        lineHeight: 1.3,
        fontVariantNumeric: 'tabular-nums',
        color: aoVivo ? 'success.main' : 'text.secondary',
        '& time': { color: 'text.secondary' },
      }}
    >
      <PontoAoVivo parado={!aoVivo} sx={{ gridRow: '1 / 3' }} />
      <b>{aoVivo ? 'Ao vivo' : 'Reconectando'}</b>
      {em && <time>{new Date(em).toLocaleTimeString('pt-BR')}</time>}
    </Box>
  </Tooltip>
);

const Esqueleto = () => (
  <EsqueletoDaTabela
    linhas={8}
    colunas={[
      { largura: 44 },
      { figura: [34, 34], texto: 2 },
      { figura: [32, 24], texto: 2 },
      { figura: [32, 24], texto: 2 },
      { largura: 186, texto: 2 },
      { largura: 116, selos: 1 },
    ]}
  />
);

/**
 * A aba Sessões do controle de acesso: quem está usando o sistema agora, de
 * onde e com que aparelho. Clicar numa pessoa abre a janela dela (`onAbrir`),
 * que mora na página.
 */
function PainelDeSessoes({
  data,
  carregando,
  aoVivo,
  onAbrir,
  onPanico,
}: {
  data: Painel | undefined;
  carregando: boolean;
  aoVivo: boolean;
  onAbrir: (pessoa: PessoaComSessao) => void;
  /** o botão de pânico, ao lado do "Ao vivo"; o modal mora na página */
  onPanico: () => void;
}) {
  const theme = useTheme();
  const { emCards, troca } = useVisao();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');

  // as contagens dos filtros seguem a busca: "Online 3" são os 3 que ela achou
  const achados = useMemo(() => {
    const termo = semAcento(busca.trim());
    return (data?.usuarios ?? []).filter(
      (u) => !termo || textoDaBusca(u).includes(termo)
    );
  }, [data, busca]);
  const usuarios = useMemo(
    () => achados.filter(NO_FILTRO[filtro]),
    [achados, filtro]
  );

  const [selecionados, setSelecionados] = useState<GridRowSelectionModel>([]);
  const [confirmando, setConfirmando] = useState(false);
  const encerrar = useEncerrarSessoes();
  // só quem ainda está no painel: a pessoa cujas sessões acabaram sai da conta
  const marcadas = (data?.usuarios ?? []).filter((u) =>
    selecionados.includes(u.id)
  );
  const sessoesMarcadas = marcadas.flatMap(encerraveis);
  const euEntre = marcadas.some((u) => u.sessoes.some((s) => s.minha));
  const quantas = contarSessoes(sessoesMarcadas.length);

  const encerrarMarcadas = () => {
    const ids = sessoesMarcadas.map((s) => s.id);
    const lotes = [];
    for (let i = 0; i < ids.length; i += IDS_POR_PEDIDO) {
      lotes.push(ids.slice(i, i + IDS_POR_PEDIDO));
    }
    Promise.all(lotes.map((lote) => encerrar.mutateAsync(lote)))
      .then((respostas) => {
        const total = respostas.reduce((n, r) => n + r.encerradas, 0);
        toast.success(
          total === 1 ? 'Sessão encerrada' : `${total} sessões encerradas`
        );
        setSelecionados([]);
      })
      .catch(handleResponseThrowError())
      .finally(() => setConfirmando(false));
  };

  const columns: GridColDef<PessoaComSessao>[] = [
    {
      field: 'name',
      headerName: 'Usuário',
      flex: 0.75,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Pessoa pessoa={row} onAbrir={() => onAbrir(row)} />
      ),
    },
    {
      // um aparelho por sessão: o que ele é e o que está fazendo agora
      field: 'sessoes',
      headerName: 'Sessões',
      flex: 1.7,
      minWidth: 440,
      sortable: false,
      renderCell: ({ row }) => {
        const { visiveis, ocultas } = dividir(row);
        return (
          <Stack
            direction="row"
            alignItems="center"
            sx={{ flex: 1, minWidth: 0, pl: 0.5, py: 1 }}
          >
            {visiveis.map(({ sessao, numero }) => (
              <AparelhoNaLinha
                key={sessao.id}
                sessao={sessao}
                numero={numero}
              />
            ))}
            {ocultas.length > 0 && <MaisSessoes ocultas={ocultas} />}
          </Stack>
        );
      },
    },
    {
      // o IP de cada sessão, na mesma ordem dos aparelhos
      field: 'ips',
      headerName: 'IP por sessão',
      width: 190,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack gap={0.25} sx={{ minWidth: 0 }}>
          {dividir(row).visiveis.map(({ sessao, numero }) => (
            <IpDaSessao key={sessao.id} sessao={sessao} numero={numero} />
          ))}
        </Stack>
      ),
    },
    {
      field: 'alertas',
      headerName: 'Segurança',
      width: 116,
      sortComparator: (a, b) => a.length - b.length,
      renderCell: ({ row }) => <Seguranca alertas={row.alertas} />,
    },
    {
      field: 'acoes',
      headerName: '',
      width: 36,
      sortable: false,
      renderCell: () => (
        <ChevronRight sx={{ fontSize: 18, color: 'text.secondary' }} />
      ),
    },
  ];

  const semNinguem = () => (
    <EstadoVazio
      solto
      desenho={<CaboSolto />}
      titulo="Nenhuma sessão aberta"
      acao={
        (busca || filtro !== 'todos') && (
          <Button
            variant="outlined"
            size="large"
            onClick={() => {
              setBusca('');
              setFiltro('todos');
            }}
          >
            Mostrar todos
          </Button>
        )
      }
    >
      {(busca || filtro !== 'todos') && 'Nada com essa busca ou esse filtro.'}
    </EstadoVazio>
  );

  // estável: criado a cada render, o DataGrid remontaria os cards
  const Cartao = useMemo(
    () =>
      function Cartao(props: GridRowProps) {
        return <CartaoDaPessoa {...props} onAbrir={onAbrir} />;
      },
    [onAbrir]
  );

  return (
    <>
      <Card
        sx={{
          ...cardTabelaSx,
          // o lugar da barra flutuante no fim da página (ver a lista de Usuários)
          mb: marcadas.length ? { xs: 5.5, sm: 6.5 } : 0,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            p: { xs: 1.5, sm: 2 },
            pb: 1.5,
          }}
        >
          <CampoDeBusca
            valor={busca}
            onChange={setBusca}
            exemplo="Buscar pessoa, IP, aparelho ou tela"
            rotulo="Buscar pessoa, IP, aparelho ou tela"
            sx={{ flex: { xs: '1 0 100%', sm: '1 1 200px' } }}
          />
          <NavTabs
            bare
            iconesNoCelular
            value={filtro}
            onChange={setFiltro}
            options={FILTROS.map((opcao) => ({
              ...opcao,
              contagem: achados.filter(NO_FILTRO[opcao.value]).length,
            }))}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          />
          {/* no celular, uma linha própria: o "Ao vivo" de um lado, o pânico do outro */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={1.5}
            sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
          >
            <AoVivo aoVivo={aoVivo} em={data?.geradoEm} />
            <Button
              variant="contained"
              color="error"
              startIcon={<PowerOffOutlined />}
              onClick={onPanico}
              sx={{ flexShrink: 0 }}
            >
              Encerrar todas
            </Button>
          </Stack>
          {troca}
        </Box>
        <BarraDeSelecao
          quantos={marcadas.length}
          pessoas={marcadas.map(({ id, name, photoUrl }) => ({
            id,
            fullName: name,
            profilePhotoUrl: photoUrl,
          }))}
          rotuloDaRegiao="Pessoas selecionadas"
          acao={{
            rotulo: `Encerrar ${quantas}`,
            rotuloCurto: 'Encerrar',
            icone: <PowerOffOutlined />,
            onClick: () => setConfirmando(true),
          }}
          onLimpar={() => setSelecionados([])}
        />
        <DataGrid
          ignoreDiacritics
          rows={usuarios}
          columns={columns}
          loading={carregando && !data}
          getRowHeight={alturaAutomatica}
          columnHeaderHeight={44}
          disableVirtualization={emCards}
          disableColumnMenu
          // marcar é pela caixa; o clique no resto da linha abre a janela
          onCellClick={({ field, row }) => {
            if (field !== GRID_CHECKBOX_SELECTION_COL_DEF.field) onAbrir(row);
          }}
          checkboxSelection
          disableRowSelectionOnClick
          rowSelectionModel={selecionados}
          onRowSelectionModelChange={setSelecionados}
          // só você, só nesta sessão: não há o que encerrar (para ela existe o Sair)
          isRowSelectable={({ row }) => encerraveis(row).length > 0}
          // a busca e o filtro escondem linhas, mas não desmarcam
          keepNonExistentRowsSelected
          hideFooterSelectedRowCount
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
          sx={[
            ...gradeSx(theme, emCards, 268),
            { '& .MuiDataGrid-row': { cursor: 'pointer' } },
          ]}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          pageSizeOptions={[25, 50, 100]}
          autoHeight
          slots={{
            noRowsOverlay: semNinguem,
            loadingOverlay: Esqueleto,
            ...(emCards && { row: Cartao }),
          }}
        />
      </Card>
      <ConfirmModal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        onConfirm={encerrarMarcadas}
        confirmLabel="Encerrar"
        perigo
        arte={
          <CenaDoPlugue
            tipo={sessoesMarcadas[0]?.dispositivo.tipo ?? 'celular'}
            encerrando={encerrar.isLoading}
          />
        }
        title={`Encerrar ${quantas}?`}
        message={`${
          marcadas.length === 1
            ? marcadas[0].name
            : `${marcadas.length} pessoas`
        } ${marcadas.length === 1 ? 'sai' : 'saem'} desses aparelhos na próxima ação e ${marcadas.length === 1 ? 'precisa' : 'precisam'} entrar de novo.${
          euEntre
            ? ' A sua sessão atual fica de fora: para ela existe o Sair.'
            : ''
        }`}
        alerta="Encerrar não bloqueia a conta: a pessoa pode entrar de novo com a senha. Para impedir, bloqueie a conta em Usuários."
      />
    </>
  );
}

export { PainelDeSessoes };
