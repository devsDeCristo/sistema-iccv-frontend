import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, MenuItem, TextField } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  Sync,
  TaskAltOutlined,
  TrendingDown,
  TrendingUp,
  UploadFileOutlined,
  VolunteerActivismOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { larguraDoPeriodo } from '../../../../features/admin/tesouraria/components/estilos';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { useGetPluggy } from '../../../../features/settings/integrations/api';
import {
  useConfirmarDizimos,
  useGetContas,
  useGetDizimistas,
  useGetLancamentos,
  useImportarDoBanco,
  useRemoverLancamento,
} from '../../../../features/admin/tesouraria/api';
import {
  CATEGORIAS_POR_TIPO,
  ROTULO_DA_CATEGORIA,
  ROTULO_DA_ORIGEM,
  ABAS_DA_ADMINISTRATIVA,
  FAIXA_DA_ADMINISTRATIVA,
} from '../../../../features/admin/tesouraria/constants';
import {
  FiltrosDaTabela,
  SEM_FILTRO,
  useFiltrosDosLancamentos,
  usePeriodoDaTesouraria,
} from '../../../../features/admin/tesouraria/filtros';
import { ListaDeLancamentos } from '../../../../features/admin/tesouraria/components/listaDeLancamentos';
import { ModalExtrato } from '../../../../features/admin/tesouraria/components/modalExtrato';
import { ModalLancamento } from '../../../../features/admin/tesouraria/components/modalLancamento';
import {
  Categoria,
  Lancamento,
  OrigemDoLancamento,
  Pendencia,
  TipoDeLancamento,
} from '../../../../features/admin/tesouraria/types';

/** No celular, dois filtros por linha */
const larguraDoFiltro = {
  flex: { xs: '1 1 40%', sm: 'none' },
  minWidth: 0,
  maxWidth: { lg: 180 },
};

/**
 * O livro-caixa da igreja: entradas e saídas do período, manuais e as que
 * vieram do extrato do banco, pela Pluggy ou por arquivo.
 *
 * Os cards dizem o período inteiro; os filtros recortam só a tabela. Período e
 * filtros ficam guardados no navegador (`filtros.ts`).
 */
function Lancamentos() {
  // a tesouraria também usa: é a tela dela
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;

  const { periodo, intervalo, setIntervalo } = usePeriodoDaTesouraria();
  const [filtrosDaTabela, setFiltrosDaTabela] = useFiltrosDosLancamentos();
  const { tipo, categoria, origem, conciliacao, pendencia, busca } =
    filtrosDaTabela;
  const filtrar = (novos: Partial<FiltrosDaTabela>) =>
    setFiltrosDaTabela((atuais) => ({ ...atuais, ...novos }));
  // a busca vai para o servidor: espera a pessoa parar de digitar
  const [buscaEnviada, setBuscaEnviada] = useState(busca.trim());
  useEffect(() => {
    const id = setTimeout(() => setBuscaEnviada(busca.trim()), 350);
    return () => clearTimeout(id);
  }, [busca]);

  const { data: contas = [] } = useGetContas(churchId);
  // a conta guardada pode ser de outra igreja, ou ter sido apagada
  const contaId = contas.some((c) => c.id === filtrosDaTabela.contaId)
    ? filtrosDaTabela.contaId
    : '';

  const [editando, setEditando] = useState<Lancamento | null>(null);
  const [criando, setCriando] = useState(false);
  const [apagando, setApagando] = useState<Lancamento | null>(null);
  const [importandoArquivo, setImportandoArquivo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const filtros = useMemo(
    () => ({
      ...periodo,
      ...(tipo ? { type: tipo } : {}),
      ...(categoria ? { category: categoria } : {}),
      ...(origem ? { source: origem } : {}),
      ...(conciliacao ? { conciliacao } : {}),
      ...(pendencia ? { pendencia } : {}),
      ...(contaId ? { contaId } : {}),
      ...(buscaEnviada ? { busca: buscaEnviada } : {}),
    }),
    [
      periodo,
      tipo,
      categoria,
      origem,
      conciliacao,
      pendencia,
      contaId,
      buscaEnviada,
    ]
  );

  const { data, isFetching, isError, refetch } = useGetLancamentos(
    churchId,
    filtros
  );
  const { data: dizimistas } = useGetDizimistas(
    churchId,
    new Date().getFullYear()
  );
  const { data: pluggy } = useGetPluggy(churchId);
  const importar = useImportarDoBanco();
  const confirmar = useConfirmarDizimos();
  const remover = useRemoverLancamento();

  const temBanco = !!pluggy?.integracao?.enabled;
  const resumo = data?.resumo;
  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;

  const aConfirmar = resumo?.dizimosAConfirmar;
  // o que a tabela mostra agora: ninguém confirma o que não viu
  const sugeridosNaTela = (data?.lancamentos ?? []).filter((l) => l.aConfirmar);

  /** Mostra só os sugeridos, sem outro filtro escondendo algum */
  const verSugeridos = () =>
    setFiltrosDaTabela({ ...SEM_FILTRO, pendencia: 'dizimo' });
  const temFiltro = !!(
    tipo ||
    categoria ||
    origem ||
    conciliacao ||
    pendencia ||
    contaId ||
    busca
  );

  const confirmarDizimos = (lancamentos: Lancamento[]) =>
    churchId &&
    confirmar.mutate(
      { churchId, ids: lancamentos.map((l) => l.id) },
      {
        onSuccess: ({ confirmados }) => {
          toast.success(
            confirmados === 1
              ? 'Dízimo confirmado'
              : `${confirmados} dízimos confirmados`
          );
          // conferiu o último: a tabela volta a mostrar tudo
          if (pendencia === 'dizimo' && confirmados >= sugeridosNaTela.length) {
            filtrar({ pendencia: '' });
          }
        },
      }
    );

  const categoriasDoFiltro = tipo
    ? CATEGORIAS_POR_TIPO[tipo]
    : [...CATEGORIAS_POR_TIPO.INCOME, ...CATEGORIAS_POR_TIPO.EXPENSE];

  const trazerDoBanco = () =>
    churchId &&
    importar.mutate(churchId, {
      onSuccess: (r) => {
        if (!r.importadas) {
          toast.info('Nada novo no extrato desde a última importação');
          return;
        }
        toast.success(
          `${r.importadas} ${
            r.importadas === 1
              ? 'lançamento importado'
              : 'lançamentos importados'
          } do banco`
        );
      },
    });

  return (
    <PageStyle>
      <FaixaDaTesouraria
        {...FAIXA_DA_ADMINISTRATIVA}
        buscando={temIgreja && !data && !isError}
        escopo={escopo}
        oQueMuda="o livro-caixa"
        acoes={
          temIgreja && (
            <>
              {temBanco && (
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<Sync />}
                  disabled={importar.isLoading}
                  onClick={trazerDoBanco}
                >
                  {importar.isLoading ? 'Importando…' : 'Importar do banco'}
                </Button>
              )}
              <Button
                variant="outlined"
                size="large"
                startIcon={<UploadFileOutlined />}
                onClick={() => setImportandoArquivo(true)}
              >
                Importar extrato
              </Button>
              <Button
                variant="contained"
                size="large"
                startIcon={<IconeNovo />}
                onClick={() => setCriando(true)}
              >
                Novo lançamento
              </Button>
            </>
          )
        }
      />
      <AbasDaTesouraria abas={ABAS_DA_ADMINISTRATIVA} atual="lancamentos">
        {temIgreja && (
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
          Escolha no topo da página de qual igreja é o livro-caixa: cada igreja
          tem o seu.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : isError && !data ? (
        <ErroAoBuscar oQue="os lançamentos" onTentar={() => refetch()} />
      ) : (
        <>
          <ResumoEmFaixa
            carregando={!data}
            itens={[
              {
                rotulo: 'Entradas',
                valor: formatCurrency(resumo?.entradas),
                apoio: 'No período',
                icone: <TrendingUp />,
                tom: 'certo',
              },
              {
                rotulo: 'Saídas',
                valor: formatCurrency(resumo?.saidas),
                apoio: 'No período',
                icone: <TrendingDown />,
                tom: 'erro',
              },
              {
                rotulo: 'Saldo',
                valor: formatCurrency(resumo?.saldo),
                apoio: 'Entradas menos saídas',
                icone: <AccountBalanceWalletOutlined />,
                tom: (resumo?.saldo ?? 0) < 0 ? 'erro' : 'sugerido',
              },
              {
                rotulo: 'Dízimos',
                valor: formatCurrency(resumo?.dizimos),
                apoio: aConfirmar?.quantidade
                  ? `Mais ${formatCurrency(aConfirmar.valor)} a confirmar`
                  : 'No período',
                icone: <VolunteerActivismOutlined />,
                tom: 'atencao',
              },
            ]}
          />

          {!!aConfirmar?.quantidade && (
            <Alert
              severity="warning"
              sx={{ mb: 2, alignItems: 'center' }}
              action={
                pendencia === 'dizimo' ? (
                  <Button
                    color="inherit"
                    startIcon={<TaskAltOutlined />}
                    disabled={
                      confirmar.isLoading ||
                      isFetching ||
                      !sugeridosNaTela.length
                    }
                    onClick={() => setConfirmando(true)}
                  >
                    Confirmar {sugeridosNaTela.length}
                  </Button>
                ) : (
                  <Button color="inherit" onClick={verSugeridos}>
                    Conferir
                  </Button>
                )
              }
            >
              {aConfirmar.quantidade === 1
                ? 'Um lançamento parece dízimo'
                : `${aConfirmar.quantidade} lançamentos parecem dízimo`}{' '}
              ({formatCurrency(aConfirmar.valor)}). Só entram no total de
              dízimos depois que você confirmar.
            </Alert>
          )}

          {data?.cortado && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              O período tem lançamentos demais para mostrar de uma vez: a tabela
              traz os 5.000 mais recentes. Encurte o período para ver todos.
            </Alert>
          )}

          <ListaDeLancamentos
            churchId={churchId ?? ''}
            lancamentos={data?.lancamentos ?? []}
            carregando={isFetching}
            onEditar={setEditando}
            onApagar={setApagando}
            onConfirmar={(l) => confirmarDizimos([l])}
            barra={
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={(valor) => filtrar({ busca: valor })}
                  exemplo="Descrição, pagador ou dizimista"
                  rotulo="Buscar lançamento"
                  sx={{ flex: { xs: '1 0 100%', lg: '1 1 160px' } }}
                />
                <TextField
                  select
                  value={tipo}
                  onChange={(e) =>
                    filtrar({
                      tipo: e.target.value as TipoDeLancamento | '',
                      categoria: '',
                    })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Tipo' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Tipo: todos</MenuItem>
                  <MenuItem value="INCOME">Entradas</MenuItem>
                  <MenuItem value="EXPENSE">Saídas</MenuItem>
                </TextField>
                <TextField
                  select
                  value={categoria}
                  onChange={(e) =>
                    filtrar({ categoria: e.target.value as Categoria | '' })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Categoria' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Categoria: todas</MenuItem>
                  {categoriasDoFiltro.map((c) => (
                    <MenuItem key={c} value={c}>
                      {ROTULO_DA_CATEGORIA[c]}
                      {!tipo && c === 'EVENT_INCOME' && ' (entrada)'}
                      {!tipo && c === 'EVENT_EXPENSE' && ' (saída)'}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  value={origem}
                  onChange={(e) =>
                    filtrar({
                      origem: e.target.value as OrigemDoLancamento | '',
                    })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Origem' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Origem: todas</MenuItem>
                  {(Object.keys(ROTULO_DA_ORIGEM) as OrigemDoLancamento[]).map(
                    (o) => (
                      <MenuItem key={o} value={o}>
                        {ROTULO_DA_ORIGEM[o]}
                      </MenuItem>
                    )
                  )}
                </TextField>
                <TextField
                  select
                  value={conciliacao}
                  onChange={(e) =>
                    filtrar({
                      conciliacao: e.target
                        .value as FiltrosDaTabela['conciliacao'],
                    })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Conciliação' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Conciliação: todos</MenuItem>
                  <MenuItem value="conciliado">Conciliados</MenuItem>
                  <MenuItem value="pendente">Pendentes</MenuItem>
                </TextField>
                {contas.length > 1 && (
                  <TextField
                    select
                    value={contaId}
                    onChange={(e) => filtrar({ contaId: e.target.value })}
                    SelectProps={{ displayEmpty: true }}
                    inputProps={{ 'aria-label': 'Conta' }}
                    sx={larguraDoFiltro}
                  >
                    <MenuItem value="">Conta: todas</MenuItem>
                    {contas.map((c) => (
                      <MenuItem key={c.id} value={c.id}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
                <TextField
                  select
                  value={pendencia}
                  onChange={(e) =>
                    filtrar({ pendencia: e.target.value as Pendencia | '' })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Pendência' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Pendência: todas</MenuItem>
                  <MenuItem value="dizimo">Dízimos a confirmar</MenuItem>
                  <MenuItem value="hora">Sem hora do banco</MenuItem>
                </TextField>
                {/* os filtros ficam guardados: sem isto, um esquecido de ontem
                    esconderia lançamentos hoje */}
                {temFiltro && (
                  <Button
                    color="inherit"
                    aria-label="Limpar filtros"
                    onClick={() => setFiltrosDaTabela(SEM_FILTRO)}
                    // a barra esconde o texto dos botões dela na tela grande
                    sx={{ '&&&&&': { fontSize: 13, minWidth: 0, px: 1 } }}
                  >
                    Limpar
                  </Button>
                )}
              </>
            }
          />

          {churchId && (
            <ModalLancamento
              open={criando || !!editando}
              churchId={churchId}
              lancamento={editando}
              dizimistas={dizimistas?.dizimistas ?? []}
              contas={contas}
              onClose={() => {
                setCriando(false);
                setEditando(null);
              }}
            />
          )}

          {churchId && (
            <ModalExtrato
              open={importandoArquivo}
              churchId={churchId}
              contas={contas}
              onClose={() => setImportandoArquivo(false)}
              onImportado={setIntervalo}
            />
          )}

          <ConfirmModal
            open={confirmando}
            onClose={() => setConfirmando(false)}
            title="Confirmar os dízimos?"
            message={`${sugeridosNaTela.length} ${
              sugeridosNaTela.length === 1 ? 'lançamento' : 'lançamentos'
            } da tabela, somando ${formatCurrency(
              sugeridosNaTela.reduce((total, l) => total + l.amount, 0)
            )}, passam a contar como dízimo. Se algum não for, troque a categoria dele antes.`}
            confirmLabel="Confirmar"
            onConfirm={() => {
              confirmarDizimos(sugeridosNaTela);
              setConfirmando(false);
            }}
          />

          <ConfirmModal
            open={!!apagando}
            onClose={() => setApagando(null)}
            perigo
            title="Apagar lançamento?"
            message={`"${apagando?.description}", de ${formatCurrency(
              apagando?.amount
            )}, sai do livro-caixa. Não dá para desfazer.`}
            confirmLabel="Apagar"
            onConfirm={() => {
              if (churchId && apagando) {
                remover.mutate({ churchId, id: apagando.id });
              }
              setApagando(null);
            }}
          />
        </>
      )}
    </PageStyle>
  );
}

export { Lancamentos };
