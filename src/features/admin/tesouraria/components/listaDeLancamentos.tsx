import { ReactNode } from 'react';
import {
  Box,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AccountBalanceOutlined,
  CheckCircleOutline,
  DeleteOutline,
  EditOutlined,
} from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';

import CustomChip from '../../../../components/customChip';
import {
  ROTULO_DA_CATEGORIA,
  ROTULO_DA_FORMA,
  dataCurta,
  veioDoBanco,
} from '../constants';
import { Lancamento } from '../types';
import { HoraDoLancamento } from './horaDoLancamento';
import { TabelaDeLancamentos, ValorDoLancamento } from './tabelaDeLancamentos';

/** O manual sem par que alguém confirmou fora do extrato não está pendente */
const situacao = (l: Lancamento) =>
  l.conciliado
    ? 'Conciliado'
    : l.naoConstaNoBanco
      ? 'Não consta no banco'
      : 'Pendente';

/**
 * Embaixo da descrição: a conta e a outra ponta. A do arquivo já tem o nome na
 * descrição, e aí entra o que a pessoa escreveu no Pix.
 */
const apoio = (l: Lancamento) =>
  [
    l.bankAccount,
    l.payerName && !l.description.includes(l.payerName) ? l.payerName : null,
    l.pixMessage && `“${l.pixMessage}”`,
  ]
    .filter(Boolean)
    .join(' · ');

/** No cartão, os dados de apoio */
const apagado = { fontSize: 13, color: 'text.secondary' };

interface Props {
  churchId: string;
  lancamentos: Lancamento[];
  carregando: boolean;
  /** a busca e os filtros, em cima da tabela */
  barra: ReactNode;
  onEditar: (lancamento: Lancamento) => void;
  onApagar: (lancamento: Lancamento) => void;
  onConfirmar: (lancamento: Lancamento) => void;
}

/**
 * O livro-caixa do período. Entrada em verde com "+", saída em vermelho com
 * "−": a cor sozinha não basta para quem não distingue as duas. O que veio do
 * banco leva a conta embaixo da descrição; o manual, quem pagou. O dízimo que o
 * sistema sugeriu fica em laranja, com o botão de confirmar ao lado.
 */
function ListaDeLancamentos({
  churchId,
  lancamentos,
  carregando,
  barra,
  onEditar,
  onApagar,
  onConfirmar,
}: Props) {
  const theme = useTheme();
  const verde = theme.palette.chips.success;
  const vermelho = theme.palette.chips.canceled;

  const columns: GridColDef<Lancamento>[] = [
    {
      field: 'date',
      headerName: 'Data',
      width: 104,
      valueFormatter: ({ value }) => dataCurta(value as string),
      renderCell: ({ row }) => (
        <Box>
          {dataCurta(row.date)}
          <HoraDoLancamento churchId={churchId} lancamento={row} />
        </Box>
      ),
    },
    {
      field: 'description',
      headerName: 'Descrição',
      flex: 1.7,
      minWidth: 160,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={row.description}
            sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.35 }}
          >
            {row.description}
          </Typography>
          {apoio(row) && (
            <Stack
              direction="row"
              alignItems="center"
              gap={0.5}
              sx={{ fontSize: 12, color: 'text.secondary' }}
            >
              {veioDoBanco(row.source) && (
                <AccountBalanceOutlined sx={{ fontSize: 14 }} />
              )}
              <Typography
                noWrap
                title={apoio(row)}
                sx={{ fontSize: 'inherit', lineHeight: 1.4, color: 'inherit' }}
              >
                {apoio(row)}
              </Typography>
            </Stack>
          )}
        </Box>
      ),
    },
    {
      field: 'category',
      headerName: 'Categoria',
      width: 160,
      valueGetter: ({ row }) => ROTULO_DA_CATEGORIA[row.category],
      renderCell: ({ row }) =>
        row.aConfirmar ? (
          <Stack direction="row" alignItems="center" gap={0.5}>
            <CustomChip
              size="small"
              label="Dízimo?"
              customColor={theme.palette.chips.alert}
            />
            <Tooltip title="Confirmar que é dízimo. Se não for, edite a categoria.">
              <IconButton
                size="small"
                aria-label={`Confirmar que ${row.description} é dízimo`}
                onClick={() => onConfirmar(row)}
                sx={{ color: verde }}
              >
                <CheckCircleOutline fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ) : (
          <CustomChip
            size="small"
            label={ROTULO_DA_CATEGORIA[row.category]}
            customColor={row.type === 'INCOME' ? verde : vermelho}
          />
        ),
    },
    {
      field: 'user',
      headerName: 'Dizimista',
      flex: 1,
      minWidth: 110,
      valueGetter: ({ row }) => row.user?.fullName ?? '',
      valueFormatter: ({ value }) => value || '—',
    },
    {
      field: 'method',
      headerName: 'Forma',
      width: 112,
      valueGetter: ({ row }) => (row.method ? ROTULO_DA_FORMA[row.method] : ''),
    },
    {
      field: 'conciliado',
      headerName: 'Conciliação',
      description:
        'Conciliado: o lançamento manual e a transação do banco foram ligados na tela de Conciliação. Não consta no banco: dinheiro que não passou pelo banco.',
      width: 160,
      valueGetter: ({ row }) => situacao(row),
      renderCell: ({ row }) => (
        <CustomChip
          size="small"
          label={situacao(row)}
          customColor={
            row.conciliado
              ? theme.palette.chips.success
              : row.naoConstaNoBanco
                ? theme.palette.chips.info
                : theme.palette.chips.alert
          }
        />
      ),
    },
    {
      field: 'amount',
      headerName: 'Valor',
      width: 128,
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
      width: 88,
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
      noCartao={{
        description: { order: 1, flex: '1 1 calc(100% - 150px)' },
        amount: { order: 2, ml: 'auto', pr: 1 },
        date: { order: 3, ...apagado },
        method: { order: 4, ...apagado },
        user: { order: 5, flex: { sm: 1 }, ...apagado },
        category: { order: 6 },
        conciliado: { order: 7 },
        acoes: { order: 8, ml: 'auto' },
      }}
    />
  );
}

export { ListaDeLancamentos };
