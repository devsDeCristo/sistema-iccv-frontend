import { ReactNode } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { GridColDef } from '@mui/x-data-grid';

import CustomChip from '../../../../../components/customChip';
import {
  TabelaDeLancamentos,
  ValorDoLancamento,
} from '../../components/tabelaDeLancamentos';
import {
  LancamentoDaTesouraria,
  ROTULO_DA_ORIGEM,
  ROTULO_DA_SITUACAO,
} from '../modelo';

/** "2026-10-03" → "03/10/2026", sem passar por fuso */
const dataCurta = (dia: string) => dia.split('-').reverse().join('/');

interface Props {
  lancamentos: LancamentoDaTesouraria[];
  carregando?: boolean;
  /** as abas de entradas e saídas, em cima da tabela */
  barra?: ReactNode;
}

/**
 * Os lançamentos da tesouraria, um por linha — o detalhe por trás dos cards.
 * Só leitura no MVP; o mesmo desenho do livro-caixa (entrada com "+", saída
 * com "−", para a cor não ser o único sinal).
 */
function TabelaDaTesouraria({ lancamentos, carregando, barra }: Props) {
  const theme = useTheme();
  const verde = theme.palette.chips.success;
  const vermelho = theme.palette.chips.canceled;

  const columns: GridColDef<LancamentoDaTesouraria>[] = [
    {
      field: 'data',
      headerName: 'Data',
      width: 110,
      cellClassName: 'celula-numerica',
      valueFormatter: ({ value }) => dataCurta(value as string),
    },
    {
      field: 'descricao',
      headerName: 'Descrição',
      flex: 2,
      minWidth: 240,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={row.descricao}
            sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.35 }}
          >
            {row.descricao}
          </Typography>
          <Typography
            noWrap
            sx={{ fontSize: 12, lineHeight: 1.4, color: 'text.secondary' }}
          >
            {/* de onde veio, de que banco e, no do sistema, a conciliação */}
            {ROTULO_DA_ORIGEM[row.origem]}
            {row.banco ? ` · ${row.banco}` : ''}
            {row.situacao ? ` · ${ROTULO_DA_SITUACAO[row.situacao]}` : ''}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'categoria',
      headerName: 'Categoria',
      width: 220,
      renderCell: ({ row }) => (
        <CustomChip
          size="small"
          label={row.categoria}
          customColor={row.tipo === 'INCOME' ? verde : vermelho}
        />
      ),
    },
    {
      field: 'valor',
      headerName: 'Valor',
      width: 150,
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'celula-numerica',
      valueGetter: ({ row }) =>
        row.tipo === 'INCOME' ? row.valor : -row.valor,
      renderCell: ({ row }) => (
        <ValorDoLancamento entrada={row.tipo === 'INCOME'} valor={row.valor} />
      ),
    },
  ];

  return (
    <TabelaDeLancamentos
      linhas={lancamentos}
      colunas={columns}
      ordemInicial={[{ field: 'data', sort: 'desc' }]}
      carregando={carregando}
      barra={barra}
      noCartao={{
        descricao: { order: 1, flex: '1 1 calc(100% - 150px)' },
        valor: { order: 2, ml: 'auto', pr: 1 },
        data: { order: 3, fontSize: 13, color: 'text.secondary' },
        categoria: { order: 4 },
      }}
    />
  );
}

export { TabelaDaTesouraria };
