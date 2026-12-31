/**
 * O que as peças da coroa formam: nas telas de entrada e na faixa de
 * boas-vindas.
 *
 * Toda figura tem as mesmas seis peças, na mesma ordem: as três da coroa
 * (lilás, laranja e dourada) e três menores, para os detalhes. Cada peça é um
 * contorno com o mesmo número de pontos: é o que deixa uma virar a outra
 * andando ponto a ponto. O desenho fica centrado no zero, com a base em 126.
 */

export type Ponto = [number, number];
export type Peca = { pontos: Ponto[]; visivel: 0 | 1 };

/** O que a tela mostra sozinha, em rodízio */
export const RODIZIO = [
  'purim',
  'igreja',
  'eventos',
  'ingresso',
  'financeiro',
  'comunidade',
] as const;

export type FiguraDoRodizio = (typeof RODIZIO)[number];
/** As outras respondem ao que a pessoa está preenchendo, e à espera */
export type Figura =
  | FiguraDoRodizio
  | 'pessoa'
  | 'fechado'
  | 'aberto'
  | 'giro'
  | 'chave'
  | 'carta'
  | 'cartaAberta'
  | 'cracha'
  | 'celular'
  | 'pino'
  | 'casa'
  | 'saude'
  | 'megafone'
  | 'folha';

export const VOLTA = Math.PI * 2;
export const PONTOS = 48;

/** Reparte um polígono em `PONTOS` pontos; os cantos ficam exatos */
function contorno(cantos: Ponto[]): Ponto[] {
  const n = cantos.length;
  const lados = cantos.map(([x, y], i) => {
    const [x2, y2] = cantos[(i + 1) % n];
    return Math.hypot(x2 - x, y2 - y);
  });
  const total = lados.reduce((soma, lado) => soma + lado, 0) || 1;
  const partes = lados.map((lado) =>
    Math.max(1, Math.floor((lado / total) * PONTOS))
  );

  // a sobra do arredondamento vai para os lados com menos pontos
  let soma = partes.reduce((s, parte) => s + parte, 0);
  while (soma !== PONTOS) {
    const falta = soma < PONTOS;
    let escolhido = 0;
    lados.forEach((lado, i) => {
      const melhor = falta
        ? lado / partes[i] > lados[escolhido] / partes[escolhido]
        : partes[i] > partes[escolhido];
      if (melhor) escolhido = i;
    });
    partes[escolhido] += falta ? 1 : -1;
    soma += falta ? 1 : -1;
  }

  return cantos.flatMap(([x, y], i) => {
    const [x2, y2] = cantos[(i + 1) % n];
    return Array.from({ length: partes[i] }, (_, k): Ponto => {
      const parte = k / partes[i];
      return [x + (x2 - x) * parte, y + (y2 - y) * parte];
    });
  });
}

const circulo = (cx: number, cy: number, raio: number): Ponto[] =>
  Array.from({ length: PONTOS }, (_, i) => {
    const a = (i / PONTOS) * VOLTA;
    return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)];
  });

const retangulo = (x1: number, y1: number, x2: number, y2: number): Ponto[] => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

/** Ombros de uma pessoa: um pedaço de uma elipse grande, com base reta */
const ombros = (x1: number, x2: number): Ponto[] => [
  ...Array.from({ length: 25 }, (_, i): Ponto => {
    const x = x1 + ((x2 - x1) * i) / 24;
    return [x, 126 - 118 * Math.sqrt(Math.max(0, 1 - (x / 122) ** 2))];
  }),
  [x2, 126],
  [x1, 126],
];

/** Topo redondo e base reta: porta da igreja e gente reunida */
const portal = (
  cx: number,
  largura: number,
  topo: number,
  base: number
): Ponto[] => {
  const r = largura / 2;
  return [
    ...Array.from({ length: 25 }, (_, i): Ponto => {
      const a = (i / 24) * Math.PI;
      return [cx - r * Math.cos(a), topo + r - r * Math.sin(a)];
    }),
    [cx + r, base],
    [cx - r, base],
  ];
};

/** Moeda vista de lado, para a pilha */
const moeda = (cx: number, cy: number): Ponto[] =>
  Array.from({ length: PONTOS }, (_, i) => {
    const a = (i / (PONTOS - 1)) * VOLTA;
    const c = Math.cos(a);
    return [cx + 7.5 * c + Math.sign(c) * (31 - 7.5), cy + 7.5 * Math.sin(a)];
  });

/** A alça do cadeado; `y` é a altura: fechado mais baixo, aberto mais alto */
const alca = (y: number): Ponto[] => {
  const arco = (raio: number, i: number): Ponto => {
    const a = (i / 16) * Math.PI;
    return [-raio * Math.cos(a), y - raio * Math.sin(a)];
  };
  const passos = Array.from({ length: 17 }, (_, i) => i);
  return [
    ...passos.map((i) => arco(64, i)),
    [64, y + 44],
    [41, y + 44],
    ...passos.reverse().map((i) => arco(41, i)),
    [-41, y + 44],
    [-64, y + 44],
  ];
};

/** Peça que a figura não usa: encolhe até sumir neste ponto */
const escondida = (x: number, y: number): Peca => ({
  pontos: circulo(x, y, 1),
  visivel: 0,
});

const cadeado = (y: number) => [
  retangulo(-92, -16, 26, 126),
  retangulo(-26, -16, 92, 126),
  alca(y),
  circulo(0, 44, 13),
  retangulo(-5, 48, 5, 84),
  escondida(0, 60),
];

/** Deita o ingresso de leve */
const inclinado = (pontos: Ponto[]): Ponto[] =>
  pontos.map(([x, y]) => {
    const co = Math.cos(-0.14);
    const se = Math.sin(-0.14);
    return [x * co - y * se, x * se + y * co + 18];
  });

const espelhado = (pontos: Ponto[]): Ponto[] =>
  pontos.map(([x, y]): Ponto => [x, -y]).reverse();

/** O corpo do ingresso, com meia mordida na linha do canhoto */
const corpoDoIngresso = (): Ponto[] => {
  const mordida = Array.from({ length: 9 }, (_, i): Ponto => {
    const a = ((i / 8) * Math.PI) / 2;
    return [76 - 13 * Math.cos(a), -78 + 13 * Math.sin(a)];
  });
  return [[-90.5, -78], ...mordida, ...espelhado(mordida), [-90.5, 78]];
};

/** O canhoto começa antes do picote: o cruzamento com o lilás dá o roxo */
const canhotoDoIngresso = (): Ponto[] => {
  const mordida = Array.from({ length: 9 }, (_, i): Ponto => {
    const a = Math.PI * (1 - i / 8);
    return [76 + 13 * Math.cos(a), -78 + 13 * Math.sin(a)];
  });
  return [
    [36, -78],
    ...mordida,
    [162, -78],
    [162, 78],
    ...espelhado(mordida),
    [36, 78],
  ];
};

const espelhadoDeLado = (pontos: Ponto[]): Ponto[] =>
  pontos.map(([x, y]) => [-x, y]);

/** Um pedaço de círculo (ou de elipse, com `raioY`), em graus */
const curva = (
  [cx, cy]: Ponto,
  raio: number,
  de: number,
  ate: number,
  { passos = 24, raioY = raio } = {}
): Ponto[] =>
  Array.from({ length: passos + 1 }, (_, i) => {
    const a = ((de + ((ate - de) * i) / passos) * Math.PI) / 180;
    return [cx + raio * Math.cos(a), cy + raioY * Math.sin(a)];
  });

/** Deita a chave, como quem vai pôr na fechadura */
const naChave = (pontos: Ponto[]): Ponto[] =>
  pontos.map(([x, y]) => {
    const co = Math.cos(-0.42);
    const se = Math.sin(-0.42);
    return [x * co - y * se, x * se + y * co + 8];
  });

/** O contorno dá a volta por fora e retorna por dentro: sobra o furo */
const argola = (cx: number, fora: number, dentro: number): Ponto[] =>
  Array.from({ length: PONTOS }, (_, i) => {
    const indo = i < PONTOS / 2;
    const a = ((indo ? i : PONTOS - 1 - i) / (PONTOS / 2 - 1)) * VOLTA;
    const raio = indo ? fora : dentro;
    return [cx + raio * Math.cos(a), raio * Math.sin(a)];
  });

const LADOS_DO_ENVELOPE: Ponto[][] = [
  [
    [-150, -74],
    [92, 126],
    [-150, 126],
  ],
  [
    [150, -74],
    [150, 126],
    [-92, 126],
  ],
];

/** As metades se cruzam no meio, como as peças da coroa */
const METADE_DO_PINO: Ponto[] = [
  [14, 122],
  [-6, 126],
  ...curva([0, -52], 92, 138, 278),
];
const METADE_DO_CORACAO: Ponto[] = [
  [0, 112],
  ...curva([-52, -44], 66, 152, 372),
];

/** Uma das três lâminas que giram enquanto a entrada é conferida */
const lamina = (qual: number): Ponto[] =>
  (
    [
      [0, -128],
      [70, 18],
      [-70, 18],
    ] as Ponto[]
  ).map(([x, y]) => {
    const co = Math.cos((qual * VOLTA) / 3);
    const se = Math.sin((qual * VOLTA) / 3);
    return [x * co - y * se, x * se + y * co];
  });

const DESENHOS: Record<Figura, (Ponto[] | Peca)[]> = {
  purim: [
    [
      [-150, -80],
      [35, 125],
      [-150, 125],
    ],
    [
      [150, -80],
      [150, 125],
      [-35, 125],
    ],
    [
      [0, -126],
      [109, 125],
      [-109, 125],
    ],
    escondida(-60, 110),
    escondida(0, 60),
    escondida(60, 110),
  ],
  igreja: [
    [
      [-132, 126],
      [-132, 44],
      [-22, -26],
      [-22, 126],
    ],
    [
      [132, 126],
      [132, 44],
      [22, -26],
      [22, 126],
    ],
    [
      [-54, 126],
      [-54, -42],
      [0, -132],
      [54, -42],
      [54, 126],
    ],
    portal(0, 40, 58, 126),
    retangulo(-3, -192, 3, -138),
    retangulo(-15, -177, 15, -171),
  ],
  eventos: [
    retangulo(-122, -28, 38, 126),
    retangulo(-38, -28, 122, 126),
    retangulo(-122, -84, 122, -28),
    retangulo(-67, -108, -57, -62),
    retangulo(57, -108, 67, -62),
    circulo(62, 74, 19),
  ],
  ingresso: [
    inclinado(corpoDoIngresso()),
    inclinado(canhotoDoIngresso()),
    inclinado(retangulo(-162, -78, -90, 78)),
    inclinado(retangulo(-68, -36, 16, -24)),
    inclinado(retangulo(-68, -4, -16, 8)),
    inclinado(retangulo(104, -20, 134, 20)),
  ],
  financeiro: [
    retangulo(-128, 34, -28, 126),
    retangulo(28, -112, 128, 126),
    retangulo(-50, -36, 50, 126),
    moeda(-89, 22),
    moeda(-94, 2),
    moeda(-86, -18),
  ],
  comunidade: [
    portal(-88, 132, -8, 126),
    portal(88, 132, -8, 126),
    portal(0, 156, -44, 126),
    circulo(-88, -46, 26),
    circulo(0, -90, 32),
    circulo(88, -46, 26),
  ],
  pessoa: [
    ombros(-122, 34),
    ombros(-34, 122),
    circulo(0, -66, 50),
    escondida(-40, 60),
    escondida(0, -60),
    escondida(40, 60),
  ],
  fechado: cadeado(-28),
  aberto: cadeado(-66),
  chave: [
    naChave(argola(-92, 68, 31)),
    naChave([
      [78, -4],
      [160, -4],
      [160, 66],
      [132, 66],
      [132, 40],
      [108, 40],
      [108, 58],
      [78, 58],
    ]),
    naChave(retangulo(-44, -17, 160, 17)),
    escondida(-92, 0),
    escondida(0, 0),
    escondida(90, 20),
  ],
  carta: [
    ...LADOS_DO_ENVELOPE,
    [
      [-150, -74],
      [150, -74],
      [0, 50],
    ],
    circulo(0, 40, 15),
    escondida(-20, -20),
    escondida(20, -20),
  ],
  cartaAberta: [
    ...LADOS_DO_ENVELOPE,
    [
      [-150, -74],
      [0, -186],
      [150, -74],
    ],
    [
      [-88, -132],
      [88, -132],
      [88, -22],
      [0, 50],
      [-88, -22],
    ],
    escondida(-20, -20),
    escondida(20, -20),
  ],
  cracha: [
    retangulo(-104, -78, 22, 126),
    retangulo(-22, -78, 104, 126),
    [
      [-76, -196],
      [-44, -196],
      [0, -112],
      [44, -196],
      [76, -196],
      [17, -62],
      [-17, -62],
    ],
    circulo(0, -8, 36),
    retangulo(-82, 56, 82, 102),
    escondida(0, 80),
  ],
  celular: [
    [
      ...curva([-84, -138], 24, 180, 270, { passos: 8 }),
      [-8, -162],
      [-8, 126],
      ...curva([-84, 102], 24, 90, 180, { passos: 8 }),
    ],
    [
      [-52, -162],
      ...curva([24, -138], 24, 270, 360, { passos: 8 }),
      ...curva([24, 102], 24, 0, 90, { passos: 8 }),
      [-52, 126],
    ],
    [
      ...curva([24, -88], 18, 180, 270, { passos: 6 }),
      ...curva([134, -88], 18, 270, 360, { passos: 6 }),
      ...curva([134, -34], 18, 0, 90, { passos: 6 }),
      [62, -16],
      [34, 14],
      [34, -16],
      ...curva([24, -34], 18, 90, 180, { passos: 6 }),
    ],
    circulo(-30, 100, 11),
    retangulo(36, -80, 122, -69),
    retangulo(36, -54, 92, -43),
  ],
  pino: [
    METADE_DO_PINO,
    espelhadoDeLado(METADE_DO_PINO),
    curva([0, 118], 118, 0, 360, { passos: 47, raioY: 12 }),
    circulo(0, -52, 35),
    escondida(0, -52),
    escondida(0, -52),
  ],
  casa: [
    retangulo(-104, -22, 26, 126),
    retangulo(-26, -22, 104, 126),
    [
      [-140, -8],
      [0, -134],
      [140, -8],
    ],
    retangulo(-20, 52, 20, 126),
    retangulo(-80, 24, -46, 58),
    retangulo(46, 24, 80, 58),
  ],
  saude: [
    METADE_DO_CORACAO,
    espelhadoDeLado(METADE_DO_CORACAO),
    [...curva([0, -30], 156, 28, 152), ...curva([0, -52], 150, 146, 34)],
    retangulo(-9, -52, 9, 20),
    retangulo(-36, -25, 36, -7),
    escondida(0, 0),
  ],
  megafone: [
    retangulo(-146, -52, -24, 48),
    [
      [-58, -52],
      [84, -122],
      [84, 118],
      [-58, 48],
    ],
    [
      [-116, 20],
      [-52, 20],
      [-34, 126],
      [-98, 126],
    ],
    retangulo(108, -9, 152, 7),
    [
      [103, -59],
      [140, -82],
      [149, -69],
      [112, -46],
    ],
    [
      [112, 44],
      [149, 67],
      [140, 80],
      [103, 57],
    ],
  ],
  folha: [
    retangulo(-104, -92, 26, 126),
    retangulo(-26, -92, 104, 126),
    retangulo(-54, -126, 54, -66),
    retangulo(-72, -32, 72, -20),
    retangulo(-72, 4, 72, 16),
    retangulo(-72, 40, 8, 52),
  ],
  giro: [
    lamina(1),
    lamina(2),
    lamina(0),
    escondida(0, 0),
    escondida(0, 0),
    escondida(0, 0),
  ],
};

export const FIGURAS = Object.fromEntries(
  Object.entries(DESENHOS).map(([nome, pecas]) => [
    nome,
    pecas.map((peca): Peca => {
      if (!Array.isArray(peca)) return peca;
      return {
        pontos: peca.length === PONTOS ? peca : contorno(peca),
        visivel: 1,
      };
    }),
  ])
) as Record<Figura, Peca[]>;

/** As três da coroa; as menores são da cor do papel */
export const COR_DAS_PECAS = ['#baa0e9', '#f26b4a', '#edaa3b'];
/** Onde duas ou três peças se cruzam: quem é pintada, a cor e quem recorta */
export const CRUZAMENTOS: [number, string, number[]][] = [
  [0, '#97407c', [1]],
  [0, '#f7d9a5', [2]],
  [1, '#f28a3e', [2]],
  [0, '#4b1f5c', [1, 2]],
];

/**
 * O contorno `para` começando no ponto mais perto de onde a peça está: é o giro
 * que anda menos. Sem isto a peça se torce no caminho.
 */
export function casarPontos(de: Ponto[], para: Ponto[]): Ponto[] {
  let menor = Infinity;
  let giro = 0;
  for (let k = 0; k < PONTOS; k++) {
    let soma = 0;
    for (let j = 0; j < PONTOS; j += 4) {
      const [x, y] = para[(j + k) % PONTOS];
      soma += (x - de[j][0]) ** 2 + (y - de[j][1]) ** 2;
    }
    if (soma < menor) {
      menor = soma;
      giro = k;
    }
  }
  return para.map((_, j) => para[(j + giro) % PONTOS]);
}
