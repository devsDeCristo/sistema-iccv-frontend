import { useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  Divider,
  Drawer,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AddCircleOutline,
  Close,
  DeleteOutline,
  EditOutlined,
  East,
  History,
} from '@mui/icons-material';
import { DataGrid, GridColDef, ptBR } from '@mui/x-data-grid';
import CustomChip from '../../../../components/customChip';
import {
  cardTabelaSx,
  dataGridSx,
  barraLarguraCheiaNoCelularSx,
  superficieSx,
} from '../../../../components/listPageStyles';
import { StatusCard, StatusCards } from '../../../../components/statusCards';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatDateTime, tempoRelativo } from '../../../../utils';
import { useGetUsers } from '../../users/api/getUsers';
import { User } from '../../../../types/user';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import {
  LogAction,
  LogChange,
  LogOperation,
  LogPerson,
  ResumoDaSessao,
  useGetLogOperations,
  useGetLogs,
} from '../api/getLogs';
import {
  ACTION_CHIP_TONE,
  ACTION_OPTIONS,
  DEFAULT_PERIOD_HOURS,
  MODEL_OPTIONS,
} from '../constants';
import { propsDeSelectDeFiltro } from '../../../../components/filtroDeLista';
import { BotaoDaPessoa } from './botaoDaPessoa';
import { CelulaDaSessao } from './celulaDaSessao';

const PAGE_SIZE = 25;

/** Campos que cabem na célula antes de virar "+N" — o resto abre no painel */
const CHANGES_VISIVEIS = 2;

/**
 * Uma linha do antes/depois.
 *
 * Criação e remoção não mostram seta: em "— → Betel" a metade vazia só ocupa
 * espaço. O valor que saiu fica riscado, o que entrou fica em destaque.
 */
function Mudanca({ change }: { change: LogChange }) {
  const criou = change.before === '—';
  const removeu = change.after === '—';

  return (
    <Stack direction="row" spacing={0.75} alignItems="baseline" minWidth={0}>
      <Typography
        fontSize={11}
        color="text.secondary"
        sx={{
          flexShrink: 0,
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        {change.label}
      </Typography>

      {!criou && (
        <Typography
          fontSize={12}
          color="text.disabled"
          noWrap
          sx={{ textDecoration: removeu ? 'line-through' : 'none' }}
        >
          {change.before}
        </Typography>
      )}

      {!criou && !removeu && (
        <East sx={{ fontSize: 11, color: 'text.disabled', flexShrink: 0 }} />
      )}

      {!removeu && (
        <Typography fontSize={12} fontWeight={600} noWrap>
          {change.after}
        </Typography>
      )}
    </Stack>
  );
}

/**
 * Quem recebeu a ação. Mostra o primeiro nome com avatar e conta o resto: um
 * `deleteMany` derruba até 28 vínculos de uma vez, e a lista inteira na célula
 * empurraria a coluna de conteúdo para fora da tela. O painel lateral abre
 * todos.
 */
function Atingidos({ targets }: { targets: LogPerson[] }) {
  if (targets.length === 0) {
    return (
      <Typography fontSize={13} color="text.disabled">
        —
      </Typography>
    );
  }

  const [primeiro] = targets;
  const restantes = targets.length - 1;

  return (
    <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
      <UserAvatar
        name={primeiro.name}
        photoUrl={primeiro.photoUrl}
        sx={{ width: 30, height: 30, fontSize: 12 }}
      />
      <Box minWidth={0}>
        <Typography fontSize={13} noWrap>
          {primeiro.name}
        </Typography>
        {restantes > 0 && (
          <Typography fontSize={11} color="text.secondary">
            e mais {restantes}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

/** As últimas `horas`, até agora */
const ultimasHoras = (horas: number) =>
  ({
    de: new Date(Date.now() - horas * 60 * 60 * 1000),
    ate: null,
  }) satisfies Intervalo;

/** Cor do chip por família de ação: criar, alterar e remover */
function useCorDaAcao() {
  const theme = useTheme();
  return (acao: string, semMudanca: boolean) => {
    // save que não mexeu em nada não é edição: pintar de azul junto com as
    // alterações de verdade era o que fazia a linha se contradizer
    if (semMudanca) return theme.palette.text.disabled;

    const tom = ACTION_CHIP_TONE[acao] ?? 'info';
    if (tom === 'success') return theme.palette.chips.success;
    if (tom === 'error') return theme.palette.chips.canceled;
    return theme.palette.chips.info;
  };
}

/**
 * Uma ação com o antes e o depois de cada escrita, no painel lateral. Abre
 * pela linha do Registro de Atividades e pela linha do tempo do controle de
 * acesso.
 */
function DetalheDaAtividade({
  detalhe,
  onClose,
}: {
  detalhe: LogAction | null | undefined;
  onClose: () => void;
}) {
  const corDaAcao = useCorDaAcao();

  return (
      <Drawer
        anchor="right"
        open={!!detalhe}
        onClose={onClose}
        PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3 } }}
      >
        {detalhe && (
          <Stack spacing={2.5}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Box minWidth={0}>
                <Typography fontSize={18} fontWeight={600}>
                  {detalhe.operationLabel ??
                    `${detalhe.actionLabel} · ${detalhe.modelLabel}`}
                </Typography>
                {detalhe.entriesCount > 1 && (
                  <Typography fontSize={12} color="text.secondary">
                    {detalhe.entriesCount} escritas em {detalhe.tablesCount}{' '}
                    {detalhe.tablesCount === 1 ? 'tabela' : 'tabelas'}
                  </Typography>
                )}
                {/* a rota crua: o painel é do dev, e é por ela que ele acha o
                    controller que executou a ação */}
                {detalhe.operation && (
                  <Typography
                    fontSize={11}
                    color="text.disabled"
                    sx={{ fontFamily: 'monospace', mt: 0.25 }}
                  >
                    {detalhe.operation}
                  </Typography>
                )}
              </Box>
              <IconButton onClick={onClose} size="small">
                <Close />
              </IconButton>
            </Stack>

            {detalhe.foraDeSessao && (
              <Alert severity="error">
                <strong>Alteração fora de sessão.</strong> Ninguém estava logado
                e a rota não é um fluxo público (cadastro, login, esqueci a
                senha): é uma rota sem proteção sendo usada de fora, ou um erro.
                Veja a rota acima.
              </Alert>
            )}

            <Stack direction="row" spacing={1.5} alignItems="center">
              <UserAvatar
                name={detalhe.actorName}
                photoUrl={detalhe.actorPhotoUrl}
                sx={{ width: 38, height: 38 }}
              />
              <Box>
                <Typography fontSize={14} fontWeight={500}>
                  {detalhe.actorName}
                </Typography>
                <Typography fontSize={12} color="text.secondary">
                  {formatDateTime(detalhe.createdAt)} ·{' '}
                  {tempoRelativo(detalhe.createdAt)}
                </Typography>
              </Box>
            </Stack>

            {detalhe.targets.length > 0 && (
              <>
                <Divider />
                <Box>
                  <Typography
                    fontSize={11}
                    color="text.secondary"
                    sx={{
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      mb: 1,
                    }}
                  >
                    Quem recebeu a ação
                  </Typography>
                  <Stack spacing={1}>
                    {detalhe.targets.map((target) => (
                      <Stack
                        key={target.id}
                        direction="row"
                        spacing={1.25}
                        alignItems="center"
                      >
                        <UserAvatar
                          name={target.name}
                          photoUrl={target.photoUrl}
                          disablePreview
                          sx={{ width: 26, height: 26, fontSize: 11 }}
                        />
                        <Typography fontSize={14}>{target.name}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              </>
            )}

            <Divider />

            {/* uma seção por escrita: é onde as outras tabelas da ação
                aparecem, cada uma com o que mudou nela */}
            <Stack spacing={2.5}>
              {detalhe.entries.map((entry) => (
                <Box key={entry.id}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    mb={entry.changes.length > 0 ? 1 : 0}
                  >
                    <CustomChip
                      label={entry.actionLabel}
                      customColor={corDaAcao(entry.action, entry.noChanges)}
                      size="small"
                    />
                    <Typography fontSize={14} fontWeight={500}>
                      {entry.modelLabel}
                    </Typography>
                  </Stack>

                  {entry.changes.length === 0 ? (
                    <Typography fontSize={13} color="text.disabled">
                      Sem campos para mostrar
                    </Typography>
                  ) : (
                    <Stack spacing={1.25}>
                      {entry.changes.map((change) => (
                        <Box key={change.field}>
                          <Typography
                            fontSize={11}
                            color="text.secondary"
                            sx={{
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                            }}
                          >
                            {change.label}
                          </Typography>
                          <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                          >
                            <Typography
                              fontSize={14}
                              color="text.disabled"
                              sx={{ textDecoration: 'line-through' }}
                            >
                              {change.before}
                            </Typography>
                            <East
                              sx={{ fontSize: 13, color: 'text.disabled' }}
                            />
                            <Typography fontSize={14} fontWeight={600}>
                              {change.after}
                            </Typography>
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              ))}
            </Stack>
          </Stack>
        )}
      </Drawer>
  );
}

function ListLogs({
  onAbrirPessoa,
  onAbrirSessao,
}: {
  /** só no controle de acesso do dev: abre a gaveta de quem fez a ação */
  onAbrirPessoa?: (pessoa: LogPerson) => void;
  /** a sessão em que a ação aconteceu: ativa vai para Sessões, encerrada mostra o histórico */
  onAbrirSessao?: (sessao: ResumoDaSessao, pessoa: LogPerson | null) => void;
} = {}) {
  const theme = useTheme();

  const [intervalo, setIntervalo] = useState<Intervalo>(() =>
    ultimasHoras(DEFAULT_PERIOD_HOURS)
  );
  const [usuario, setUsuario] = useState<User | null>(null);
  const [model, setModel] = useState('');
  const [action, setAction] = useState('');
  const [operacao, setOperacao] = useState<LogOperation | null>(null);
  const [page, setPage] = useState(0);
  const [detalhe, setDetalhe] = useState<LogAction | null>(null);

  const from = intervalo.de?.toISOString();
  const to = intervalo.ate?.toISOString();

  const { data, isFetching } = useGetLogs({
    from,
    to,
    userId: usuario?.id,
    model: model || undefined,
    action: action || undefined,
    operation: operacao?.value,
    page: page + 1,
    limit: PAGE_SIZE,
  });

  const { data: operacoes = [] } = useGetLogOperations();
  const { data: usersData = [] } = useGetUsers({});
  const usuarios = (Array.isArray(usersData) ? usersData : []) as User[];

  const items = (data?.items ?? []) as LogAction[];
  const resumo = data?.summary;

  const corDaAcao = useCorDaAcao();

  const cards: StatusCard[] = [
    {
      title: 'Ações no período',
      value: data?.total ?? 0,
      subtitle: 'Agrupadas por operação',
      icon: <History sx={{ fontSize: 20 }} />,
      color: theme.palette.primary.main,
    },
    {
      title: 'Criações',
      value: resumo?.created ?? 0,
      subtitle: 'Registros criados',
      icon: <AddCircleOutline sx={{ fontSize: 20 }} />,
      color: theme.palette.chips.success,
    },
    {
      title: 'Alterações',
      value: resumo?.updated ?? 0,
      subtitle: 'Registros editados',
      icon: <EditOutlined sx={{ fontSize: 20 }} />,
      color: theme.palette.chips.info,
    },
    {
      title: 'Remoções',
      value: resumo?.deleted ?? 0,
      subtitle: 'Registros apagados',
      icon: <DeleteOutline sx={{ fontSize: 20 }} />,
      color: theme.palette.chips.canceled,
    },
  ];

  const columns: GridColDef[] = [
    {
      field: 'createdAt',
      headerName: 'Quando',
      width: 165,
      renderCell: ({ row }) => (
        <Stack spacing={0} py={1}>
          <Typography fontSize={13}>{formatDateTime(row.createdAt)}</Typography>
          <Typography fontSize={11} color="text.secondary">
            {tempoRelativo(row.createdAt)}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'actorName',
      headerName: 'Quem fez',
      flex: 1,
      minWidth: 200,
      renderCell: ({ row }) => (
        <BotaoDaPessoa
          onAbrir={onAbrirPessoa}
          pessoa={
            row.actorId
              ? { id: row.actorId, name: row.actorName, photoUrl: row.actorPhotoUrl }
              : null
          }
        >
          <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
            <UserAvatar
              name={row.actorName}
              photoUrl={row.actorPhotoUrl}
              sx={{ width: 30, height: 30, fontSize: 12 }}
            />
            <Typography fontSize={13} noWrap>
              {row.actorName}
            </Typography>
          </Stack>
        </BotaoDaPessoa>
      ),
    },
    {
      field: 'targets',
      headerName: 'Quem recebeu',
      flex: 1,
      minWidth: 200,
      sortable: false,
      renderCell: ({ row }) => (
        <BotaoDaPessoa onAbrir={onAbrirPessoa} pessoa={row.targets[0] ?? null}>
          <Atingidos targets={row.targets} />
        </BotaoDaPessoa>
      ),
    },
    {
      field: 'sessao',
      headerName: 'Sessão',
      width: 180,
      sortable: false,
      renderCell: ({ row }) => (
        <CelulaDaSessao
          sessao={row.sessao}
          onAbrir={
            onAbrirSessao && row.sessao
              ? () =>
                  onAbrirSessao(
                    row.sessao,
                    row.actorId
                      ? { id: row.actorId, name: row.actorName, photoUrl: row.actorPhotoUrl }
                      : null
                  )
              : undefined
          }
        />
      ),
    },
    {
      field: 'actionLabel',
      headerName: 'Ação',
      width: 145,
      renderCell: ({ row }) =>
        row.foraDeSessao ? (
          <CustomChip
            label="Fora de sessão"
            title="Alteração sem ninguém logado, numa rota que não é pública: ataque ou erro"
            customColor={theme.palette.chips.canceled}
            size="small"
          />
        ) : (
          <CustomChip
            label={row.actionLabel}
            customColor={corDaAcao(row.action, row.noChanges)}
            size="small"
          />
        ),
    },
    {
      field: 'operationLabel',
      headerName: 'Operação',
      flex: 1,
      minWidth: 215,
      renderCell: ({ row }) => {
        /**
         * O que a pessoa mandou fazer, e não a tabela que isso mexeu: uma
         * inscrição, um cancelamento e uma chamada da lista de espera escrevem
         * nas mesmas duas tabelas, e antes as três diziam "Inscrição no
         * evento". Sem a rota — histórico antigo — a tabela volta a ser o nome
         * possível.
         */
        const nome = row.operationLabel ?? row.modelLabel;
        const outras = row.tablesCount - 1;

        const detalhe = [
          // não repete o nome quando a tabela principal se chama igual
          row.operationLabel && row.modelLabel !== row.operationLabel
            ? row.modelLabel
            : null,
          outras > 0
            ? `+${outras} ${outras === 1 ? 'tabela' : 'tabelas'}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ');

        return (
          <Stack spacing={0} py={1} minWidth={0}>
            <Typography fontSize={13} noWrap>
              {nome}
            </Typography>
            {detalhe && (
              <Typography fontSize={11} color="text.secondary" noWrap>
                {detalhe}
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      field: 'changes',
      headerName: 'Conteúdo',
      flex: 2,
      minWidth: 340,
      sortable: false,
      renderCell: ({ row }) => {
        const changes = row.changes as LogChange[];

        // o chip já diz "Salvou sem alterar"; repetir a explicação aqui era o
        // que deixava a linha confusa
        if (changes.length === 0) {
          return (
            <Typography fontSize={13} color="text.disabled">
              —
            </Typography>
          );
        }

        const restantes = changes.length - CHANGES_VISIVEIS;

        return (
          <Stack spacing={0.25} py={1} minWidth={0}>
            {changes.slice(0, CHANGES_VISIVEIS).map((change) => (
              <Mudanca key={change.field} change={change} />
            ))}

            {restantes > 0 && (
              <Typography fontSize={11} color="primary" fontWeight={600}>
                +{restantes} {restantes === 1 ? 'campo' : 'campos'}
              </Typography>
            )}
          </Stack>
        );
      },
    },
  ];

  const trocarIntervalo = (valor: Intervalo) => {
    setIntervalo(valor);
    setPage(0);
  };

  return (
    <>
      <StatusCards cards={cards} isLoading={isFetching && !data} />

      <Paper
        sx={{ ...superficieSx, ...barraLarguraCheiaNoCelularSx, p: 2, mb: 2 }}
      >
        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
        >
          <SeletorDeIntervalo
            value={intervalo}
            onChange={trocarIntervalo}
            semFim="agora"
            disableFuture
          />

          <Autocomplete
            size="small"
            sx={{ width: 220 }}
            options={usuarios}
            value={usuario}
            onChange={(_, value) => {
              setUsuario(value);
              setPage(0);
            }}
            getOptionLabel={(option) => option.fullName ?? ''}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderOption={(props, option) => (
              <Box component="li" {...props} key={option.id}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <UserAvatar
                    name={option.fullName}
                    photoUrl={option.profilePhotoUrl}
                    disablePreview
                    sx={{ width: 26, height: 26, fontSize: 11 }}
                  />
                  <Typography fontSize={14}>{option.fullName}</Typography>
                </Stack>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Usuário"
                placeholder="Feito por ela ou sobre ela"
              />
            )}
          />

          {/* lista longa e de nomes parecidos: um select obrigaria a percorrer
              quase quarenta linhas para achar "Inscrição no evento" */}
          <Autocomplete
            size="small"
            sx={{ width: 200 }}
            options={operacoes}
            value={operacao}
            onChange={(_, value) => {
              setOperacao(value);
              setPage(0);
            }}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) =>
              option.value === value.value
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Operação"
                placeholder="O que foi feito"
              />
            )}
          />

          <TextField
            select
            {...propsDeSelectDeFiltro}
            size="small"
            label="Tabela"
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              setPage(0);
            }}
            sx={{ width: 150 }}
          >
            <MenuItem value="">Todas</MenuItem>
            {MODEL_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            {...propsDeSelectDeFiltro}
            size="small"
            label="Ação"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
            sx={{ width: 130 }}
          >
            <MenuItem value="">Todas</MenuItem>
            {ACTION_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      <Card sx={cardTabelaSx}>
        <DataGrid
          rows={items}
          columns={columns.map((coluna) => ({ ...coluna, sortable: false }))}
          loading={isFetching}
          getRowId={(row) => row.id}
          rowHeight={72}
          disableRowSelectionOnClick
          onRowClick={({ row }) => setDetalhe(row as LogAction)}
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
          sx={{
            ...dataGridSx(theme),
            '& .MuiDataGrid-row': { cursor: 'pointer' },
          }}
          // a página tem só 25 de milhares: ordenar ou filtrar pelo cabeçalho
          // mexia só nelas e parecia valer para tudo. Quem filtra são os
          // campos acima, no servidor
          disableColumnFilter
          // a tabela tem milhares de linhas: quem pagina é o servidor
          paginationMode="server"
          rowCount={data?.total ?? 0}
          paginationModel={{ page, pageSize: PAGE_SIZE }}
          onPaginationModelChange={(modelo) => setPage(modelo.page)}
          pageSizeOptions={[PAGE_SIZE]}
          autoHeight
          slots={{
            noRowsOverlay: () => (
              <Stack
                height="100%"
                alignItems="center"
                justifyContent="center"
                spacing={1}
                py={5}
              >
                <History sx={{ fontSize: 34, color: 'text.disabled' }} />
                <Typography color="text.secondary">
                  Nenhuma atividade no período
                </Typography>
                {!intervalo.ate &&
                  !!intervalo.de &&
                  intervalo.de > ultimasHoras(24 * 7).de && (
                    // dia parado é comum, e o padrão de 24 h volta vazio: o
                    // caminho de saída fica a um clique
                    <Button
                      size="small"
                      onClick={() => trocarIntervalo(ultimasHoras(24 * 7))}
                    >
                      Ampliar para 7 dias
                    </Button>
                  )}
              </Stack>
            ),
          }}
        />
      </Card>

      {/* O painel não busca nada: a listagem já traz o conteúdo inteiro, e o
          "+N campos" da célula precisava de algum lugar para abrir */}
      <DetalheDaAtividade detalhe={detalhe} onClose={() => setDetalhe(null)} />
    </>
  );
}

export { ListLogs, DetalheDaAtividade };
