import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, MenuItem, TextField } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  Sync,
  TrendingDown,
  TrendingUp,
  VolunteerActivismOutlined,
} from '@mui/icons-material';
import { format, startOfMonth } from 'date-fns';
import { toast } from 'react-toastify';

import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import {
  Intervalo,
  SeletorDeIntervalo,
} from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import { AbasDaTesouraria } from '../../../../features/admin/tesouraria/components/abasDaTesouraria';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ResumoEmFaixa } from '../../../../features/admin/tesouraria/components/resumoEmFaixa';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import { larguraDoPeriodo } from '../../../../features/admin/tesouraria/components/estilos';
import { useIgrejaSelecionada } from '../../../../features/settings/shared/useIgrejaSelecionada';
import { useGetPluggy } from '../../../../features/settings/integrations/api';
import {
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
import { ListaDeLancamentos } from '../../../../features/admin/tesouraria/components/listaDeLancamentos';
import { ModalLancamento } from '../../../../features/admin/tesouraria/components/modalLancamento';
import {
  Categoria,
  Lancamento,
  OrigemDoLancamento,
  TipoDeLancamento,
} from '../../../../features/admin/tesouraria/types';

/** No celular, dois filtros por linha */
const larguraDoFiltro = {
  flex: { xs: '1 1 40%', sm: 'none' },
  minWidth: 0,
  maxWidth: { lg: 180 },
};

const dia = (data: Date) => format(data, 'yyyy-MM-dd');

/**
 * O livro-caixa da igreja: entradas e saídas do período, manuais e as que
 * vieram do extrato do banco pela Pluggy.
 *
 * Os cards dizem o período inteiro; os filtros recortam só a tabela.
 */
function Lancamentos() {
  // a tesouraria também usa: é a tela dela
  const escopo = useIgrejaSelecionada(true);
  const churchId = escopo.churchId;

  // abre no mês corrente, até hoje
  const [intervalo, setIntervalo] = useState<Intervalo>(() => ({
    de: startOfMonth(new Date()),
    ate: new Date(),
  }));
  const [tipo, setTipo] = useState<TipoDeLancamento | ''>('');
  const [categoria, setCategoria] = useState<Categoria | ''>('');
  const [origem, setOrigem] = useState<OrigemDoLancamento | ''>('');
  const [conciliacao, setConciliacao] = useState<
    'conciliado' | 'pendente' | ''
  >('');
  const [busca, setBusca] = useState('');
  // a busca vai para o servidor: espera a pessoa parar de digitar
  const [buscaEnviada, setBuscaEnviada] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setBuscaEnviada(busca.trim()), 350);
    return () => clearTimeout(id);
  }, [busca]);

  const [editando, setEditando] = useState<Lancamento | null>(null);
  const [criando, setCriando] = useState(false);
  const [apagando, setApagando] = useState<Lancamento | null>(null);

  const filtros = useMemo(
    () => ({
      de: dia(intervalo.de ?? startOfMonth(new Date())),
      ate: dia(intervalo.ate ?? new Date()),
      ...(tipo ? { type: tipo } : {}),
      ...(categoria ? { category: categoria } : {}),
      ...(origem ? { source: origem } : {}),
      ...(conciliacao ? { conciliacao } : {}),
      ...(buscaEnviada ? { busca: buscaEnviada } : {}),
    }),
    [intervalo, tipo, categoria, origem, conciliacao, buscaEnviada]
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
  const remover = useRemoverLancamento();

  const temBanco = !!pluggy?.integracao?.enabled;
  const resumo = data?.resumo;
  const temIgreja = !escopo.precisaEscolher && !escopo.semIgreja;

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
                apoio: 'No período',
                icone: <VolunteerActivismOutlined />,
                tom: 'atencao',
              },
            ]}
          />

          {data?.cortado && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              O período tem lançamentos demais para mostrar de uma vez: a tabela
              traz os 5.000 mais recentes. Encurte o período para ver todos.
            </Alert>
          )}

          <ListaDeLancamentos
            lancamentos={data?.lancamentos ?? []}
            carregando={isFetching}
            onEditar={setEditando}
            onApagar={setApagando}
            barra={
              <>
                <CampoDeBusca
                  valor={busca}
                  onChange={setBusca}
                  exemplo="Descrição, pagador ou dizimista"
                  rotulo="Buscar lançamento"
                  sx={{ flex: { xs: '1 0 100%', lg: '1 1 160px' } }}
                />
                <TextField
                  select
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value as TipoDeLancamento | '');
                    setCategoria('');
                  }}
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
                    setCategoria(e.target.value as Categoria | '')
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
                    setOrigem(e.target.value as OrigemDoLancamento | '')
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
                    setConciliacao(
                      e.target.value as 'conciliado' | 'pendente' | ''
                    )
                  }
                  SelectProps={{ displayEmpty: true }}
                  inputProps={{ 'aria-label': 'Conciliação' }}
                  sx={larguraDoFiltro}
                >
                  <MenuItem value="">Conciliação: todos</MenuItem>
                  <MenuItem value="conciliado">Conciliados</MenuItem>
                  <MenuItem value="pendente">Pendentes</MenuItem>
                </TextField>
              </>
            }
          />

          {churchId && (
            <ModalLancamento
              open={criando || !!editando}
              churchId={churchId}
              lancamento={editando}
              dizimistas={dizimistas?.dizimistas ?? []}
              onClose={() => {
                setCriando(false);
                setEditando(null);
              }}
            />
          )}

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
