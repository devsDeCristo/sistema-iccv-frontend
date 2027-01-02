import { ReactNode } from 'react';
import {
  Box,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { DeleteOutline, EditOutlined } from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';

import CustomChip from '../../../../components/customChip';
import { useCategoriasDaIgreja } from '../categorias';
import {
  ROTULO_DA_FORMA,
  ROTULO_DA_SITUACAO,
  dataCurta,
  veioDoBanco,
} from '../constants';
import { Lancamento, SituacaoDoLancamento } from '../types';
import { CategoriaNaTabela } from './categoriaNaTabela';
import { HoraDoLancamento } from './horaDoLancamento';
import { TabelaDeLancamentos, ValorDoLancamento } from './tabelaDeLancamentos';

const EXPLICACAO: Record<SituacaoDoLancamento, string> = {
  DO_BANCO: 'Veio do extrato do banco: não precisa de mais nada',
  CONCILIADO: 'O lançado à mão e o do banco são o mesmo dinheiro',
  ESPECIE: 'Dinheiro vivo: está no caixa e não passa pelo banco',
  FORA_DO_BANCO: 'Confirmado que não aparece no extrato',
  PENDENTE:
    'Lançado à mão e ainda não apareceu no banco. Resolve-se na aba Conciliação.',
};

/** No cartão, os dados de apoio */
const apagado = { fontSize: 13, color: 'text.secondary' };
const linhaDeBaixo = { fontSize: 12, lineHeight: 1.4, color: 'text.secondary' };

interface Props {
  churchId: string;
  lancamentos: Lancamento[];
  carregando: boolean;
  /** a busca e os filtros, em cima da tabela */
  barra: ReactNode;
  marcados: string[];
  onMarcar: (ids: string[]) => void;
  onEditar: (lancamento: Lancamento) => void;
  onApagar: (lancamento: Lancamento) => void;
  onConfirmar: (lancamento: Lancamento) => void;
}

/**
 * O livro-caixa do período, com as colunas da planilha da tesouraria: a
 * categoria, a descrição dela, e de quem veio ou para quem foi. Entrada em
 * verde com "+", saída em vermelho com "−": a cor sozinha não basta para quem
 * não distingue as duas.
 */
function ListaDeLancamentos({
  churchId,
  lancamentos,
  carregando,
  barra,
  marcados,
  onMarcar,
  onEditar,
  onApagar,
  onConfirmar,
}: Props) {
  const theme = useTheme();
  const { categorias, daEntrada, descricaoDe } =
    useCategoriasDaIgreja(churchId);
  const vermelho = theme.palette.chips.canceled;
  const corDaSituacao: Record<SituacaoDoLancamento, string> = {
    DO_BANCO: theme.palette.chips.info,
    CONCILIADO: theme.palette.chips.success,
    ESPECIE: theme.palette.chips.success,
    FORA_DO_BANCO: theme.palette.chips.default,
    PENDENTE: theme.palette.chips.alert,
  };

  const columns: GridColDef<Lancamento>[] = [
    {
      field: 'date',
      headerName: 'Data',
      width: 92,
      valueFormatter: ({ value }) => dataCurta(value as string),
      renderCell: ({ row }) => (
        <Box>
          {dataCurta(row.date)}
          <HoraDoLancamento churchId={churchId} lancamento={row} />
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
          churchId={churchId}
          lancamento={row}
          categoria={daEntrada(row)}
          categorias={categorias}
          onConfirmar={onConfirmar}
        />
      ),
    },
    {
      field: 'description',
      headerName: 'Descrição',
      flex: 1.3,
      minWidth: 140,
      valueGetter: ({ row }) => descricaoDe(row),
      renderCell: ({ row, value }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={value}
            sx={{ fontSize: 14, lineHeight: 1.35 }}
          >
            {value}
          </Typography>
          {row.pixMessage && (
            <Typography noWrap title={row.pixMessage} sx={linhaDeBaixo}>
              “{row.pixMessage}”
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'user',
      headerName: 'Origem / favorecido',
      flex: 1.2,
      minWidth: 130,
      valueGetter: ({ row }) => row.user?.fullName ?? row.payerName ?? '',
      renderCell: ({ row, value }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap title={value} sx={{ fontSize: 14 }}>
            {value || '—'}
          </Typography>
          {row.user && <Typography sx={linhaDeBaixo}>Membro</Typography>}
        </Box>
      ),
    },
    {
      field: 'method',
      headerName: 'Conta',
      width: 104,
      valueGetter: ({ row }) =>
        row.bankAccount ?? (row.method ? ROTULO_DA_FORMA[row.method] : ''),
      renderCell: ({ row, value }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap title={value} sx={{ fontSize: 14 }}>
            {value || '—'}
          </Typography>
          {row.bankAccount && row.method && (
            <Typography sx={linhaDeBaixo}>
              {ROTULO_DA_FORMA[row.method]}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'situacao',
      headerName: 'Situação',
      width: 116,
      valueGetter: ({ row }) => ROTULO_DA_SITUACAO[row.situacao],
      renderCell: ({ row }) => (
        <Tooltip title={EXPLICACAO[row.situacao]}>
          <CustomChip
            size="small"
            label={ROTULO_DA_SITUACAO[row.situacao]}
            customColor={corDaSituacao[row.situacao]}
          />
        </Tooltip>
      ),
    },
    {
      field: 'amount',
      headerName: 'Valor',
      width: 124,
      align: 'right',
      headerAlign: 'right',
      // com o sinal, a saída ordena abaixo da entrada
      valueGetter: ({ row }) =>
        row.type === 'INCOME' ? row.amount : -row.amount,
      renderCell: ({ row }) => (
        <ValorDoLancamento entrada={row.type === 'INCOME'} valor={row.amount} />
      ),
    },
    {
      field: 'acoes',
      headerName: '',
      width: 76,
      sortable: false,
      filterable: false,
      disableExport: true,
      align: 'right',
      renderCell: ({ row }) => (
        <Stack direction="row">
          <Tooltip title="Editar">
            <IconButton
              size="small"
              aria-label={`Editar ${row.description}`}
              onClick={() => onEditar(row)}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip
            title={
              veioDoBanco(row.source)
                ? 'Importado do banco: não se apaga, ajuste a categoria'
                : 'Apagar'
            }
          >
            {/* span: Tooltip não ouve botão desligado */}
            <span>
              <IconButton
                size="small"
                aria-label={`Apagar ${row.description}`}
                disabled={veioDoBanco(row.source)}
                onClick={() => onApagar(row)}
                sx={{ '&:hover': { color: vermelho } }}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <TabelaDeLancamentos
      linhas={lancamentos}
      colunas={columns}
      carregando={carregando}
      barra={barra}
      marcados={marcados}
      onMarcar={onMarcar}
      noCartao={{
        __check__: { order: 0 },
        user: { order: 1, flex: '1 1 calc(100% - 220px)' },
        amount: { order: 2, ml: 'auto', pr: 1 },
        date: { order: 3, ...apagado },
        description: { order: 4, flex: { xs: '1 1 50%', sm: 1 }, ...apagado },
        category: { order: 6, maxWidth: '60%' },
        situacao: { order: 7 },
        method: { order: 8, display: { xs: 'none', sm: 'flex' }, ...apagado },
        acoes: { order: 9, ml: 'auto' },
      }}
    />
  );
}

export { ListaDeLancamentos };
