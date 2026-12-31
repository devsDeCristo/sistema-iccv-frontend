import { ReactNode, useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Card,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { EditNote } from '@mui/icons-material';
import { DataGrid, GridColDef, GridRowProps, ptBR } from '@mui/x-data-grid';
import { EsqueletoDaTabela } from '../../../../components/esqueletoDaTabela';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { propsDeSelectDeFiltro } from '../../../../components/filtroDeLista';
import {
  alturaAutomatica,
  cardTabelaSx,
} from '../../../../components/listPageStyles';
import { Intervalo } from '../../../../components/seletorDeIntervalo';
import { useVisao } from '../../../../components/trocaDeVisao';
import { User } from '../../../../types/user';
import { CaboSolto, doCabo, Plugue } from '../../sessoes/components/cabos';
import {
  cartao,
  cartaoQueAbre,
  ramo,
} from '../../sessoes/components/cartaoDaPessoa';
import { roxo } from '../../sessoes/components/celulas';
import { gradeSx } from '../../sessoes/components/grade';
import { TomadaDoResumo } from '../../sessoes/components/resumoEmTomadas';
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
  ACTION_OPTIONS,
  DEFAULT_PERIOD_HOURS,
  MODEL_OPTIONS,
} from '../constants';
import { caboDaAcao } from '../utils';
import { CelulaDaSessao } from './celulaDaSessao';
import { PessoaDoRegistro, Quando } from './celulas';
import { DetalheDaAtividade } from './detalheDaAtividade';
import {
  BarraDeFiltros,
  comIcone,
  daParaAmpliar,
  FiltroDePessoa,
  ultimasHoras,
} from './filtros';
import { SeloDaAcao } from './seloDaAcao';

/** Campos que cabem na linha antes de virar "+N" — o resto abre na janela */
const CHANGES_VISIVEIS = 2;

interface AberturasProps {
  /** só no controle de acesso do dev: abre a janela de quem fez a ação */
  onAbrirPessoa?: (pessoa: LogPerson) => void;
  /** a sessão em que a ação aconteceu: ativa vai para Sessões, encerrada mostra o histórico */
  onAbrirSessao?: (sessao: ResumoDaSessao, pessoa: LogPerson | null) => void;
}

const quemFez = ({
  actorId,
  actorName,
  actorPhotoUrl,
}: LogAction): LogPerson | null =>
  actorId ? { id: actorId, name: actorName, photoUrl: actorPhotoUrl } : null;

/**
 * Uma linha do antes/depois. Criação e remoção mostram um valor só: em
 * "— → Betel" a metade vazia só ocupa espaço.
 */
function Mudanca({ change }: { change: LogChange }) {
  const criou = change.before === '—';
  const removeu = change.after === '—';

  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={0.75}
      sx={{ minWidth: 0, maxWidth: '100%', color: 'text.secondary' }}
    >
      <Box component="span" sx={{ flexShrink: 0 }}>
        {change.label}
      </Box>
      {!criou && (
        <Typography
          component={removeu ? 's' : 'span'}
          noWrap
          sx={{ font: 'inherit' }}
        >
          {change.before}
        </Typography>
      )}
      {!criou && !removeu && (
        <Plugue width={16} height={8} style={{ flexShrink: 0 }} />
      )}
      {!removeu && (
        <Typography
          component="b"
          noWrap
          sx={{ font: 'inherit', fontWeight: 600, color: 'text.primary' }}
        >
          {change.after}
        </Typography>
      )}
    </Stack>
  );
}

/**
 * O que a pessoa mandou fazer, e não a tabela que isso mexeu: uma inscrição, um
 * cancelamento e uma chamada da lista de espera escrevem nas mesmas duas
 * tabelas. Sem a rota (histórico antigo) a tabela volta a ser o nome possível.
 */
function Operacao({ acao, onAbrir }: { acao: LogAction; onAbrir: () => void }) {
  const nome = acao.operationLabel ?? acao.modelLabel;
  const outras = acao.tablesCount - 1;
  const restantes = acao.changes.length - CHANGES_VISIVEIS;
  const apoio = [
    // não repete o nome quando a tabela principal se chama igual
    acao.modelLabel !== nome && acao.modelLabel,
    outras > 0 && `+${outras} ${outras === 1 ? 'tabela' : 'tabelas'}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Box sx={{ minWidth: 0, width: '100%', py: 1 }}>
      <ButtonBase
        onClick={(evento) => {
          evento.stopPropagation();
          onAbrir();
        }}
        title="Ver o que mudou"
        sx={{
          flexWrap: 'wrap',
          justifyContent: 'flex-start',
          columnGap: 1,
          maxWidth: '100%',
          borderRadius: 1,
          fontSize: 12,
          lineHeight: 1.4,
          textAlign: 'left',
          color: 'text.secondary',
        }}
      >
        <Typography
          component="strong"
          sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
        >
          {nome}
        </Typography>
        {apoio}
      </ButtonBase>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: 1.5,
          mt: 0.25,
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        {acao.changes.slice(0, CHANGES_VISIVEIS).map((change) => (
          <Mudanca key={change.field} change={change} />
        ))}
        {restantes > 0 && (
          <Box component="span" sx={{ fontWeight: 600, color: roxo }}>
            +{restantes} {restantes === 1 ? 'campo' : 'campos'}
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** A primeira pessoa e quantas mais: um "remover em lote" atinge dezenas */
const QuemRecebeu = ({
  targets,
  onAbrir,
}: {
  targets: LogPerson[];
  onAbrir?: (pessoa: LogPerson) => void;
}) =>
  targets.length ? (
    <PessoaDoRegistro pessoa={targets[0]} onAbrir={onAbrir}>
      {targets.length > 1 && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          e mais {targets.length - 1}
        </Typography>
      )}
    </PessoaDoRegistro>
  ) : (
    <Box component="span" sx={{ color: 'text.secondary' }}>
      —
    </Box>
  );

const SessaoDaAcao = ({
  acao,
  onAbrir,
}: {
  acao: LogAction;
  onAbrir: AberturasProps['onAbrirSessao'];
}) => {
  const { sessao } = acao;
  return (
    <CelulaDaSessao
      sessao={sessao}
      onAbrir={
        onAbrir && sessao ? () => onAbrir(sessao, quemFez(acao)) : undefined
      }
    />
  );
};

function CartaoDaAcao({
  row,
  onAbrir,
  onAbrirPessoa,
  onAbrirSessao,
}: GridRowProps & AberturasProps & { onAbrir: (acao: LogAction) => void }) {
  const acao = row as LogAction;
  const passo = { ...ramo, py: 0.75 };

  return (
    <Box
      role="row"
      onClick={() => onAbrir(acao)}
      sx={[doCabo(caboDaAcao(acao)), cartao, cartaoQueAbre, { pt: 1.5 }]}
    >
      <PessoaDoRegistro
        pessoa={quemFez(acao)}
        nome={acao.actorName}
        onAbrir={onAbrirPessoa}
      />
      <Box sx={{ py: 1.25 }}>
        <Box sx={passo}>
          <SeloDaAcao acao={acao} />
        </Box>
        {acao.targets.length > 0 && (
          <Box sx={passo}>
            <QuemRecebeu targets={acao.targets} onAbrir={onAbrirPessoa} />
          </Box>
        )}
      </Box>
      <Box sx={{ mb: 'auto', borderTop: 1, borderColor: 'divider' }}>
        <Operacao acao={acao} onAbrir={() => onAbrir(acao)} />
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        sx={{ py: 1, borderTop: 1, borderColor: 'divider' }}
      >
        <Quando em={acao.createdAt} />
        <Box sx={{ minWidth: 0, maxWidth: 180 }}>
          <SessaoDaAcao acao={acao} onAbrir={onAbrirSessao} />
        </Box>
      </Stack>
    </Box>
  );
}

const Esqueleto = () => (
  <EsqueletoDaTabela
    linhas={8}
    colunas={[
      { largura: 128, texto: 2 },
      { figura: [34, 34], texto: 1 },
      { largura: 160, selos: 1 },
      { figura: [34, 34], texto: 1 },
      { texto: 2 },
      { largura: 132, texto: 2 },
    ]}
  />
);

function ListLogs({
  topo,
  onAbrirPessoa,
  onAbrirSessao,
}: AberturasProps & {
  /** O cabeçalho da página, com os números daqui */
  topo: (tomadas: TomadaDoResumo[]) => ReactNode;
}) {
  const theme = useTheme();
  const { emCards, troca } = useVisao();
  const [intervalo, setIntervalo] = useState<Intervalo>(() =>
    ultimasHoras(DEFAULT_PERIOD_HOURS)
  );
  const [usuario, setUsuario] = useState<User | null>(null);
  const [model, setModel] = useState('');
  const [action, setAction] = useState('');
  const [operacao, setOperacao] = useState<LogOperation | null>(null);
  const [pagina, setPagina] = useState({ page: 0, pageSize: 25 });
  const [detalhe, setDetalhe] = useState<LogAction | null>(null);

  const { data, isFetching } = useGetLogs({
    from: intervalo.de?.toISOString(),
    to: intervalo.ate?.toISOString(),
    userId: usuario?.id,
    model: model || undefined,
    action: action || undefined,
    operation: operacao?.value,
    page: pagina.page + 1,
    limit: pagina.pageSize,
  });
  const { data: operacoes = [] } = useGetLogOperations();

  /** Mudou um filtro: volta para a primeira página */
  const filtrar =
    <T,>(mudar: (valor: T) => void) =>
    (valor: T) => {
      mudar(valor);
      setPagina((atual) => ({ ...atual, page: 0 }));
    };
  const quantos = [usuario, operacao, model, action].filter(Boolean).length;
  const limpar = () => {
    setUsuario(null);
    setOperacao(null);
    setModel('');
    filtrar(setAction)('');
  };

  const columns: GridColDef<LogAction>[] = [
    {
      field: 'createdAt',
      headerName: 'Quando',
      width: 132,
      renderCell: ({ row }) => <Quando em={row.createdAt} />,
    },
    {
      field: 'actorName',
      headerName: 'Quem fez',
      flex: 0.8,
      minWidth: 140,
      renderCell: ({ row }) => (
        <PessoaDoRegistro
          pessoa={quemFez(row)}
          nome={row.actorName}
          onAbrir={onAbrirPessoa}
        />
      ),
    },
    {
      // o cabo vai de quem fez até quem recebeu
      field: 'actionLabel',
      headerName: 'Ação',
      width: 176,
      renderCell: ({ row }) => {
        const chega = row.targets.length > 0;
        return (
          <Box
            sx={[
              doCabo(caboDaAcao(row)),
              {
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                minHeight: 46,
                pr: 3,
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  left: 4,
                  right: chega ? 34 : '50%',
                  top: 'calc(50% - 2px)',
                  height: 4,
                  borderRadius: '2px 0 0 2px',
                  background: row.foraDeSessao
                    ? 'repeating-linear-gradient(90deg, var(--cabo) 0 8px, transparent 8px 13px)'
                    : 'var(--cabo)',
                },
              },
            ]}
          >
            <SeloDaAcao acao={row} />
            {chega && (
              <Plugue
                style={{
                  position: 'absolute',
                  right: 2,
                  top: 'calc(50% - 8px)',
                }}
              />
            )}
          </Box>
        );
      },
    },
    {
      field: 'targets',
      headerName: 'Quem recebeu',
      flex: 0.8,
      minWidth: 140,
      renderCell: ({ row }) => (
        <QuemRecebeu targets={row.targets} onAbrir={onAbrirPessoa} />
      ),
    },
    {
      field: 'operationLabel',
      headerName: 'Operação e conteúdo',
      flex: 1.6,
      minWidth: 220,
      renderCell: ({ row }) => (
        <Box sx={[doCabo(caboDaAcao(row)), { width: '100%' }]}>
          <Operacao acao={row} onAbrir={() => setDetalhe(row)} />
        </Box>
      ),
    },
    {
      field: 'sessao',
      headerName: 'Sessão',
      width: 148,
      renderCell: ({ row }) => (
        <SessaoDaAcao acao={row} onAbrir={onAbrirSessao} />
      ),
    },
  ];

  // estável: criado a cada render, o DataGrid remontaria os cards
  const Cartao = useMemo(
    () =>
      function Cartao(props: GridRowProps) {
        return (
          <CartaoDaAcao
            {...props}
            onAbrir={setDetalhe}
            onAbrirPessoa={onAbrirPessoa}
            onAbrirSessao={onAbrirSessao}
          />
        );
      },
    [onAbrirPessoa, onAbrirSessao]
  );

  const semNada = () => (
    <EstadoVazio
      solto
      desenho={<CaboSolto />}
      titulo="Nenhuma atividade no período"
      acao={
        quantos > 0 ? (
          <Button variant="outlined" size="large" onClick={limpar}>
            Limpar filtros
          </Button>
        ) : (
          daParaAmpliar(intervalo) && (
            <Button
              variant="outlined"
              size="large"
              onClick={() => filtrar(setIntervalo)(ultimasHoras(24 * 7))}
            >
              Ampliar para 7 dias
            </Button>
          )
        )
      }
    />
  );

  const selects = [
    {
      rotulo: 'Tabela',
      todas: 'Todas as tabelas',
      valor: model,
      mudar: setModel,
      opcoes: MODEL_OPTIONS,
    },
    {
      rotulo: 'Ação',
      todas: 'Todas as ações',
      valor: action,
      mudar: setAction,
      opcoes: ACTION_OPTIONS,
    },
  ];

  return (
    <>
      {topo([
        {
          valor: data?.total,
          rotulo: 'ações no período',
          dica: 'Agrupadas por operação',
          cor: '#8B5CF6',
        },
        {
          valor: data?.summary.created,
          rotulo: 'registros criados',
          dica: 'Criações no período',
          cor: '#0FA58A',
        },
        {
          valor: data?.summary.updated,
          rotulo: 'registros alterados',
          dica: 'Alterações no período',
          cor: '#2F8FE0',
        },
        {
          valor: data?.summary.deleted,
          rotulo: 'registros removidos',
          dica: 'Remoções no período',
          cor: '#F26B4A',
        },
      ])}
      <Card sx={cardTabelaSx}>
        <BarraDeFiltros
          intervalo={intervalo}
          onIntervalo={filtrar(setIntervalo)}
          quantos={quantos}
          onLimpar={limpar}
          troca={troca}
        >
          <FiltroDePessoa
            valor={usuario}
            onChange={filtrar(setUsuario)}
            exemplo="Usuário: fez ou recebeu"
          />
          {/* lista longa e de nomes parecidos: um select obrigaria a percorrer
              quase quarenta linhas para achar "Inscrição no evento" */}
          <Autocomplete
            size="small"
            options={operacoes}
            value={operacao}
            onChange={(_, value) => filtrar(setOperacao)(value)}
            isOptionEqualToValue={(opcao, { value }) => opcao.value === value}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Operação"
                inputProps={{ ...params.inputProps, 'aria-label': 'Operação' }}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: comIcone(<EditNote />),
                }}
              />
            )}
            sx={{ flex: { xs: '1 0 100%', sm: '1 1 180px' }, minWidth: 0 }}
          />
          {selects.map(({ rotulo, todas, valor, mudar, opcoes }) => (
            <TextField
              key={rotulo}
              select
              SelectProps={{
                ...propsDeSelectDeFiltro.SelectProps,
                inputProps: { 'aria-label': rotulo },
              }}
              size="small"
              value={valor}
              onChange={(evento) => filtrar(mudar)(evento.target.value)}
              sx={{ flex: { xs: '1 1 0', sm: '0 1 168px' }, minWidth: 0 }}
            >
              <MenuItem value="">{todas}</MenuItem>
              {opcoes.map(({ value, label }) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          ))}
        </BarraDeFiltros>
        <DataGrid
          ignoreDiacritics
          rows={data?.items ?? []}
          columns={columns.map((coluna) => ({ ...coluna, sortable: false }))}
          loading={isFetching && !data}
          getRowHeight={alturaAutomatica}
          // em cards não há cabeçalho para mostrar
          columnHeaderHeight={emCards ? 0 : 44}
          disableColumnMenu
          disableVirtualization={emCards}
          disableRowSelectionOnClick
          onRowClick={({ row }) => setDetalhe(row as LogAction)}
          localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
          sx={[
            ...gradeSx(theme, emCards, 300),
            {
              // buscando a página seguinte: a de antes fica, apagada
              '& .MuiDataGrid-virtualScroller': {
                opacity: isFetching && data ? 0.5 : 1,
              },
              '& .MuiDataGrid-row': { cursor: 'pointer' },
              '& [data-field="actionLabel"].MuiDataGrid-cell': { px: 0 },
              '& [data-field="targets"].MuiDataGrid-cell': { pl: 0.5 },
            },
          ]}
          // a página tem só 25 de milhares: ordenar ou filtrar pelo cabeçalho
          // mexia só nelas e parecia valer para tudo. Quem filtra são os
          // campos acima, no servidor
          disableColumnFilter
          paginationMode="server"
          rowCount={data?.total ?? 0}
          paginationModel={pagina}
          onPaginationModelChange={setPagina}
          pageSizeOptions={[25, 50, 100]}
          autoHeight
          slots={{
            noRowsOverlay: semNada,
            loadingOverlay: Esqueleto,
            ...(emCards && { row: Cartao }),
          }}
        />
      </Card>

      {/* não busca nada: a listagem já traz o conteúdo inteiro */}
      <DetalheDaAtividade detalhe={detalhe} onClose={() => setDetalhe(null)} />
    </>
  );
}

export { ListLogs };
