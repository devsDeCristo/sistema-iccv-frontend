import { ReactElement, useState } from 'react';
import { Box } from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  SwapVert,
  TrendingDown,
  TrendingUp,
} from '@mui/icons-material';

import { NavTabs } from '../../../../../components/navTabs';
import { formatCurrency } from '../../../../../utils';
import {
  LancamentoDaTesouraria,
  porCategoria,
  resumir,
  TipoDoLancamento,
} from '../modelo';
import { abasSx } from '../../components/estilos';
import { ResumoEmFaixa } from '../../components/resumoEmFaixa';
import { ResumoPorCategoria } from './resumoPorCategoria';
import { TabelaDaTesouraria } from './tabelaDaTesouraria';

interface Props {
  lancamentos: LancamentoDaTesouraria[];
  carregando?: boolean;
  /** A legenda dos cards de entradas e saídas: "No evento", "Em 2026" */
  periodo: string;
  /** O quarto card, opcional: a categoria que importa nesta tesouraria */
  destaque?: { categoria: string; legenda: string; icone: ReactElement };
}

/**
 * Os lançamentos de uma tesouraria de evento ou de congregação: o resultado,
 * para onde foi o dinheiro por categoria, e cada lançamento na tabela.
 */
function LancamentosDaTesouraria({
  lancamentos,
  carregando,
  periodo,
  destaque,
}: Props) {
  const [filtro, setFiltro] = useState<'TODOS' | TipoDoLancamento>('TODOS');

  const resumo = resumir(lancamentos);
  const doDestaque = lancamentos
    .filter((l) => l.categoria === destaque?.categoria)
    .reduce((soma, l) => soma + l.valor, 0);
  const visiveis =
    filtro === 'TODOS'
      ? lancamentos
      : lancamentos.filter((l) => l.tipo === filtro);
  const quantos = (tipo: TipoDoLancamento) =>
    lancamentos.filter((l) => l.tipo === tipo).length;

  return (
    <>
      <ResumoEmFaixa
        carregando={carregando}
        itens={[
          {
            rotulo: 'Entradas',
            valor: formatCurrency(resumo.entradas),
            apoio: periodo,
            icone: <TrendingUp />,
            tom: 'certo',
          },
          {
            rotulo: 'Saídas',
            valor: formatCurrency(resumo.saidas),
            apoio: periodo,
            icone: <TrendingDown />,
            tom: 'erro',
          },
          {
            rotulo: 'Resultado',
            valor: formatCurrency(resumo.saldo),
            apoio: 'Entradas menos saídas',
            icone: <AccountBalanceWalletOutlined />,
            tom: resumo.saldo < 0 ? 'erro' : 'sugerido',
          },
          ...(destaque
            ? [
                {
                  rotulo: destaque.categoria,
                  valor: formatCurrency(doDestaque),
                  apoio: destaque.legenda,
                  icone: destaque.icone,
                  tom: 'atencao' as const,
                },
              ]
            : []),
        ]}
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
          mb: 2,
        }}
      >
        <ResumoPorCategoria
          tipo="INCOME"
          carregando={carregando}
          itens={porCategoria(lancamentos, 'INCOME')}
        />
        <ResumoPorCategoria
          tipo="EXPENSE"
          carregando={carregando}
          itens={porCategoria(lancamentos, 'EXPENSE')}
        />
      </Box>

      <TabelaDaTesouraria
        lancamentos={visiveis}
        carregando={carregando}
        barra={
          <NavTabs
            value={filtro}
            onChange={setFiltro}
            options={[
              {
                value: 'TODOS',
                label: `Todos (${lancamentos.length})`,
                icon: <SwapVert />,
              },
              {
                value: 'INCOME',
                label: `Entradas (${quantos('INCOME')})`,
                icon: <TrendingUp />,
              },
              {
                value: 'EXPENSE',
                label: `Saídas (${quantos('EXPENSE')})`,
                icon: <TrendingDown />,
              },
            ]}
            sx={{ ...abasSx, flex: { xs: '1 0 100%', sm: 'none' } }}
          />
        }
      />
    </>
  );
}

export { LancamentosDaTesouraria };
