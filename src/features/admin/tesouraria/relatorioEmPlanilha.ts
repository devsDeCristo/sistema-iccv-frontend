import { dataCurta } from './constants';
import { LinhaDoRelatorio, Relatorio } from './types';

const MESES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

/** Uma linha da aba de lançamentos, já com os textos da tela */
export interface LancamentoNaPlanilha {
  dia: string;
  hora: string | null;
  tipo: string;
  categoria: string;
  descricao: string;
  pessoa: string;
  conta: string;
  forma: string;
  valor: number;
  situacao: string;
}

type Celula = string | number | null;

/**
 * O relatório em planilha: os mesmos números do PDF, e a lista dos lançamentos
 * para conferir. Ao contrário do PDF, tem o nome das pessoas: é para dentro da
 * tesouraria.
 */
export async function baixarRelatorioEmPlanilha(
  r: Relatorio,
  lancamentos: LancamentoNaPlanilha[]
) {
  const XLSX = await import('xlsx');
  const livro = XLSX.utils.book_new();
  const REAIS = '#,##0.00';

  const aba = (nome: string, linhas: Celula[][], larguras: number[]) => {
    const folha = XLSX.utils.aoa_to_sheet(linhas);
    folha['!cols'] = larguras.map((wch) => ({ wch }));
    Object.values(folha).forEach((celula) => {
      if (celula && typeof celula === 'object' && celula.t === 'n') {
        celula.z = REAIS;
      }
    });
    XLSX.utils.book_append_sheet(livro, folha, nome);
  };

  const fora = r.foraDoResultado;
  aba(
    'Resumo',
    [
      ['Relatório financeiro', r.titulo],
      [],
      ['', 'Período', ...(r.anterior ? [r.anterior.titulo] : [])],
      ...(
        [
          ['Receitas', 'receitas'],
          ['Despesas', 'despesas'],
          ['Resultado', 'resultado'],
        ] as const
      ).map(([rotulo, campo]) => [
        rotulo,
        r.totais[campo],
        ...(r.anterior ? [r.anterior[campo]] : []),
      ]),
      ...(r.acumulado
        ? [
            [],
            ['Acumulado do ano', ''],
            ['Receitas', r.acumulado.receitas],
            ['Despesas', r.acumulado.despesas],
            ['Resultado', r.acumulado.resultado],
          ]
        : []),
      [],
      ['Dentro dos totais, a classificar', ''],
      ['Entradas', r.aClassificar.entradas],
      ['Saídas', r.aClassificar.saidas],
      [],
      ['Fora dos totais', 'Entradas', 'Saídas'],
      [
        'Transferências entre contas',
        fora.transferencias.entradas,
        fora.transferencias.saidas,
      ],
      [
        'Valores não administrativos',
        fora.naoAdministrativas.entradas,
        fora.naoAdministrativas.saidas,
      ],
    ],
    [34, 20, 24]
  );

  const porCategoria = (linhas: LinhaDoRelatorio[], total: number) => {
    const variosMeses = r.meses.length > 1;
    const somaDoMes = (i: number) =>
      Math.round(linhas.reduce((t, l) => t + l.porMes[i] * 100, 0)) / 100;
    return [
      [
        'Grupo',
        'Categoria',
        ...(variosMeses ? r.meses.map((m) => MESES[m - 1]) : []),
        'Total',
        '%',
      ],
      ...linhas.map((l) => [
        l.grupo,
        l.nome,
        ...(variosMeses ? l.porMes : []),
        l.total,
        Math.round(l.percentual * 100) / 100,
      ]),
      [
        '',
        'Total',
        ...(variosMeses ? r.meses.map((_, i) => somaDoMes(i)) : []),
        total,
        linhas.length ? 100 : 0,
      ],
    ];
  };
  const larguras = [30, 46, ...r.meses.map(() => 12), 14, 8];
  aba('Receitas', porCategoria(r.receitas, r.totais.receitas), larguras);
  aba('Despesas', porCategoria(r.despesas, r.totais.despesas), larguras);

  if (r.evolucao.length > 1) {
    aba(
      'Mês a mês',
      [
        [
          'Mês',
          'Dízimos',
          'Ofertas',
          'Outras receitas',
          'Receitas',
          'Despesas',
          'Resultado',
        ],
        ...r.evolucao.map((e) => [
          MESES[e.mes - 1],
          e.dizimos,
          e.ofertas,
          e.outras,
          e.receitas,
          e.despesas,
          e.resultado,
        ]),
      ],
      [8, 14, 14, 16, 14, 14, 14]
    );
  }
  aba(
    'Contas',
    [
      ['Conta', 'Antes do período', 'Movimento', 'No fim'],
      ...r.contas.map((c) => [c.nome, c.inicial, c.variacao, c.final]),
    ],
    [28, 18, 16, 16]
  );
  aba(
    'Lançamentos',
    [
      [
        'Data',
        'Hora',
        'Tipo',
        'Categoria',
        'Descrição',
        'Origem / favorecido',
        'Conta',
        'Forma',
        'Valor',
        'Situação',
      ],
      ...lancamentos.map((l) => [
        dataCurta(l.dia),
        l.hora,
        l.tipo,
        l.categoria,
        l.descricao,
        l.pessoa,
        l.conta,
        l.forma,
        l.valor,
        l.situacao,
      ]),
    ],
    [11, 7, 9, 34, 40, 34, 14, 14, 13, 16]
  );

  XLSX.writeFile(livro, `Relatório financeiro - ${r.titulo}.xlsx`);
}
