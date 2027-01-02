import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  Add,
  CalculateOutlined,
  DeleteOutline,
  EditOutlined,
  HistoryOutlined,
  Remove,
  TrendingDown,
  TrendingUp,
} from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';

import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { PageStyle } from '../../../../components/pageStyle';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import {
  useConfirmarDizimos,
  useGetCaixa,
  useGetContas,
  useGetDizimistas,
  useRemoverLancamento,
} from '../../../../features/admin/tesouraria/api';
import { useCategoriasDaIgreja } from '../../../../features/admin/tesouraria/categorias';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { CategoriaNaTabela } from '../../../../features/admin/tesouraria/components/categoriaNaTabela';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ModalContagem } from '../../../../features/admin/tesouraria/components/modalContagem';
import { ModalConta } from '../../../../features/admin/tesouraria/components/modalConta';
import { ModalLancamento } from '../../../../features/admin/tesouraria/components/modalLancamento';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import {
  TabelaDeLancamentos,
  ValorDoLancamento,
} from '../../../../features/admin/tesouraria/components/tabelaDeLancamentos';
import { larguraDoPeriodo } from '../../../../features/admin/tesouraria/components/estilos';
import {
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
  dataCurta,
} from '../../../../features/admin/tesouraria/constants';
import { usePeriodoDaTesouraria } from '../../../../features/admin/tesouraria/filtros';
import {
  Lancamento,
  TipoDeLancamento,
} from '../../../../features/admin/tesouraria/types';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';

type NoCaixa = Lancamento & { saldoDepois: number };
const deBaixo = { fontSize: 12, lineHeight: 1.4, color: 'text.secondary' };

/**
 * O caixa: tudo o que entra e sai em dinheiro vivo, com o saldo depois de cada
 * lançamento. Nada aqui vem de extrato; quem confere é a contagem das cédulas.
 */
function Caixa() {
  const theme = useTheme();
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;
  const { periodo, intervalo, setIntervalo } = usePeriodoDaTesouraria();
  const [contaId, setContaId] = useState('');

  const { data, isFetching, isError, refetch } = useGetCaixa(churchId, {
    ...periodo,
    ...(contaId ? { contaId } : {}),
  });
  const { data: contas = [] } = useGetContas(churchId);
  const { data: dizimistas } = useGetDizimistas(
    churchId,
    new Date().getFullYear()
  );
  const { categorias, daEntrada, descricaoDe } =
    useCategoriasDaIgreja(churchId);
  const confirmar = useConfirmarDizimos();
  const remover = useRemoverLancamento();

  const [criandoCaixa, setCriandoCaixa] = useState(false);
  const [contando, setContando] = useState(false);
  const [lancando, setLancando] = useState<TipoDeLancamento | null>(null);
  const [editando, setEditando] = useState<Lancamento | null>(null);
  const [apagando, setApagando] = useState<Lancamento | null>(null);

  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;
  const livro = data?.conta ? data : null;
  const semCaixa = !!data && !data.conta;

  const colunas: GridColDef<NoCaixa>[] = [
    {
      field: 'date',
      headerName: 'Data',
      width: 104,
      renderCell: ({ row }) => (
        <Box>
          {dataCurta(row.date)}
          {row.time && <Typography sx={deBaixo}>{row.time}</Typography>}
        </Box>
      ),
    },
    {
      field: 'category',
      headerName: 'Categoria',
      flex: 1.1,
      minWidth: 150,
      valueGetter: ({ row }) => daEntrada(row)?.name ?? '',
      renderCell: ({ row }) => (
        <CategoriaNaTabela
          churchId={churchId ?? ''}
          lancamento={row}
          categoria={daEntrada(row)}
          categorias={categorias}
          onConfirmar={(l) =>
            churchId && confirmar.mutate({ churchId, ids: [l.id] })
          }
        />
      ),
    },
    {
      field: 'description',
      headerName: 'Descrição',
      flex: 1.6,
      minWidth: 160,
      valueGetter: ({ row }) => descricaoDe(row),
      renderCell: ({ row, value }) => {
        const apoio = [
          row.user?.fullName,
          row.checkedBy && `Conferido por ${row.checkedBy}`,
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap title={value} sx={{ fontSize: 14 }}>
              {value}
            </Typography>
            {apoio && (
              <Typography noWrap title={apoio} sx={deBaixo}>
                {apoio}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: 'amount',
      headerName: 'Valor',
      width: 128,
      align: 'right',
      headerAlign: 'right',
      valueGetter: ({ row }) =>
        row.type === 'INCOME' ? row.amount : -row.amount,
      renderCell: ({ row }) => (
        <ValorDoLancamento entrada={row.type === 'INCOME'} valor={row.amount} />
      ),
    },
    {
      field: 'saldoDepois',
      headerName: 'Saldo',
      width: 120,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => (
        <Typography
          sx={{
            fontSize: 14,
            fontVariantNumeric: 'tabular-nums',
            color:
              row.saldoDepois < 0
                ? theme.palette.chips.canceled
                : 'text.secondary',
          }}
        >
          {formatCurrency(row.saldoDepois)}
        </Typography>
      ),
    },
    {
      field: 'acoes',
      headerName: '',
      width: 84,
      sortable: false,
      filterable: false,
      align: 'right',
      renderCell: ({ row }) => (
        <Stack direction="row">
          <Tooltip title="Editar">
            <IconButton
              size="small"
              aria-label={`Editar ${row.description}`}
              onClick={() => setEditando(row)}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Apagar">
            <IconButton
              size="small"
              aria-label={`Apagar ${row.description}`}
              onClick={() => setApagando(row)}
            >
              <DeleteOutline fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && !data && !isError}
        escopo={escopo}
        oQueMuda="o caixa"
        acoes={
          livro && (
            <>
              <Button
                variant="outlined"
                size="large"
                startIcon={<CalculateOutlined />}
                onClick={() => setContando(true)}
              >
                Contar dinheiro
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<Remove />}
                onClick={() => setLancando('EXPENSE')}
              >
                Nova saída
              </Button>
              <Button
                variant="contained"
                size="large"
                startIcon={<Add />}
                onClick={() => setLancando('INCOME')}
              >
                Nova entrada
              </Button>
            </>
          )
        }
      />
      <AbasDaTesouraria abas={ABAS_DA_ADMINISTRATIVA} atual="caixa">
        {livro && (
          <SeletorDeIntervalo
            compacto
            value={intervalo}
            onChange={setIntervalo}
            semHora
            sx={larguraDoPeriodo}
          />
        )}
      </AbasDaTesouraria>

      {escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja é o caixa: cada igreja tem o
          seu.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError && !data ? (
        <ErroAoBuscar oQue="o caixa" onTentar={() => refetch()} />
      ) : semCaixa ? (
        <EstadoVazio
          modulo="tesouraria"
          titulo="O caixa ainda não foi aberto"
          acao={
            <Button
              variant="contained"
              size="large"
              onClick={() => setCriandoCaixa(true)}
            >
              Abrir o caixa
            </Button>
          }
        >
          É onde fica tudo o que entra e sai em dinheiro. Informe quanto há hoje
          em espécie, e o sistema soma a partir daí.
        </EstadoVazio>
      ) : (
        <>
          <ResumoEmFaixa
            carregando={!livro}
            itens={[
              {
                rotulo: 'Saldo anterior',
                valor: formatCurrency(livro?.saldoAnterior),
                apoio: 'Antes do período',
                icone: <HistoryOutlined />,
                tom: 'neutro',
              },
              {
                rotulo: 'Entradas',
                valor: formatCurrency(livro?.entradas),
                apoio: 'Em dinheiro, no período',
                icone: <TrendingUp />,
                tom: 'certo',
              },
              {
                rotulo: 'Saídas',
                valor: formatCurrency(livro?.saidas),
                apoio: 'Em dinheiro, no período',
                icone: <TrendingDown />,
                tom: 'erro',
              },
              {
                rotulo: 'Saldo no fim',
                valor: formatCurrency(livro?.saldoNoFim),
                apoio:
                  livro && livro.saldoAtual !== livro.saldoNoFim
                    ? `Hoje: ${formatCurrency(livro.saldoAtual)}`
                    : 'É o que há no caixa hoje',
                icone: <AccountBalanceWalletOutlined />,
                tom: (livro?.saldoNoFim ?? 0) < 0 ? 'erro' : 'sugerido',
              },
            ]}
          />
          {(livro?.saldoAtual ?? 0) < 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              O caixa está negativo, e dinheiro vivo não fica negativo: falta
              lançar alguma entrada, ou o saldo inicial está errado (aba
              Contas).
            </Alert>
          )}

          <TabelaDeLancamentos
            linhas={livro?.lancamentos ?? []}
            colunas={colunas}
            carregando={isFetching}
            barra={
              (livro?.contas.length ?? 0) > 1 && (
                <TextField
                  select
                  value={contaId || livro?.conta.id || ''}
                  onChange={(e) => setContaId(e.target.value)}
                  inputProps={{ 'aria-label': 'Caixa' }}
                >
                  {livro?.contas.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                      {!c.active && ' (desligado)'}
                    </MenuItem>
                  ))}
                </TextField>
              )
            }
            noCartao={{
              description: { order: 1, flex: '1 1 calc(100% - 150px)' },
              amount: { order: 2, ml: 'auto', pr: 1 },
              date: { order: 3, fontSize: 13, color: 'text.secondary' },
              saldoDepois: { order: 4, ml: 'auto', pr: 1 },
              category: { order: 6 },
              acoes: { order: 7, ml: 'auto' },
            }}
          />

          {!!livro?.contagens.length && (
            <Paper sx={{ mt: 2, p: 2, borderRadius: 3 }}>
              <Typography fontWeight={600} sx={{ mb: 1 }}>
                Últimas contagens
              </Typography>
              {livro.contagens.map((c, i) => (
                <Stack
                  key={c.id}
                  direction="row"
                  flexWrap="wrap"
                  columnGap={2}
                  sx={{
                    py: 1,
                    fontSize: 14,
                    borderTop: i ? 1 : 0,
                    borderColor: 'divider',
                  }}
                >
                  <span>{dataCurta(c.date)}</span>
                  <b>{formatCurrency(c.total)}</b>
                  <Box
                    component="span"
                    sx={{
                      fontWeight: 600,
                      color: c.diferenca
                        ? theme.palette.chips.alert
                        : theme.palette.chips.success,
                    }}
                  >
                    {c.diferenca
                      ? `${c.diferenca > 0 ? 'Sobravam' : 'Faltavam'} ${formatCurrency(
                          Math.abs(c.diferenca)
                        )}`
                      : 'Batia'}
                  </Box>
                  <Box
                    component="span"
                    sx={{ color: 'text.secondary', minWidth: 0 }}
                  >
                    {[c.checkedBy, c.note].filter(Boolean).join(' · ')}
                  </Box>
                </Stack>
              ))}
            </Paper>
          )}
        </>
      )}

      {churchId && (
        <>
          <ModalConta
            open={criandoCaixa}
            churchId={churchId}
            conta={null}
            tipoInicial="CASH"
            onClose={() => setCriandoCaixa(false)}
          />
          {livro && (
            <>
              <ModalLancamento
                open={!!lancando || !!editando}
                churchId={churchId}
                lancamento={editando}
                inicial={{
                  tipo: lancando ?? undefined,
                  contaId: livro.conta.id,
                }}
                dizimistas={dizimistas?.dizimistas ?? []}
                contas={contas}
                onClose={() => {
                  setLancando(null);
                  setEditando(null);
                }}
              />
              <ModalContagem
                open={contando}
                churchId={churchId}
                caixa={livro.conta}
                saldoAtual={livro.saldoAtual}
                onClose={() => setContando(false)}
              />
            </>
          )}
        </>
      )}
      <ConfirmModal
        open={!!apagando}
        onClose={() => setApagando(null)}
        perigo
        title="Apagar lançamento?"
        message={`"${apagando?.description}", de ${formatCurrency(
          apagando?.amount
        )}, sai do caixa. Não dá para desfazer.`}
        confirmLabel="Apagar"
        onConfirm={() => {
          if (churchId && apagando) {
            remover.mutate({ churchId, id: apagando.id });
          }
          setApagando(null);
        }}
      />
    </PageStyle>
  );
}

export { Caixa };
