import { ReactElement, ReactNode, useMemo, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  Divider,
  Drawer,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from '@mui/material';
import {
  AccessTime,
  Close,
  Computer,
  DevicesOther,
  EditNote,
  GppBad,
  GppGood,
  HourglassEmpty,
  Login,
  LoginOutlined,
  Logout,
  NoAccounts,
  PhoneIphone,
  TabletMac,
  Visibility,
  WarningAmber,
  WarningAmberRounded,
  WifiOff,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { NavTabs } from '../../../../components/navTabs';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatDateTime, tempoRelativo } from '../../../../utils';
import { handleResponseThrowError } from '../../../../utils/service';
import {
  Alerta,
  Evento,
  PessoaComSessao,
  Sessao,
  TipoDaLinha,
  useEncerrarSessoes,
  useEncerrarSessoesDaPessoa,
  useGetLinhaDoTempo,
} from '../api';
import { ROTULO_DO_NIVEL, useCorDoNivel } from './nivel';

const METODO: Record<Sessao['method'], string> = {
  PASSWORD: 'CPF e senha',
  GOOGLE: 'Google',
  SIGNUP: 'Cadastro',
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

const ICONE_DO_TIPO = {
  celular: PhoneIphone,
  tablet: TabletMac,
  computador: Computer,
  desconhecido: DevicesOther,
};

const nomeDoAparelho = (s: Sessao) =>
  [s.dispositivo.navegador, s.dispositivo.sistema].filter(Boolean).join(' / ') ||
  s.dispositivo.resumo ||
  'Aparelho não identificado';

/** Título de seção da gaveta, no estilo sobrelinha */
function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box>
      <Typography
        variant="overline"
        color="text.secondary"
        display="block"
        sx={{ fontWeight: 600, letterSpacing: 0.8, lineHeight: 2, mb: 1 }}
      >
        {titulo}
      </Typography>
      {children}
    </Box>
  );
}

/** Alertas numa lista neutra: só o rótulo do nível leva a cor */
function ListaAlertas({ alertas, embutida = false }: { alertas: Alerta[]; embutida?: boolean }) {
  const theme = useTheme();
  const cor = useCorDoNivel();
  return (
    <Box
      sx={
        embutida
          ? { borderTop: `1px solid ${theme.palette.divider}` }
          : {
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.text.primary, 0.045),
              overflow: 'hidden',
            }
      }
    >
      {alertas.map((a, i) => (
        <Stack
          key={`${a.tipo}-${i}`}
          direction="row"
          spacing={1.25}
          alignItems="flex-start"
          sx={{ px: 1.5, py: 0.9, borderTop: i ? `1px solid ${theme.palette.divider}` : 'none' }}
        >
          <GppBad sx={{ fontSize: 17, color: cor[a.nivel], mt: 0.2 }} />
          <Box flex={1} minWidth={0}>
            <Typography fontSize={13} fontWeight={600} lineHeight={1.4}>
              {a.titulo}
            </Typography>
            <Typography fontSize={12} color="text.secondary" lineHeight={1.4}>
              {a.detalhe}
            </Typography>
          </Box>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: 10.5,
              letterSpacing: 0.3,
              textTransform: 'uppercase',
              pt: 0.3,
              color: cor[a.nivel],
            }}
          >
            {ROTULO_DO_NIVEL[a.nivel]}
          </Typography>
        </Stack>
      ))}
    </Box>
  );
}

/** Ícone discreto de "mudou desde o login", com a explicação na dica */
function MudouDesdeLogin({ texto }: { texto: string }) {
  return (
    <Tooltip title={`Mudou durante a sessão. ${texto}.`}>
      <WarningAmberRounded sx={{ fontSize: 14, color: 'warning.main', alignSelf: 'center', flexShrink: 0 }} />
    </Tooltip>
  );
}

/** O ícone do aparelho (36px) mais o espaço até o texto */
const LARGURA_DO_ICONE = 48;

/**
 * Uma sessão (um aparelho): faixa com o número, o estado, o aparelho e o IP
 * de agora, o selo de segurança e o Encerrar; embaixo os alertas dela, os IPs
 * e navegadores quando variaram, a tela atual e os tempos.
 */
function CartaoDaSessao({
  sessao: s,
  numero,
  alertas,
  onEncerrar,
}: {
  sessao: Sessao;
  numero: number;
  alertas: Alerta[];
  onEncerrar: () => void;
}) {
  const theme = useTheme();
  const corNivel = useCorDoNivel();
  const nivel = (['alta', 'media', 'baixa'] as const).find((n) => alertas.some((a) => a.nivel === n));
  const corSelo = nivel ? corNivel[nivel] : theme.palette.chips.success;
  const corAparelho = s.minha
    ? theme.palette.primary.main
    : s.online
      ? theme.palette.chips.success
      : theme.palette.text.secondary;
  const Icone = ICONE_DO_TIPO[s.dispositivo.tipo];
  const trocouIp = !!s.ip && !!s.lastIp && s.ip !== s.lastIp;
  const escuro = theme.palette.mode === 'dark';

  const tempos: { icone: ReactNode; rotulo: string; dica: string }[] = [
    {
      icone: <LoginOutlined sx={{ fontSize: 13 }} />,
      rotulo: `login ${tempoRelativo(s.createdAt)} · ${METODO[s.method]}`,
      dica: formatDateTime(s.createdAt),
    },
    {
      icone: <AccessTime sx={{ fontSize: 13 }} />,
      rotulo: `uso ${tempoRelativo(s.lastSeenAt)}`,
      dica: `Último uso: ${formatDateTime(s.lastSeenAt)}`,
    },
    {
      icone: <HourglassEmpty sx={{ fontSize: 13 }} />,
      rotulo: `expira ${formatDateTime(s.expiresAt)}`,
      dica: 'O token desta sessão vence nesse horário',
    },
  ];

  const linhaLista = (rotulo: string, itens: ReactNode) => (
    <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ px: 1.5, py: 0.75 }}>
      <Typography color="text.secondary" sx={{ width: 84, flexShrink: 0, pt: 0.25, fontSize: 11.5 }}>
        {rotulo}
      </Typography>
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" minWidth={0}>
        {itens}
      </Stack>
    </Stack>
  );

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        overflow: 'hidden',
        borderColor: s.minha ? alpha(theme.palette.primary.main, 0.5) : 'divider',
        bgcolor: alpha(theme.palette.text.primary, escuro ? 0.045 : 0.03),
      }}
    >
      {/* no celular o selo e o Encerrar descem para uma linha própria: lado a
          lado com o texto, espremiam o aparelho e se sobrepunham */}
      <Stack
        direction="row"
        flexWrap="wrap"
        useFlexGap
        columnGap={1.5}
        rowGap={1}
        alignItems="center"
        sx={{
          px: 1.5,
          py: 1.25,
          bgcolor: escuro ? alpha('#000', 0.22) : alpha(theme.palette.text.primary, 0.05),
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            color: corAparelho,
            bgcolor: alpha(corAparelho, 0.1),
            border: `1px solid ${alpha(corAparelho, 0.3)}`,
          }}
        >
          <Icone sx={{ fontSize: 20 }} />
        </Box>
        <Box flex="1 1 0" minWidth={{ xs: `calc(100% - ${LARGURA_DO_ICONE}px)`, sm: 0 }}>
          <Stack direction="row" spacing={0.75} alignItems="center" minWidth={0}>
            <Typography noWrap sx={{ fontWeight: 800, letterSpacing: 0.3, fontSize: 11.5, flexShrink: 0 }}>
              Sessão {numero}
            </Typography>
            {s.online && (
              <Box
                sx={{ width: 6, height: 6, flexShrink: 0, borderRadius: '50%', bgcolor: theme.palette.chips.success }}
              />
            )}
            <Typography
              noWrap
              sx={{ fontWeight: 600, fontSize: 11.5, color: s.online ? theme.palette.chips.success : 'text.secondary' }}
            >
              {s.online
                ? s.abas.length
                  ? `Online agora · ${s.abas.length === 1 ? '1 aba' : `${s.abas.length} abas`}`
                  : 'Online agora · app'
                : `Inativa · último uso ${tempoRelativo(s.lastSeenAt)}`}
            </Typography>
            {s.minha && (
              <Chip
                size="small"
                color="primary"
                label="Esta sessão"
                sx={{ height: 16, fontSize: 10, flexShrink: 0, '& .MuiChip-label': { px: 0.75 } }}
              />
            )}
          </Stack>
          {/* sem espaço, o IP desce em vez de cortar o aparelho e ele ao meio */}
          <Stack direction="row" flexWrap="wrap" useFlexGap columnGap={1} alignItems="baseline" minWidth={0}>
            <Typography fontSize={14} noWrap sx={{ fontWeight: 700, lineHeight: 1.35, maxWidth: '100%' }}>
              {nomeDoAparelho(s)}
            </Typography>
            <Typography noWrap sx={{ fontFamily: MONO, fontSize: 12, color: 'text.secondary' }}>
              {s.lastIp ?? '—'}
            </Typography>
            {trocouIp && <MudouDesdeLogin texto={`Login foi do IP ${s.ip}`} />}
            {s.ipNovo && (
              <Chip
                size="small"
                variant="outlined"
                label="Rede nova"
                sx={{ height: 16, fontSize: 10, '& .MuiChip-label': { px: 0.75 } }}
              />
            )}
          </Stack>
        </Box>
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          justifyContent="space-between"
          sx={{
            alignSelf: { sm: 'flex-start' },
            flexShrink: 0,
            // no celular, alinhado com o texto, sob ele
            ml: { xs: `${LARGURA_DO_ICONE}px`, sm: 0 },
            width: { xs: `calc(100% - ${LARGURA_DO_ICONE}px)`, sm: 'auto' },
          }}
        >
          <Chip
            size="small"
            icon={nivel ? <GppBad /> : <GppGood />}
            label={nivel ? (alertas.length === 1 ? '1 alerta' : `${alertas.length} alertas`) : 'Normal'}
            sx={{
              height: 22,
              fontSize: 11.5,
              fontWeight: 700,
              bgcolor: alpha(corSelo, 0.12),
              color: corSelo,
              '& .MuiChip-icon': { color: 'inherit', fontSize: 15 },
            }}
          />
          <Tooltip title={s.minha ? 'Para sair desta sessão, use Sair' : 'Encerrar só este aparelho'}>
            <span>
              <Button
                size="small"
                color="error"
                variant="contained"
                disableElevation
                startIcon={<Logout sx={{ fontSize: '14px !important' }} />}
                disabled={s.minha}
                onClick={onEncerrar}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: 12, py: 0.125, px: 1.25, minHeight: 0, height: 24 }}
              >
                Encerrar
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {alertas.length > 0 && <ListaAlertas alertas={alertas} embutida />}

      {(s.ips.length > 1 || s.navegadores.length > 1) && (
        <Box sx={{ borderTop: `1px solid ${theme.palette.divider}` }}>
          {s.ips.length > 1 &&
            linhaLista(
              `IPs (${s.ips.length})`,
              s.ips.map((ip) => (
                <Chip
                  key={ip}
                  size="small"
                  variant="outlined"
                  color={s.ip && ip !== s.ip ? 'warning' : 'default'}
                  sx={{ height: 22, fontSize: 11.5 }}
                  label={
                    <span>
                      <Box component="span" sx={{ fontFamily: MONO }}>{ip}</Box>
                      {(ip === s.ip || ip === s.lastIp) && (
                        <Box component="span" sx={{ opacity: 0.6, ml: 0.75, fontSize: 11 }}>
                          {[ip === s.ip && 'login', ip === s.lastIp && 'atual'].filter(Boolean).join(' · ')}
                        </Box>
                      )}
                    </span>
                  }
                />
              ))
            )}
          {s.navegadores.length > 1 &&
            linhaLista(
              `Navegadores (${s.navegadores.length})`,
              s.navegadores.map((n, i) => (
                <Chip
                  key={n}
                  size="small"
                  variant="outlined"
                  color={i ? 'error' : 'default'}
                  sx={{ height: 22, fontSize: 11.5 }}
                  label={n}
                />
              ))
            )}
        </Box>
      )}

      {s.abas.length > 0 && (
        <Box sx={{ borderTop: `1px solid ${theme.palette.divider}` }}>
          {s.abas.map((aba, i) => {
            const outroIp = !!s.lastIp && !!aba.ip && aba.ip !== s.lastIp;
            return (
              <Stack
                key={aba.id}
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{
                  px: 1.5,
                  py: 0.75,
                  borderTop: i ? `1px solid ${theme.palette.divider}` : 'none',
                  ...(outroIp && { bgcolor: alpha(theme.palette.warning.main, 0.06) }),
                }}
              >
                <Box
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    flexShrink: 0,
                    bgcolor: theme.palette.chips.success,
                  }}
                />
                <Box flex={1} minWidth={0}>
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: 12.5, fontFamily: MONO }}>
                    {aba.pagina ?? 'Tela não informada'}
                  </Typography>
                  {outroIp && (
                    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'warning.main', mt: 0.25 }}>
                      <WarningAmberRounded sx={{ fontSize: 14 }} />
                      <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                        IP {aba.ip} diferente da sessão
                      </Typography>
                    </Stack>
                  )}
                </Box>
                <Tooltip
                  title={`Nesta tela desde ${formatDateTime(aba.paginaDesde)} · aba aberta desde ${formatDateTime(aba.conectadoEm)}`}
                >
                  <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: 11.5 }}>
                      nesta tela {tempoRelativo(aba.paginaDesde)}
                    </Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 11 }}>
                      aberta {tempoRelativo(aba.conectadoEm)}
                    </Typography>
                  </Box>
                </Tooltip>
              </Stack>
            );
          })}
        </Box>
      )}

      {!s.abas.length && s.lastPath && (
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{ px: 1.5, py: 0.75, borderTop: `1px solid ${theme.palette.divider}` }}
        >
          <Box
            sx={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, bgcolor: theme.palette.text.disabled }}
          />
          <Box flex={1} minWidth={0}>
            <Typography fontSize={12.5} fontWeight={600} noWrap>
              Última tela
            </Typography>
            <Typography color="text.secondary" noWrap sx={{ fontFamily: MONO, fontSize: 11 }}>
              {s.lastPath}
            </Typography>
          </Box>
        </Stack>
      )}

      <Stack
        direction="row"
        useFlexGap
        flexWrap="wrap"
        alignItems="center"
        sx={{
          px: 1.5,
          py: 0.5,
          columnGap: 1.5,
          borderTop: `1px solid ${theme.palette.divider}`,
          bgcolor: alpha(theme.palette.text.primary, 0.03),
        }}
      >
        {tempos.map((t) => (
          <Tooltip key={t.rotulo} title={t.dica}>
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'text.secondary' }}>
              {t.icone}
              <Typography sx={{ fontWeight: 500, fontSize: 11.5 }}>{t.rotulo}</Typography>
            </Stack>
          </Tooltip>
        ))}
      </Stack>
    </Paper>
  );
}

const ICONE_DO_EVENTO: Record<Evento['tipo'], ReactElement> = {
  login: <Login fontSize="small" />,
  login_falha: <WarningAmber fontSize="small" />,
  saida: <Logout fontSize="small" />,
  pagina: <Visibility fontSize="small" />,
  acao: <EditNote fontSize="small" />,
};

const FILTROS: { valor: TipoDaLinha; rotulo: string }[] = [
  { valor: 'acessos', rotulo: 'Entradas e saídas' },
  { valor: 'paginas', rotulo: 'Telas' },
  { valor: 'acoes', rotulo: 'Ações' },
];

/**
 * Eventos agrupados por dia: hora, ícone e cor por tipo. Ação abre o antes e
 * o depois. A linha do tempo da pessoa e o histórico de uma sessão usam esta
 * mesma lista.
 */
export function EventosPorDia({
  eventos,
  onAbrirAtividade,
}: {
  eventos: Evento[];
  onAbrirAtividade: (chave: string) => void;
}) {
  const theme = useTheme();
  const cor: Record<Evento['tipo'], string> = {
    login: theme.palette.chips.success,
    login_falha: theme.palette.chips.canceled,
    saida: theme.palette.text.secondary,
    pagina: theme.palette.chips.info,
    acao: theme.palette.chips.pending,
  };
  const porDia = useMemo(() => {
    const dias = new Map<string, Evento[]>();
    for (const e of eventos) {
      const dia = new Date(e.em).toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
      });
      dias.set(dia, [...(dias.get(dia) ?? []), e]);
    }
    return [...dias];
  }, [eventos]);

  return (
    <>
      {porDia.map(([dia, doDia]) => (
        <Box key={dia}>
          <Typography
            fontSize={11}
            fontWeight={700}
            letterSpacing="0.06em"
            color="text.secondary"
            textTransform="uppercase"
            mb={1}
          >
            {dia}
          </Typography>
          <Stack spacing={0.5}>
            {doDia.map((e) => (
              <ButtonBase
                key={e.id}
                disabled={!e.logId}
                onClick={() => e.logId && onAbrirAtividade(e.logId)}
                title={e.logId ? 'Ver o que mudou' : undefined}
                sx={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 1.5 }}
              >
                <Stack direction="row" spacing={1.25} alignItems="flex-start" width="100%">
                  <Typography
                    fontSize={12}
                    color="text.secondary"
                    width={42}
                    flexShrink={0}
                    pt={0.4}
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {new Date(e.em).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Typography>
                  <Box sx={{ color: cor[e.tipo], display: 'flex', pt: 0.25 }}>
                    {ICONE_DO_EVENTO[e.tipo]}
                  </Box>
                  <Box minWidth={0} flex={1}>
                    <Typography
                      fontSize={13}
                      sx={e.tipo === 'pagina' ? { fontFamily: MONO, fontSize: 12 } : {}}
                      noWrap
                      title={e.titulo}
                    >
                      {e.titulo}
                    </Typography>
                    {(e.detalhe || e.ip || e.dispositivo) && (
                      <Typography fontSize={11} color="text.secondary" noWrap>
                        {[e.detalhe, e.dispositivo, e.ip].filter(Boolean).join(' · ')}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </ButtonBase>
            ))}
          </Stack>
        </Box>
      ))}
    </>
  );
}

function LinhaDoTempo({
  userId,
  onAbrirAtividade,
}: {
  userId: string;
  onAbrirAtividade: (chave: string) => void;
}) {
  const [intervalo, setIntervalo] = useState<Intervalo>(() => ({
    de: new Date(Date.now() - 24 * 60 * 60 * 1000),
    ate: null,
  }));
  const [tipos, setTipos] = useState<TipoDaLinha[]>(['acessos', 'paginas', 'acoes']);
  const de = intervalo.de ?? new Date(Date.now() - 24 * 60 * 60 * 1000);
  const { data, isFetching, hasNextPage, fetchNextPage } = useGetLinhaDoTempo(
    userId,
    de,
    intervalo.ate,
    tipos
  );

  // a página seguinte repete o ms do cursor: os repetidos saem pelo id
  const eventos = useMemo(() => {
    const vistos = new Set<string>();
    return (data?.pages.flatMap((p) => p.eventos) ?? []).filter((e) =>
      vistos.has(e.id) ? false : (vistos.add(e.id), true)
    );
  }, [data]);

  const alternar = (valor: TipoDaLinha) =>
    setTipos((atual) =>
      atual.includes(valor) ? atual.filter((t) => t !== valor) : [...atual, valor]
    );

  return (
    <Stack spacing={2}>
      <SeletorDeIntervalo
        value={intervalo}
        onChange={setIntervalo}
        semFim="agora"
        disableFuture
      />
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {FILTROS.map((f) => (
          <Chip
            key={f.valor}
            label={f.rotulo}
            onClick={() => alternar(f.valor)}
            color={tipos.includes(f.valor) ? 'primary' : 'default'}
            variant={tipos.includes(f.valor) ? 'filled' : 'outlined'}
          />
        ))}
      </Stack>

      {!isFetching && !eventos.length && (
        <Typography color="text.secondary" textAlign="center" py={4}>
          Nada registrado no período
        </Typography>
      )}

      <EventosPorDia eventos={eventos} onAbrirAtividade={onAbrirAtividade} />

      {hasNextPage && (
        <Button onClick={() => fetchNextPage()} disabled={isFetching}>
          Carregar mais antigos
        </Button>
      )}
    </Stack>
  );
}

/**
 * Tudo de uma pessoa: os aparelhos com sessão aberta (cada um encerrável) e
 * a linha do tempo — por onde entrou, que telas abriu e o que mudou. Ação da
 * linha do tempo abre o antes e o depois (`onAbrirAtividade`).
 */
function GavetaDaPessoa({
  pessoa,
  alertas,
  onClose,
  onAbrirAtividade,
}: {
  pessoa: PessoaComSessao | null;
  alertas: Alerta[];
  onClose: () => void;
  onAbrirAtividade: (chave: string) => void;
}) {
  const theme = useTheme();
  const [aba, setAba] = useState<'sessoes' | 'linha'>('sessoes');
  const [confirmar, setConfirmar] = useState<
    { tipo: 'uma'; sessao: Sessao } | { tipo: 'todas' } | null
  >(null);
  const encerrar = useEncerrarSessoes();
  const encerrarTodas = useEncerrarSessoesDaPessoa();

  const temMinha = !!pessoa?.sessoes.some((s) => s.minha);
  const daPessoa = alertas.filter((a) => a.userId === pessoa?.id && !a.sessionId);

  const confirmarEncerramento = () => {
    if (!pessoa || !confirmar) return;
    const pedido =
      confirmar.tipo === 'uma'
        ? encerrar.mutateAsync([confirmar.sessao.id])
        : encerrarTodas.mutateAsync(pessoa.id);
    pedido
      .then(({ encerradas }) =>
        toast.success(
          encerradas === 1 ? 'Sessão encerrada' : `${encerradas} sessões encerradas`
        )
      )
      .catch(handleResponseThrowError())
      .finally(() => setConfirmar(null));
  };

  const escuro = theme.palette.mode === 'dark';
  const numeroDa = (sessao: Sessao) =>
    [...(pessoa?.sessoes ?? [])]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .findIndex((x) => x.id === sessao.id) + 1;

  return (
    <Drawer
      anchor="right"
      open={!!pessoa}
      onClose={onClose}
      transitionDuration={{ enter: 300, exit: 220 }}
      slotProps={{ backdrop: { sx: { backgroundColor: alpha('#000', escuro ? 0.62 : 0.34) } } }}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 660 },
          maxWidth: '100%',
          backgroundImage: 'none',
          borderRadius: { xs: 0, sm: '16px 0 0 16px' },
          border: 'none',
          boxShadow: `-28px 0 56px -36px ${alpha('#000', escuro ? 0.9 : 0.35)}`,
        },
      }}
    >
      {pessoa && (
        <Stack sx={{ height: '100%' }}>
          <Box
            sx={{
              p: 2.5,
              pb: 2,
              backgroundImage: `linear-gradient(160deg, ${alpha(
                pessoa.online ? theme.palette.chips.success : theme.palette.text.primary,
                pessoa.online ? 0.12 : 0.04
              )}, transparent 70%)`,
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              {/* online: um anel verde ao redor do avatar */}
              <UserAvatar
                name={pessoa.name}
                photoUrl={pessoa.photoUrl}
                disablePreview
                sx={{
                  width: 56,
                  height: 56,
                  fontSize: 22,
                  flexShrink: 0,
                  boxShadow: pessoa.online
                    ? `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 5px ${theme.palette.chips.success}`
                    : 'none',
                }}
              />
              <Box flex={1} minWidth={0}>
                <Typography variant="h6" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
                  {pessoa.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {pessoa.online
                    ? 'Usando o sistema agora'
                    : pessoa.ultimoAcesso
                      ? `Visto ${tempoRelativo(pessoa.ultimoAcesso)}`
                      : 'Sem sessão aberta'}
                </Typography>
                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
                  <Chip
                    size="small"
                    color={pessoa.online ? 'success' : 'default'}
                    variant={pessoa.online ? 'filled' : 'outlined'}
                    label={pessoa.online ? 'Online' : 'Offline'}
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    label={
                      pessoa.sessoes.length === 1
                        ? '1 sessão ativa'
                        : `${pessoa.sessoes.length} sessões ativas`
                    }
                  />
                  {pessoa.bloqueada && <Chip size="small" color="error" label="Conta bloqueada" />}
                  {temMinha && <Chip size="small" color="primary" label="Você" />}
                </Stack>
              </Box>
              <IconButton onClick={onClose} sx={{ alignSelf: 'flex-start' }} aria-label="Fechar">
                <Close />
              </IconButton>
            </Stack>
          </Box>

          <Box sx={{ px: 2.5, pt: 1, pb: 1.5 }}>
            <NavTabs
              value={aba}
              onChange={setAba}
              options={[
                { value: 'sessoes', label: 'Sessões', contagem: pessoa.sessoes.length },
                { value: 'linha', label: 'Linha do tempo' },
              ]}
              fullWidth
            />
          </Box>

          <Stack spacing={3} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2.5, pt: 1 }}>
            {aba === 'linha' ? (
              <LinhaDoTempo userId={pessoa.id} onAbrirAtividade={onAbrirAtividade} />
            ) : (
              <>
                {daPessoa.length > 0 && (
                  <Secao titulo={`Alertas do usuário (${daPessoa.length})`}>
                    <ListaAlertas alertas={daPessoa} />
                  </Secao>
                )}
                <Secao
                  titulo={pessoa.sessoes.length === 1 ? '1 sessão' : `${pessoa.sessoes.length} sessões`}
                >
                  {pessoa.sessoes.length === 0 ? (
                    <Stack
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        border: `1px dashed ${theme.palette.divider}`,
                        color: 'text.secondary',
                      }}
                    >
                      <WifiOff fontSize="small" />
                      <Typography variant="body2">
                        Nenhuma sessão ativa agora. Veja o que aconteceu na Linha do tempo.
                      </Typography>
                    </Stack>
                  ) : (
                    <Stack spacing={2}>
                      {[...pessoa.sessoes]
                        .sort((a, b) => numeroDa(a) - numeroDa(b))
                        .map((s) => (
                          <CartaoDaSessao
                            key={s.id}
                            sessao={s}
                            numero={numeroDa(s)}
                            alertas={alertas.filter((a) => a.sessionId === s.id)}
                            onEncerrar={() => setConfirmar({ tipo: 'uma', sessao: s })}
                          />
                        ))}
                    </Stack>
                  )}
                </Secao>
              </>
            )}
          </Stack>

          <Divider />
          <Box sx={{ p: 2 }}>
            <Tooltip title={temMinha ? 'A sua sessão neste navegador continua aberta' : ''}>
              <span>
                <Button
                  fullWidth
                  color="error"
                  variant="contained"
                  disableElevation
                  startIcon={<NoAccounts />}
                  disabled={!pessoa.sessoes.length || (temMinha && pessoa.sessoes.length === 1)}
                  onClick={() => setConfirmar({ tipo: 'todas' })}
                >
                  {temMinha ? 'Encerrar as outras sessões' : 'Encerrar todas as sessões'}
                </Button>
              </span>
            </Tooltip>
          </Box>
        </Stack>
      )}

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        onConfirm={confirmarEncerramento}
        confirmLabel="Encerrar"
        title={confirmar?.tipo === 'uma' ? 'Encerrar esta sessão?' : 'Encerrar as sessões?'}
        message={
          confirmar?.tipo === 'uma'
            ? `O aparelho "${confirmar.sessao.dispositivo.resumo ?? 'não identificado'}" sai na próxima ação e precisa entrar de novo.`
            : `${pessoa?.name ?? 'A pessoa'} sai de ${temMinha ? 'todos os outros aparelhos' : 'todos os aparelhos'} na próxima ação e precisa entrar de novo.`
        }
        alerta="Encerrar não bloqueia a conta: a pessoa pode entrar de novo com a senha. Para impedir, bloqueie a conta em Usuários."
      />
    </Drawer>
  );
}

export { GavetaDaPessoa };
