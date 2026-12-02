import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import {
  ChevronRight,
  Close,
  Computer,
  Devices,
  DevicesOther,
  GppBad,
  GppGood,
  GppMaybe,
  Logout,
  People,
  PhoneIphone,
  Search,
  TabletMac,
  WarningAmberRounded,
  Wifi,
  WifiOff,
} from '@mui/icons-material';
import {
  DataGrid,
  GRID_CHECKBOX_SELECTION_COL_DEF,
  GridColDef,
  GridRowSelectionModel,
  ptBR,
} from '@mui/x-data-grid';
import { toast } from 'react-toastify';
import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import CustomChip from '../../../../components/customChip';
import { NavTabs } from '../../../../components/navTabs';
import {
  barraLarguraCheiaNoCelularSx,
  cardTabelaSx,
  dataGridSx,
  superficieSx,
} from '../../../../components/listPageStyles';
import { StatusCard, StatusCards } from '../../../../components/statusCards';
import { UserAvatar } from '../../../../components/userAvatar';
import { tempoRelativo, semAcento } from '../../../../utils';
import { handleResponseThrowError } from '../../../../utils/service';
import { LogPerson } from '../../logs/api/getLogs';
import { Nivel, PainelDeSessoes as Painel, PessoaComSessao, Sessao, useEncerrarSessoes } from '../api';
import { ROTULO_DO_NIVEL, useCorDoNivel } from './nivel';

const ICONE_DO_TIPO = {
  celular: PhoneIphone,
  tablet: TabletMac,
  computador: Computer,
  desconhecido: DevicesOther,
};

const ORDEM: Nivel[] = ['alta', 'media', 'baixa'];

/** O nível mais grave entre os alertas */
const pior = (alertas: { nivel: Nivel }[]) =>
  ORDEM.find((n) => alertas.some((a) => a.nivel === n));

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const abas = (n: number) => (n === 1 ? '1 aba' : `${n} abas`);
const CARDS_NA_LINHA = 2;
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

const nomeDoAparelho = (s: Sessao) =>
  [s.dispositivo.navegador, s.dispositivo.sistema].filter(Boolean).join(' / ') ||
  s.dispositivo.resumo ||
  'Aparelho não identificado';

/** O "1", "2"… da sessão: a ordem em que a pessoa entrou em cada aparelho */
const numeroDa = (pessoa: PessoaComSessao, s: Sessao) =>
  [...pessoa.sessoes]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .findIndex((x) => x.id === s.id) + 1;

/**
 * Cabem dois cards na linha; o resto vira "+N". Entram primeiro a sua sessão
 * e as online, e na tela ficam em ordem de número.
 */
function dividir(pessoa: PessoaComSessao) {
  const prioridade = [...pessoa.sessoes].sort(
    (a, b) => Number(b.minha) - Number(a.minha) || Number(b.online) - Number(a.online)
  );
  const porNumero = (a: Sessao, b: Sessao) => numeroDa(pessoa, a) - numeroDa(pessoa, b);
  return {
    visiveis: prioridade.slice(0, CARDS_NA_LINHA).sort(porNumero),
    ocultas: prioridade.slice(CARDS_NA_LINHA).sort(porNumero),
  };
}

/** O número da sessão numa bolinha: roxo se é a sua, verde se online */
function NumeroSessao({ sessao: s, numero, tamanho = 18 }: { sessao: Sessao; numero: number; tamanho?: number }) {
  const theme = useTheme();
  const cor = s.minha
    ? theme.palette.primary.main
    : s.online
      ? theme.palette.chips.success
      : theme.palette.text.secondary;
  return (
    <Box
      component="span"
      sx={{
        width: tamanho,
        height: tamanho,
        flexShrink: 0,
        borderRadius: '50%',
        display: 'inline-grid',
        placeItems: 'center',
        fontSize: tamanho * 0.6,
        fontWeight: 800,
        lineHeight: 1,
        color: cor,
        bgcolor: alpha(cor, 0.16),
        border: `1px solid ${alpha(cor, 0.45)}`,
      }}
    >
      {numero}
    </Box>
  );
}

/** Uma sessão na tabela: aparelho, se está online e onde (ou há quanto tempo parada) */
function MiniCardSessao({ sessao: s, numero }: { sessao: Sessao; numero: number }) {
  const theme = useTheme();
  const cor = s.minha
    ? theme.palette.primary.main
    : s.online
      ? theme.palette.chips.success
      : theme.palette.text.secondary;
  const Icone = ICONE_DO_TIPO[s.dispositivo.tipo];
  const dica =
    `Sessão ${numero} · ${nomeDoAparelho(s)} · ${s.lastIp ?? '—'}${s.minha ? ' · esta sessão' : ''}\n` +
    `Login ${tempoRelativo(s.createdAt)}\n` +
    (s.online
      ? s.abas.length
        ? s.abas.map((a) => `• ${a.pagina ?? 'tela não informada'}`).join('\n')
        : 'Usando o app agora'
      : `Inativa · último uso ${tempoRelativo(s.lastSeenAt)}`);

  return (
    <Tooltip title={dica} componentsProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}>
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{
          minWidth: 0,
          flex: '0 0 188px',
          px: 1,
          py: 0.5,
          borderRadius: 1.5,
          border: '1px solid',
          borderColor: s.minha
            ? alpha(theme.palette.primary.main, 0.7)
            : s.online
              ? alpha(theme.palette.chips.success, 0.35)
              : theme.palette.divider,
          bgcolor: s.online
            ? alpha(theme.palette.chips.success, 0.06)
            : alpha(theme.palette.text.primary, 0.045),
        }}
      >
        <Badge
          badgeContent={numero}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          sx={{
            '& .MuiBadge-badge': {
              minWidth: 14,
              height: 14,
              p: 0,
              fontSize: 9,
              fontWeight: 800,
              color: theme.palette.getContrastText(cor),
              bgcolor: cor,
            },
          }}
        >
          <Box
            sx={{
              width: 26,
              height: 26,
              borderRadius: 1,
              display: 'grid',
              placeItems: 'center',
              color: cor,
              bgcolor: alpha(cor, 0.12),
            }}
          >
            <Icone sx={{ fontSize: 16 }} />
          </Box>
        </Badge>
        <Box minWidth={0}>
          <Stack direction="row" spacing={0.5} alignItems="baseline" minWidth={0}>
            <Typography
              fontSize={12}
              fontWeight={700}
              noWrap
              sx={{ color: s.minha ? 'primary.main' : undefined, flexShrink: 0 }}
            >
              {s.dispositivo.navegador ?? s.dispositivo.resumo ?? '?'}
            </Typography>
            <Typography fontSize={12} color="text.secondary" noWrap>
              · {s.dispositivo.sistema ?? '?'}
              {s.abas.length > 1 ? ` · ${abas(s.abas.length)}` : ''}
            </Typography>
          </Stack>
          <Typography
            fontSize={12}
            noWrap
            component="div"
            sx={{ color: s.online ? theme.palette.chips.success : 'text.secondary', lineHeight: 1.3 }}
          >
            {s.online
              ? s.abas[0]?.pagina ?? (s.abas.length ? 'tela não informada' : 'no app')
              : `inativa · uso ${tempoRelativo(s.lastSeenAt)}`}
          </Typography>
        </Box>
      </Stack>
    </Tooltip>
  );
}

/**
 * As abas Sessões e Alertas do controle de acesso: quem está usando o
 * sistema agora, de onde e com que aparelho, e o que pede atenção. Clicar
 * numa pessoa abre a gaveta dela (`onAbrir`), que mora na página.
 */
function PainelDeSessoes({
  aba,
  data,
  carregando,
  aoVivo,
  onAbrir,
  onPanico,
}: {
  aba: 'sessoes' | 'alertas';
  data: Painel | undefined;
  carregando: boolean;
  aoVivo: boolean;
  onAbrir: (pessoa: LogPerson) => void;
  /** o botão de pânico, ao lado do "Ao vivo"; o modal mora na página */
  onPanico?: () => void;
}) {
  const theme = useTheme();
  const cor = useCorDoNivel();
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');

  // as contagens das pílulas seguem a busca: "Online 3" são os 3 que ela achou
  const achados = useMemo(() => {
    const termo = semAcento(busca.trim());
    return (data?.usuarios ?? []).filter((u) => !termo || textoDaBusca(u).includes(termo));
  }, [data, busca]);
  const usuarios = useMemo(() => achados.filter(NO_FILTRO[filtro]), [achados, filtro]);
  const contar = (f: Filtro) => achados.filter(NO_FILTRO[f]).length;

  const [selecionados, setSelecionados] = useState<GridRowSelectionModel>([]);
  const [confirmando, setConfirmando] = useState(false);
  const encerrar = useEncerrarSessoes();
  // só quem ainda está no painel: a pessoa cujas sessões acabaram sai da conta
  const marcadas = (data?.usuarios ?? []).filter((u) => selecionados.includes(u.id));
  const sessoesMarcadas = marcadas.flatMap(encerraveis).map((s) => s.id);
  const euEntre = marcadas.some((u) => u.sessoes.some((s) => s.minha));

  const encerrarMarcadas = () => {
    const lotes = [];
    for (let i = 0; i < sessoesMarcadas.length; i += IDS_POR_PEDIDO) {
      lotes.push(sessoesMarcadas.slice(i, i + IDS_POR_PEDIDO));
    }
    Promise.all(lotes.map((ids) => encerrar.mutateAsync(ids)))
      .then((respostas) => {
        const total = respostas.reduce((n, r) => n + r.encerradas, 0);
        toast.success(total === 1 ? 'Sessão encerrada' : `${total} sessões encerradas`);
        setSelecionados([]);
      })
      .catch(handleResponseThrowError())
      .finally(() => setConfirmando(false));
  };
  const corDoVivo = aoVivo ? theme.palette.chips.success : theme.palette.text.disabled;

  const alertas = data?.alertas ?? [];
  const resumo = data?.resumo;

  const cards: StatusCard[] = [
    {
      title: 'Online agora',
      value: resumo?.online ?? 0,
      subtitle: 'Pessoas ativas nos últimos 5 min',
      icon: <Wifi sx={{ fontSize: 20 }} />,
      color: theme.palette.chips.success,
      live: true,
    },
    {
      title: 'Sessões abertas',
      value: resumo?.sessoesAbertas ?? 0,
      subtitle: 'Aparelhos com login válido',
      icon: <Devices sx={{ fontSize: 20 }} />,
      color: theme.palette.primary.main,
    },
    {
      title: 'Pessoas com sessão',
      value: resumo?.usuariosComSessao ?? 0,
      subtitle: 'Logadas em algum aparelho',
      icon: <People sx={{ fontSize: 20 }} />,
      color: theme.palette.chips.info,
    },
    {
      title: 'Alertas',
      value: resumo ? resumo.alertas.alta + resumo.alertas.media + resumo.alertas.baixa : 0,
      subtitle: resumo
        ? `${resumo.alertas.alta} alto · ${resumo.alertas.media} médio · ${resumo.alertas.baixa} baixo`
        : 'Sessões e logins das últimas 24h',
      icon: <GppMaybe sx={{ fontSize: 20 }} />,
      color: resumo?.alertas.alta ? cor.alta : cor.media,
    },
  ];

  const columns: GridColDef<PessoaComSessao>[] = [
    {
      field: 'name',
      headerName: 'Usuário',
      flex: 1.2,
      minWidth: 220,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0} height="100%">
          {/* online: um anel verde ao redor do avatar */}
          <UserAvatar
            name={row.name}
            photoUrl={row.photoUrl}
            disablePreview
            sx={{
              width: 34,
              height: 34,
              fontSize: 13,
              flexShrink: 0,
              boxShadow: row.online
                ? `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.chips.success}`
                : 'none',
            }}
          />
          <Box minWidth={0}>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Typography fontSize={13.5} fontWeight={600} noWrap>
                {row.name}
              </Typography>
              {row.sessoes.some((s) => s.minha) && (
                <Chip label="Você" size="small" color="primary" sx={{ height: 18, fontSize: 11 }} />
              )}
            </Stack>
            <Typography fontSize={12} color="text.secondary" noWrap>
              {row.online
                ? `Online · ${abas(row.sessoes.reduce((n, s) => n + s.abas.length, 0))}`
                : row.ultimoAcesso
                  ? `Visto ${tempoRelativo(row.ultimoAcesso)}`
                  : '—'}
              {row.bloqueada ? ' · conta bloqueada' : ''}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      // um mini-card por aparelho: o que ele é e o que está fazendo agora
      field: 'sessoes',
      headerName: 'Sessões',
      flex: 2.4,
      minWidth: 420,
      sortable: false,
      renderCell: ({ row }) => {
        const { visiveis, ocultas } = dividir(row);
        return (
          <Stack direction="row" spacing="6px" alignItems="center" height="100%" minWidth={0} overflow="hidden">
            {visiveis.map((s) => (
              <MiniCardSessao key={s.id} sessao={s} numero={numeroDa(row, s)} />
            ))}
            {ocultas.length > 0 && (
              <Tooltip
                title={ocultas
                  .map(
                    (s) =>
                      `Sessão ${numeroDa(row, s)} · ${nomeDoAparelho(s)} · ${s.lastIp ?? '?'} · ${
                        s.online ? 'online' : `uso ${tempoRelativo(s.lastSeenAt)}`
                      }`
                  )
                  .join('\n')}
                componentsProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}
              >
                <Stack
                  alignItems="center"
                  justifyContent="center"
                  sx={{
                    flex: '0 0 68px',
                    py: 0.5,
                    borderRadius: 1.5,
                    border: `1px solid ${theme.palette.divider}`,
                    bgcolor: alpha(theme.palette.text.primary, 0.045),
                  }}
                >
                  <Typography fontSize={12} fontWeight={800}>
                    +{ocultas.length}
                  </Typography>
                  <Typography fontSize={11} color="text.secondary" lineHeight={1.3}>
                    {ocultas.length === 1 ? 'sessão' : 'sessões'}
                  </Typography>
                </Stack>
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
    {
      // o IP de cada sessão, na mesma ordem dos cards
      field: 'ips',
      headerName: 'IP por sessão',
      flex: 1,
      minWidth: 190,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack justifyContent="center" spacing={0.75} height="100%" minWidth={0}>
          {dividir(row).visiveis.map((s) => {
            const mudou = !!s.ip && !!s.lastIp && s.ip !== s.lastIp;
            return (
              <Tooltip
                key={s.id}
                title={`Sessão ${numeroDa(row, s)} · ${nomeDoAparelho(s)}${s.minha ? ' · esta sessão' : ''}${
                  s.ips.length > 1 ? ` · IPs usados: ${s.ips.join(', ')}` : ''
                }${mudou ? ` · login foi de ${s.ip}` : ''}`}
              >
                <Stack direction="row" spacing={1} alignItems="center" minWidth={0} height={20}>
                  <NumeroSessao sessao={s} numero={numeroDa(row, s)} />
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: MONO,
                      fontSize: 12,
                      fontWeight: s.minha ? 700 : 500,
                      color: s.minha ? 'primary.main' : 'text.primary',
                    }}
                  >
                    {s.lastIp ?? '—'}
                  </Typography>
                  {mudou && <WarningAmberRounded sx={{ fontSize: 14, color: 'warning.main', flexShrink: 0 }} />}
                  {s.ips.length > 1 && (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`+${s.ips.length - 1} IP`}
                      sx={{ height: 18, fontSize: 10, '& .MuiChip-label': { px: 0.6 } }}
                    />
                  )}
                </Stack>
              </Tooltip>
            );
          })}
        </Stack>
      ),
    },
    {
      field: 'alertas',
      headerName: 'Segurança',
      width: 140,
      sortComparator: (a, b) => a.length - b.length,
      renderCell: ({ row }) => {
        const nivel = pior(row.alertas);
        return (
          <Stack direction="row" alignItems="center" height="100%">
            {nivel ? (
              <Tooltip
                title={row.alertas.map((a) => `• ${a.titulo}`).join('\n')}
                componentsProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}
              >
                <span>
                  <CustomChip
                    size="small"
                    icon={<GppBad />}
                    label={row.alertas.length === 1 ? '1 alerta' : `${row.alertas.length} alertas`}
                    customColor={cor[nivel]}
                    sx={{ fontWeight: 600 }}
                  />
                </span>
              </Tooltip>
            ) : (
              <CustomChip
                size="small"
                icon={<GppGood />}
                label="Normal"
                customColor={theme.palette.chips.success}
              />
            )}
          </Stack>
        );
      },
    },
    {
      field: 'acoes',
      headerName: '',
      width: 56,
      sortable: false,
      align: 'right',
      renderCell: () => (
        <Stack direction="row" alignItems="center" justifyContent="flex-end" height="100%">
          <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
        </Stack>
      ),
    },
  ];

  return (
    <>
      <StatusCards cards={cards} isLoading={carregando && !data} />

      {aba === 'sessoes' ? (
        <>
          <Paper sx={{ ...superficieSx, ...barraLarguraCheiaNoCelularSx, p: 1.5, mb: 2 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
              <TextField
                size="small"
                placeholder="Buscar pessoa, IP, aparelho ou tela"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                sx={{ flex: 1, minWidth: { md: 240 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search sx={{ fontSize: 20, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                  endAdornment: busca ? (
                    <InputAdornment position="end">
                      <Close sx={{ fontSize: 18, cursor: 'pointer' }} onClick={() => setBusca('')} />
                    </InputAdornment>
                  ) : undefined,
                }}
              />
              <NavTabs
                bare
                iconesNoCelular
                value={filtro}
                onChange={setFiltro}
                options={[
                  { value: 'todos', label: 'Todos', icon: <People sx={{ fontSize: 18 }} />, contagem: contar('todos') },
                  { value: 'online', label: 'Online', icon: <Wifi sx={{ fontSize: 18 }} />, contagem: contar('online') },
                  { value: 'inativos', label: 'Inativos', icon: <WifiOff sx={{ fontSize: 18 }} />, contagem: contar('inativos') },
                  { value: 'alerta', label: 'Com alerta', icon: <GppMaybe sx={{ fontSize: 18 }} />, contagem: contar('alerta') },
                ]}
              />
              {/* no celular, uma linha própria: o "Ao vivo" de um lado, o pânico do outro */}
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                justifyContent="space-between"
                flexShrink={0}
              >
                {/* o painel só muda pelo socket: caiu, avisa que está parado */}
                <Tooltip
                  title={
                    aoVivo
                      ? 'Atualiza sozinho a cada login, aba aberta ou fechada e sessão encerrada'
                      : 'Sem conexão em tempo real: o painel volta a atualizar quando ela voltar'
                  }
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexShrink={0}
                    px={0.5}
                  >
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: corDoVivo,
                        ...(aoVivo && {
                          '@keyframes pulsarAoVivo': {
                            '0%': { boxShadow: `0 0 0 0 ${alpha(corDoVivo, 0.5)}` },
                            '70%': { boxShadow: `0 0 0 8px ${alpha(corDoVivo, 0)}` },
                            '100%': { boxShadow: `0 0 0 0 ${alpha(corDoVivo, 0)}` },
                          },
                          animation: 'pulsarAoVivo 2s ease-out infinite',
                          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                        }),
                      }}
                    />
                    <Typography fontSize={12} fontWeight={700} sx={{ color: corDoVivo }}>
                      {aoVivo ? 'Ao vivo' : 'Reconectando'}
                    </Typography>
                    {data && (
                      <Typography fontSize={12} color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {new Date(data.geradoEm).toLocaleTimeString('pt-BR')}
                      </Typography>
                    )}
                  </Stack>
                </Tooltip>
                {onPanico && (
                  <Button
                    variant="contained"
                    color="error"
                    size="small"
                    disableElevation
                    startIcon={<GppBad />}
                    onClick={onPanico}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      // o tema pinta todo botão cheio com a cor de botão e ignora o `color`
                      bgcolor: 'error.main',
                      color: 'error.contrastText',
                      '&:hover': { bgcolor: 'error.dark' },
                    }}
                  >
                    Encerrar todas
                  </Button>
                )}
              </Stack>
            </Stack>
          </Paper>
          <Card
            sx={{
              ...cardTabelaSx,
              // o lugar da barra flutuante no fim da página (ver a lista de Usuários)
              mb: marcadas.length ? { xs: 5.5, sm: 6.5 } : 0,
            }}
          >
            <BarraDeSelecao
              quantos={marcadas.length}
              rotuloDaRegiao="Pessoas selecionadas"
              acao={{
                rotulo: `Encerrar ${sessoesMarcadas.length === 1 ? '1 sessão' : `${sessoesMarcadas.length} sessões`}`,
                rotuloCurto: 'Encerrar',
                icone: <Logout />,
                onClick: () => setConfirmando(true),
              }}
              onLimpar={() => setSelecionados([])}
            />
            <DataGrid
              rows={usuarios}
              columns={columns}
              loading={carregando && !data}
              getRowId={(row) => row.id}
              rowHeight={64}
              // marcar é pela caixa; o clique no resto da linha abre a gaveta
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
              sx={{ ...dataGridSx(theme), '& .MuiDataGrid-row': { cursor: 'pointer' } }}
              initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
              pageSizeOptions={[25, 50, 100]}
              autoHeight
              slots={{
                noRowsOverlay: () => (
                  <Stack height="100%" alignItems="center" justifyContent="center" py={5}>
                    <Devices sx={{ fontSize: 34, color: 'text.disabled' }} />
                    <Typography color="text.secondary">Nenhuma sessão aberta</Typography>
                  </Stack>
                ),
              }}
            />
          </Card>
          <ConfirmModal
            open={confirmando}
            onClose={() => setConfirmando(false)}
            onConfirm={encerrarMarcadas}
            confirmLabel="Encerrar"
            title={sessoesMarcadas.length === 1 ? 'Encerrar 1 sessão?' : `Encerrar ${sessoesMarcadas.length} sessões?`}
            message={`${
              marcadas.length === 1 ? marcadas[0].name : `${marcadas.length} pessoas`
            } saem desses aparelhos na próxima ação e precisam entrar de novo.${
              euEntre ? ' A sua sessão atual fica de fora: para ela existe o Sair.' : ''
            }`}
            alerta="Encerrar não bloqueia a conta: a pessoa pode entrar de novo com a senha. Para impedir, bloqueie a conta em Usuários."
          />
        </>
      ) : (
        <Stack spacing={1}>
          {!alertas.length && (
            <Paper sx={{ ...superficieSx, p: 5, textAlign: 'center' }}>
              <GppGood sx={{ fontSize: 34, color: 'success.main' }} />
              <Typography color="text.secondary">
                Nada fora do normal nas sessões abertas e nos logins das últimas 24h
              </Typography>
            </Paper>
          )}
          {alertas.map((a, i) => (
            <Paper
              key={`${a.tipo}:${a.sessionId ?? a.userId ?? i}`}
              sx={{ ...superficieSx, p: 2, borderLeft: `4px solid ${cor[a.nivel]}` }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                alignItems={{ sm: 'center' }}
              >
                <CustomChip
                  size="small"
                  label={ROTULO_DO_NIVEL[a.nivel]}
                  customColor={cor[a.nivel]}
                  sx={{ alignSelf: 'flex-start', minWidth: 64 }}
                />
                <Box flex={1} minWidth={0}>
                  <Typography fontSize={14} fontWeight={600}>
                    {a.titulo}
                  </Typography>
                  <Typography fontSize={13} color="text.secondary">
                    {a.detalhe}
                  </Typography>
                </Box>
                {a.user && (
                  <ButtonBase
                    onClick={() => onAbrir(a.user!)}
                    sx={{ borderRadius: 2, px: 1, py: 0.5, gap: 1 }}
                  >
                    <UserAvatar
                      name={a.user.name}
                      photoUrl={a.user.photoUrl}
                      sx={{ width: 26, height: 26, fontSize: 11 }}
                    />
                    <Typography fontSize={13}>{a.user.name}</Typography>
                  </ButtonBase>
                )}
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </>
  );
}

export { PainelDeSessoes };
