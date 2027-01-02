import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, MenuItem, TextField } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  CategoryOutlined,
  FileDownloadOutlined,
  Sync,
  TaskAltOutlined,
  TrendingDown,
  TrendingUp,
  UploadFileOutlined,
  VolunteerActivismOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { BarraDeSelecao } from '../../../../components/barraDeSelecao';
import { IconeNovo } from '../../../../components/iconeNovo';
import { NavTabs } from '../../../../components/navTabs';
import { PageStyle } from '../../../../components/pageStyle';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import {
  abasSx,
  larguraDoPeriodo,
} from '../../../../features/admin/tesouraria/components/estilos';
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
import { useCategoriasDaIgreja } from '../../../../features/admin/tesouraria/categorias';
import {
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
import { ModalCategorizar } from '../../../../features/admin/tesouraria/components/modalCategorizar';
import { ModalExtrato } from '../../../../features/admin/tesouraria/components/modalExtrato';
import { ModalLancamento } from '../../../../features/admin/tesouraria/components/modalLancamento';
import { ModalRelatorio } from '../../../../features/admin/tesouraria/components/modalRelatorio';
import {
  FiltrosDeLancamento,
  Lancamento,
  OrigemDoLancamento,
} from '../../../../features/admin/tesouraria/types';

/** No celular, dois filtros por linha */
const larguraDoFiltro = {
  flex: { xs: '1 1 40%', sm: 'none' },
  minWidth: 0,
  maxWidth: { lg: 200 },
};

/** O que cada pendência pede ao servidor */
const PENDENCIAS: Record<
  Exclude<FiltrosDaTabela['pendencia'], ''>,
  Partial<FiltrosDeLancamento>
> = {
  categoria: { categoria: 'sem' },
  dizimo: { pendencia: 'dizimo' },
  hora: { pendencia: 'hora' },
  par: { conciliacao: 'pendente' },
};

/**
 * O livro-caixa da igreja, e a tela principal da tesouraria: entradas e saídas
 * do período. O que vem do banco é quem manda; o resto se lança à mão.
 *
 * Os cards dizem o período inteiro; as abas e os filtros recortam só a tabela.
 * Período e filtros ficam guardados no navegador (`filtros.ts`).
 */
function Lancamentos() {
  // a tesouraria também usa: é a tela dela
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;

  const { periodo, intervalo, setIntervalo } = usePeriodoDaTesouraria();
  const [filtrosDaTabela, setFiltrosDaTabela] = useFiltrosDosLancamentos();
  const { tipo, origem, pendencia, busca } = filtrosDaTabela;
  const filtrar = (novos: Partial<FiltrosDaTabela>) =>
    setFiltrosDaTabela((atuais) => ({ ...atuais, ...novos }));
  // a busca vai para o servidor: espera a pessoa parar de digitar
  const [buscaEnviada, setBuscaEnviada] = useState(busca.trim());
  useEffect(() => {
    const id = setTimeout(() => setBuscaEnviada(busca.trim()), 350);
    return () => clearTimeout(id);
  }, [busca]);

  const { data: contas = [] } = useGetContas(churchId);
  const { categorias } = useCategoriasDaIgreja(churchId);
  // a conta e a categoria guardadas podem ser de outra igreja, ou ter sumido
  const contaId = contas.some((c) => c.id === filtrosDaTabela.contaId)
    ? filtrosDaTabela.contaId
    : '';
  const categoriasDoFiltro = categorias.filter((c) => !tipo || c.type === tipo);
  const categoria = categoriasDoFiltro.some(
    (c) => c.id === filtrosDaTabela.categoria
  )
    ? filtrosDaTabela.categoria
    : '';

  const [editando, setEditando] = useState<Lancamento | null>(null);
  const [criando, setCriando] = useState(false);
  const [apagando, setApagando] = useState<Lancamento | null>(null);
  const [importandoArquivo, setImportandoArquivo] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [categorizando, setCategorizando] = useState(false);

  const filtros = useMemo<FiltrosDeLancamento>(
    () => ({
      ...periodo,
      ...(tipo ? { type: tipo } : {}),
      ...(categoria ? { categoria } : {}),
      ...(origem ? { source: origem } : {}),
      ...(pendencia ? PENDENCIAS[pendencia] : {}),
      ...(contaId ? { contaId } : {}),
      ...(buscaEnviada ? { busca: buscaEnviada } : {}),
    }),
    [periodo, tipo, categoria, origem, pendencia, contaId, buscaEnviada]
  );
  // o marcado que saiu da tela não pode receber categoria sem ninguém ver
  useEffect(() => setMarcados([]), [filtros, churchId]);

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
  const fora = resumo?.foraDoResultado;
  const lancamentosMarcados = (data?.lancamentos ?? []).filter((l) =>
    marcados.includes(l.id)
  );
  // o que a tabela mostra agora: ninguém confirma o que não viu
  const sugeridosNaTela = (data?.lancamentos ?? []).filter((l) => l.aConfirmar);

  /** Mostra só a pendência, sem outro filtro escondendo alguma */
  const verPendencia = (qual: FiltrosDaTabela['pendencia']) =>
    setFiltrosDaTabela({ ...SEM_FILTRO, pendencia: qual });
  const temFiltro = !!(categoria || origem || pendencia || contaId || busca);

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
                startIcon={<FileDownloadOutlined />}
                onClick={() => setExportando(true)}
              >
                Relatório
              </Button>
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
                apoio: fora?.entradas
                  ? `Mais ${formatCurrency(fora.entradas)} fora do resultado`
                  : 'No período',
                icone: <TrendingUp />,
                tom: 'certo',
              },
              {
                rotulo: 'Saídas',
                valor: formatCurrency(resumo?.saidas),
                apoio: fora?.saidas
                  ? `Mais ${formatCurrency(fora.saidas)} fora do resultado`
                  : 'No período',
                icone: <TrendingDown />,
                tom: 'erro',
              },
              {
                rotulo: 'Resultado',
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

          {!!(resumo?.semCategoria || aConfirmar?.quantidade) && (
            <Alert
              severity="warning"
              sx={{ mb: 2, alignItems: 'center', flexWrap: 'wrap' }}
              action={
                <>
                  {!!resumo?.semCategoria && pendencia !== 'categoria' && (
                    <Button
                      color="inherit"
                      onClick={() => verPendencia('categoria')}
                    >
                      Categorizar
                    </Button>
                  )}
                  {!!aConfirmar?.quantidade &&
                    (pendencia === 'dizimo' ? (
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
                      <Button
                        color="inherit"
                        onClick={() => verPendencia('dizimo')}
                      >
                        Conferir dízimos
                      </Button>
                    ))}
                </>
              }
            >
              {[
                resumo?.semCategoria &&
                  `${resumo.semCategoria} ${
                    resumo.semCategoria === 1 ? 'lançamento' : 'lançamentos'
                  } sem categoria`,
                aConfirmar?.quantidade &&
                  `${aConfirmar.quantidade} ${
                    aConfirmar.quantidade === 1
                      ? 'parece dízimo e só conta'
                      : 'parecem dízimo e só contam'
                  } depois que você confirmar`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Alert>
          )}

          {data?.cortado && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              O período tem lançamentos demais para mostrar de uma vez: a tabela
              traz os 5.000 mais recentes. Encurte o período para ver todos.
            </Alert>
          )}

          <Box sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <NavTabs
              value={tipo || 'TODOS'}
              onChange={(novo) =>
                filtrar({
                  tipo: novo === 'TODOS' ? '' : novo,
                  // categoria de saída não existe nas entradas
                  categoria: '',
                })
              }
              options={[
                { value: 'TODOS' as const, label: 'Ver tudo' },
                { value: 'INCOME' as const, label: 'Entradas' },
                { value: 'EXPENSE' as const, label: 'Saídas' },
              ]}
              sx={abasSx}
            />
          </Box>

          <ListaDeLancamentos
            churchId={churchId ?? ''}
            lancamentos={data?.lancamentos ?? []}
            carregando={isFetching}
            marcados={marcados}
            onMarcar={setMarcados}
            onEditar={setEditando}
            onApagar={setApagando}
            onConfirmar={(l) => confirmarDizimos([l])}
            barra={
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={(valor) => filtrar({ busca: valor })}
                  exemplo="Nome, descrição ou categoria"
                  rotulo="Buscar lançamento"
                  sx={{ flex: { xs: '1 0 100%', lg: '1 1 200px' } }}
                />
                <TextField
                  select
                  value={categoria}
                  onChange={(e) => filtrar({ categoria: e.target.value })}
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Categoria' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Categoria: todas</MenuItem>
                  {categoriasDoFiltro.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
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
                  value={pendencia}
                  onChange={(e) =>
                    filtrar({
                      pendencia: e.target.value as FiltrosDaTabela['pendencia'],
                    })
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Pendência' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Pendência: todas</MenuItem>
                  <MenuItem value="categoria">Sem categoria</MenuItem>
                  <MenuItem value="dizimo">Dízimos a confirmar</MenuItem>
                  <MenuItem value="hora">Sem hora do banco</MenuItem>
                  <MenuItem value="par">Manual sem par no banco</MenuItem>
                </TextField>
                {/* os filtros ficam guardados: sem isto, um esquecido de ontem
                    esconderia lançamentos hoje */}
                {temFiltro && (
                  <Button
                    color="inherit"
                    aria-label="Limpar filtros"
                    onClick={() => setFiltrosDaTabela({ ...SEM_FILTRO, tipo })}
                    // a barra esconde o texto dos botões dela na tela grande
                    sx={{ '&&&&&': { fontSize: 13, minWidth: 0, px: 1 } }}
                  >
                    Limpar
                  </Button>
                )}
              </>
            }
          />

          {/* espaço da barra flutuante, para ela não cobrir as últimas linhas */}
          {marcados.length > 0 && <div style={{ height: 80 }} />}
          <BarraDeSelecao
            quantos={marcados.length}
            rotuloDaRegiao="Lançamentos marcados"
            onLimpar={() => setMarcados([])}
            acao={{
              rotulo: 'Dar categoria',
              rotuloCurto: 'Categoria',
              icone: <CategoryOutlined />,
              onClick: () => setCategorizando(true),
            }}
          />

          {churchId && (
            <>
              <ModalLancamento
                open={criando || !!editando}
                churchId={churchId}
                lancamento={editando}
                inicial={tipo ? { tipo } : undefined}
                dizimistas={dizimistas?.dizimistas ?? []}
                contas={contas}
                onClose={() => {
                  setCriando(false);
                  setEditando(null);
                }}
              />
              <ModalCategorizar
                open={categorizando}
                churchId={churchId}
                lancamentos={lancamentosMarcados}
                categorias={categorias}
                onClose={() => setCategorizando(false)}
                onFeito={() => {
                  setCategorizando(false);
                  setMarcados([]);
                }}
              />
              <ModalExtrato
                open={importandoArquivo}
                churchId={churchId}
                contas={contas}
                onClose={() => setImportandoArquivo(false)}
                onImportado={setIntervalo}
              />
              <ModalRelatorio
                open={exportando}
                churchId={churchId}
                ate={periodo.ate}
                onClose={() => setExportando(false)}
              />
            </>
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
