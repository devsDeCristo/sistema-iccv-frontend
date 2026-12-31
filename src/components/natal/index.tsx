import { memo, useMemo } from 'react';
import { Box, Tooltip } from '@mui/material';
import { keyframes } from '@emotion/react';

/**
 * Decoração de Natal, só com símbolos cristãos (sem Papai Noel): pisca-pisca
 * na barra do topo, Estrela de Belém sobre a logo, neve e a estrela-guia dos
 * Magos cruzando a tela. Cores tradicionais de Natal, não as do tema.
 *
 * Vale do 1º de dezembro ao Dia de Reis (6/1), pela data do navegador; fora
 * disso nada é desenhado. Tudo em `memo`: a barra se redesenha a toda hora, e
 * estes enfeites não mudam. A frase da estrela acompanha o tempo litúrgico.
 */
function fraseDeNatal(hoje = new Date()): string | null {
  const mes = hoje.getMonth();
  const dia = hoje.getDate();
  if (mes === 11 && dia < 25) return 'Preparai o caminho do Senhor (Mc 1,3)';
  if (mes === 11 && dia < 31)
    return 'Hoje vos nasceu o Salvador, que é o Cristo Senhor (Lc 2,11)';
  if ((mes === 11 && dia === 31) || (mes === 0 && dia === 1))
    return 'Feliz Ano Novo! O Senhor te abençoe e te guarde (Nm 6,24)';
  if (mes === 0 && dia <= 6)
    return 'Vimos a sua estrela no Oriente e viemos adorá-lo (Mt 2,2)';
  return null;
}

const OURO = '#F5C542';
/** Um dos seis braços do floco: a haste e dois pares de galhos em V. */
const BRACO_DO_FLOCO = 'M0 0V-10M0-6.5l-3-3M0-6.5l3-3M0-3l-2-2M0-3l2-2';
/**
 * Lâmpadas âmbar, luz quente de pisca de casa. Três tons bem próximos, só
 * para o fio não parecer carimbado: `viva` é o corpo, `borda` o vidro escuro.
 */
const CORES_DO_PISCA = [
  { viva: '#FFB300', borda: '#9A5B00' },
  { viva: '#FFC233', borda: '#A06400' },
  { viva: '#FFA41B', borda: '#8F4E00' },
];

const semMovimento = '@media (prefers-reduced-motion: reduce)';

/**
 * O piscar segue um programa, como o controlador de um pisca de verdade: dois
 * circuitos (lâmpadas intercaladas) e uma sequência de 20s que se repete.
 * Cada ponto é [segundo, circuito A, circuito B], 0 apagada e 1 acesa; entre
 * dois pontos a luz vai de um nível ao outro, então ponto colado no anterior
 * é troca seca, e ponto afastado é fade.
 */
const DURACAO_DO_PROGRAMA = 20;
const PROGRAMA_DO_PISCA: [number, number, number][] = [
  // 1. pisca alternado seco, trocando a cada meio segundo (0–6s)
  ...Array.from({ length: 12 }, (_, k): [number, number, number][] => {
    const a = k % 2 ? 0 : 1;
    return [
      [k * 0.5, a, 1 - a],
      [k * 0.5 + 0.48, a, 1 - a],
    ];
  }).flat(),
  // 2. os dois acendem e apagam juntos, devagar (6–11s)
  [6, 0, 0],
  [7.25, 1, 1],
  [8.5, 0, 0],
  [9.75, 1, 1],
  [11, 0, 0],
  // 3. ondas: um sobe enquanto o outro desce (11–16s)
  [12.25, 1, 0],
  [13.5, 0, 1],
  [14.75, 1, 0],
  [16, 1, 1],
  // 4. aceso fixo, com duas piscadinhas no fim (16–20s)
  [18.4, 1, 1],
  [18.45, 0, 0],
  [18.7, 0, 0],
  [18.75, 1, 1],
  [19, 1, 1],
  [19.05, 0, 0],
  [19.3, 0, 0],
  [19.35, 1, 1],
  [20, 1, 1],
];
// só opacidade, da camada "acesa" de cada lâmpada: o navegador anima isso
// sem redesenhar a barra (animar filter redesenhava tudo a cada quadro)
const circuito = (qual: 1 | 2) =>
  keyframes`${PROGRAMA_DO_PISCA.map(
    ([segundo, a, b]) =>
      `${((segundo / DURACAO_DO_PROGRAMA) * 100).toFixed(2)}% { opacity: ${
        qual === 1 ? a : b
      }; }`
  ).join('\n')}`;
const CIRCUITOS = [circuito(1), circuito(2)];

const cintilar = keyframes`
  0%, 100% { transform: scale(1); opacity: .8; }
  50% { transform: scale(1.18); opacity: 1; }
`;
const cair = keyframes`
  0% { transform: translate(0, -5vh) rotate(0deg); }
  50% { transform: translate(24px, 50vh) rotate(180deg); }
  100% { transform: translate(-8px, 105vh) rotate(360deg); }
`;
const cometa = keyframes`
  0% { transform: translate(-15vw, 22vh) rotate(-8deg); opacity: 0; }
  1% { opacity: 1; }
  7% { transform: translate(115vw, 6vh) rotate(-8deg); opacity: 0; }
  100% { transform: translate(115vw, 6vh) rotate(-8deg); opacity: 0; }
`;

/** Sorteio com semente fixa: pisca e festão saem iguais em toda tela e todo render. */
function sorteador(semente: number) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Vãos sorteados; o fio usa só os que cabem na largura do monitor. */
const VAOS_DO_PISCA = 80;

/**
 * Cada vão e sua lâmpada, sorteados uma vez com semente fixa: largura e
 * caimento do vão, onde a lâmpada se prende, a inclinação e o tom. O fio não
 * se repete em padrão, e mesmo assim a barra sai igual em todo carregamento.
 * O piscar não é sorteado: segue o programa dos dois circuitos.
 */
const PISCAS = (() => {
  const sortear = sorteador(2025);
  const entre = (min: number, max: number) => min + sortear() * (max - min);
  return Array.from({ length: VAOS_DO_PISCA }, () => {
    return {
      vao: Math.round(entre(44, 62)),
      flecha: entre(6.5, 11.5),
      posicao: entre(0.3, 0.7),
      inclinacao: entre(-13, 13),
      cor: Math.floor(sortear() * CORES_DO_PISCA.length),
    };
  });
})();

/**
 * Degradês do vidro, um por cor: miolo quase branco (o filamento aceso),
 * a cor no corpo e o tom escuro na borda. Uma vez só na página; as lâmpadas
 * apontam para eles pelo id.
 */
function DegradesDoVidro() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {CORES_DO_PISCA.map((cor, k) => (
          <radialGradient
            key={k}
            id={`natal-vidro-${k}`}
            cx="50%"
            cy="45%"
            r="65%"
          >
            <stop offset="0" stopColor="#FFFDF0" />
            <stop offset=".32" stopColor={cor.viva} />
            <stop offset=".75" stopColor={cor.viva} />
            <stop offset="1" stopColor={cor.borda} />
          </radialGradient>
        ))}
        <linearGradient id="natal-soquete" x1="0" x2="1">
          <stop offset="0" stopColor="#050505" />
          <stop offset=".4" stopColor="#3C3C3C" />
          <stop offset="1" stopColor="#050505" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Vidro em gota com reflexo, no degradê da cor da lâmpada. */
function Vidro({ k }: { k: number }) {
  return (
    <svg width="12" height="14" viewBox="0 12.5 12 14" display="block">
      <path
        d="M2.6 12.5H9.4C11 15.5 10.8 19 9 22C8 23.8 6.8 25.6 6 26.4C5.2 25.6 4 23.8 3 22C1.2 19 1 15.5 2.6 12.5Z"
        fill={`url(#natal-vidro-${k})`}
      />
      <path
        d="M4 14.6C3.3 16.6 3.4 19 4.4 21.2"
        fill="none"
        stroke="#fff"
        strokeOpacity=".75"
        strokeWidth=".9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Lâmpada C9: argolinha prateada, soquete preto com anel na cor da lâmpada
 * e vidro em gota com reflexo.
 *
 * O vidro vem em duas camadas: a apagada (escurecida, sempre ali) e, por
 * cima, a acesa com o halo. O piscar só muda a opacidade da acesa, o que o
 * navegador faz sem redesenhar nada; os filtros e o halo são desenhados uma
 * vez só.
 */
function Lampada({
  pisca,
  circuito,
}: {
  pisca: (typeof PISCAS)[number];
  circuito: number;
}) {
  const k = pisca.cor;
  const viva = CORES_DO_PISCA[k].viva;
  return (
    <>
      <svg width="12" height="12.5" viewBox="0 0 12 12.5" display="block">
        <circle
          cx="6"
          cy="2"
          r="1.5"
          fill="none"
          stroke="#C8C8C8"
          strokeWidth=".9"
        />
        <rect
          x="3.2"
          y="3.4"
          width="5.6"
          height="7"
          rx="1"
          fill="url(#natal-soquete)"
        />
        <rect x="2.6" y="9.4" width="6.8" height="3.1" rx="1" fill="#000" />
        <rect
          x="2.6"
          y="9.4"
          width="6.8"
          height="3.1"
          rx="1"
          fill={viva}
          opacity=".55"
        />
      </svg>
      <Box sx={{ position: 'relative', width: 12, height: 14 }}>
        <Box sx={{ filter: 'brightness(.4) saturate(.6)' }}>
          <Vidro k={k} />
        </Box>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            willChange: 'opacity',
            animation: `${CIRCUITOS[circuito]} ${DURACAO_DO_PROGRAMA}s linear infinite`,
            [semMovimento]: { animation: 'none' },
          }}
        >
          {/* halo: degradê pronto, no lugar do drop-shadow animado */}
          <Box
            sx={{
              position: 'absolute',
              left: -9,
              top: -7,
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${viva}8C 0, ${viva}33 38%, transparent 70%)`,
            }}
          />
          <Box sx={{ position: 'relative' }}>
            <Vidro k={k} />
          </Box>
        </Box>
      </Box>
    </>
  );
}

/**
 * Um vão do fio: dois fios pretos trançados (afastam no meio e se juntam nos
 * apoios) e uma lâmpada presa ao longo da curva, perpendicular ao fio.
 */
function Vao({
  pisca,
  circuito,
}: {
  pisca: (typeof PISCAS)[number];
  circuito: number;
}) {
  const { vao, flecha } = pisca;
  // curva quadrática de (0,1) a (vao,1) com controle em (vao/2, flecha+1)
  const t = pisca.posicao;
  const x = vao * t;
  const y = 1 + 2 * (1 - t) * t * flecha;
  // a lâmpada acompanha a inclinação do fio, mas a gravidade puxa para baixo
  const angulo =
    ((Math.atan2(2 * flecha * (1 - 2 * t), vao) * 180) / Math.PI) * 0.7 +
    pisca.inclinacao;
  return (
    <Box sx={{ flex: `0 0 ${vao}px`, position: 'relative' }}>
      <svg
        width={vao}
        height={flecha + 6}
        style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}
      >
        <path
          d={`M0 1Q${vao / 2 + 5} ${flecha + 5} ${vao} 1`}
          fill="none"
          stroke="#0A0A0A"
          strokeWidth="1.4"
        />
        <path
          d={`M0 1Q${vao / 2} ${flecha + 1} ${vao} 1`}
          fill="none"
          stroke="#111"
          strokeWidth="1.7"
        />
        {/* brilho fino no fio, que dá volume de cabo plástico */}
        <path
          d={`M0 0.5Q${vao / 2} ${flecha + 0.5} ${vao} 0.5`}
          fill="none"
          stroke="rgba(255,255,255,.18)"
          strokeWidth=".5"
        />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          top: y - 2,
          left: x - 6,
          transformOrigin: '6px 2px',
          transform: `rotate(${angulo}deg) scale(.72)`,
        }}
      >
        <Lampada pisca={pisca} circuito={circuito} />
      </Box>
    </Box>
  );
}

/**
 * Pisca-pisca no alto da barra do topo, de ponta a ponta: fio trançado
 * correndo junto da borda de cima e lâmpadas âmbar pequenas penduradas. Vai
 * antes do Toolbar, que desenha por cima: logo e botões nunca ficam atrás de
 * lâmpada. Não pega clique.
 */
export const FioDePisca = memo(function FioDePisca() {
  // só os vãos que cabem na maior largura que a janela pode ter (a do
  // monitor): desenhar os 80 sempre animava lâmpada fora da tela
  const piscas = useMemo(() => {
    let largura = 0;
    return PISCAS.filter((pisca) => {
      const cabe = largura < window.screen.width + 60;
      largura += pisca.vao;
      return cabe;
    });
  }, []);
  if (!fraseDeNatal()) return null;
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        // folga embaixo para o halo das lâmpadas sumir sem corte reto
        height: 44,
        display: 'flex',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <DegradesDoVidro />
      <Box sx={{ display: 'flex', ml: '-24px' }}>
        {piscas.map((pisca, i) => (
          <Vao key={i} pisca={pisca} circuito={i % 2} />
        ))}
      </Box>
    </Box>
  );
});

/** Largura e caimento de cada onda do festão (dois vãos do pisca). */
const ONDA_DO_FESTAO = 104;
const CAIMENTO_DO_FESTAO = 13;
/** Largura desenhada: cobre monitor largo; o resto o overflow corta. */
const LARGURA_DO_FESTAO = 2700;

/**
 * Camadas de agulhas, de trás para a frente: as escuras e compridas dão o
 * volume, as claras e curtas por cima fazem as pontas brilharem.
 */
const AGULHAS_DO_FESTAO = [
  { cor: '#0B2E12', porPx: 2.4, min: 4, max: 7.5, espessura: 1.1 },
  { cor: '#185C24', porPx: 2.6, min: 3.5, max: 7, espessura: 0.9 },
  { cor: '#2C8038', porPx: 1.8, min: 3, max: 6, espessura: 0.8 },
  { cor: '#6CBF6F', porPx: 0.6, min: 2, max: 4.5, espessura: 0.6 },
];

/** Miolo do festão: a mesma onda, como um traço grosso por baixo das agulhas. */
const MIOLO_DO_FESTAO =
  'M0 0' +
  Array.from(
    { length: Math.ceil(LARGURA_DO_FESTAO / ONDA_DO_FESTAO) },
    (_, k) => {
      const x = k * ONDA_DO_FESTAO;
      return `Q${x + ONDA_DO_FESTAO / 2} ${CAIMENTO_DO_FESTAO * 2} ${x + ONDA_DO_FESTAO} 0`;
    }
  ).join('');

/** Uma camada de agulhas como um único path: centenas de risquinhos soltos. */
function agulhas(camada: (typeof AGULHAS_DO_FESTAO)[number], semente: number) {
  const sortear = sorteador(semente);
  const total = Math.round(LARGURA_DO_FESTAO * camada.porPx);
  let d = '';
  for (let n = 0; n < total; n++) {
    const x = sortear() * LARGURA_DO_FESTAO;
    // altura do miolo naquele x: a onda cai e volta ao alto a cada vão
    const t = (x % ONDA_DO_FESTAO) / ONDA_DO_FESTAO;
    const y = 4 * t * (1 - t) * CAIMENTO_DO_FESTAO;
    // a agulha nasce perto do miolo e sai para qualquer lado
    const angulo = sortear() * Math.PI * 2;
    const tamanho = camada.min + sortear() * (camada.max - camada.min);
    const x0 = x + (sortear() - 0.5) * 3;
    const y0 = y + (sortear() - 0.5) * 3;
    d += `M${x0.toFixed(1)} ${y0.toFixed(1)}l${(Math.cos(angulo) * tamanho).toFixed(1)} ${(Math.sin(angulo) * tamanho).toFixed(1)}`;
  }
  return d;
}

/**
 * O festão vira uma imagem, montada uma vez por sessão: são ~20 mil agulhas,
 * e como SVG na página elas pesavam ~430 KB no DOM e eram redesenhadas junto
 * com a barra. Como imagem, o navegador rasteriza uma vez e reaproveita. A
 * URL não é liberada de propósito: vale enquanto a aba estiver aberta.
 */
let urlDoFestao: string | undefined;
function imagemDoFestao() {
  if (!urlDoFestao) {
    const agulhasSvg = AGULHAS_DO_FESTAO.map(
      (camada, k) =>
        `<path d="${agulhas(camada, 11 + k * 97)}" stroke="${camada.cor}" stroke-width="${camada.espessura}"/>`
    ).join('');
    // a sombra em pixels: com a caixa do desenho ela saía cortada
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA_DO_FESTAO}" height="40">` +
      `<defs><filter id="s" filterUnits="userSpaceOnUse" x="0" y="-20" width="${LARGURA_DO_FESTAO}" height="70">` +
      `<feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-opacity=".5"/></filter></defs>` +
      `<g filter="url(#s)" fill="none" stroke-linecap="round">` +
      `<path d="${MIOLO_DO_FESTAO}" stroke="#0A2A10" stroke-width="8"/>${agulhasSvg}</g></svg>`;
    urlDoFestao = URL.createObjectURL(
      new Blob([svg], { type: 'image/svg+xml' })
    );
  }
  return urlDoFestao;
}

/**
 * Festão verde preso no alto da barra, caindo em ondas por trás do
 * pisca-pisca. Desenhado agulha por agulha (sorteio com semente fixa), em
 * camadas do verde-escuro às pontas claras, com uma sombra leve embaixo.
 * Estático: vira imagem uma vez e não anima.
 */
export const FestaoDeNatal = memo(function FestaoDeNatal() {
  if (!fraseDeNatal()) return null;
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <img
        src={imagemDoFestao()}
        alt=""
        draggable={false}
        width={LARGURA_DO_FESTAO}
        height={40}
        style={{ position: 'absolute', top: 0, left: -30, maxWidth: 'none' }}
      />
    </Box>
  );
});

/** Tons de vermelho dos laços: claro no alto, fechado embaixo. */
const TONS_DO_LACO = [
  ['#FF5A5F', '#B3101C'],
  ['#F23B3B', '#9E0B14'],
  ['#FF6B57', '#C0141E'],
];

/**
 * Cada laço sorteado uma vez (semente fixa): um pouco torto, de tamanho e tom
 * próprios, com as fitas de comprimentos diferentes, como laço amarrado à
 * mão. Ficam nos apoios do festão, pulando uma onda.
 */
const LACOS = (() => {
  const sortear = sorteador(1225);
  const entre = (min: number, max: number) => min + sortear() * (max - min);
  return Array.from(
    { length: Math.ceil(LARGURA_DO_FESTAO / (ONDA_DO_FESTAO * 2)) },
    (_, k) => ({
      x: (k * 2 + 1) * ONDA_DO_FESTAO + entre(-3, 3),
      // desce um pouco do apoio: no alto da barra ele sairia cortado
      y: 9.5 + entre(-0.8, 0.8),
      giro: entre(-14, 14),
      tamanho: entre(0.85, 1.12),
      fitaEsquerda: entre(0.82, 1.2),
      fitaDireita: entre(0.82, 1.2),
      tom: Math.floor(sortear() * TONS_DO_LACO.length),
    })
  );
})();

/**
 * Laços vermelhos pequenos nos apoios do festão, pulando uma onda. São uma
 * camada à parte, desenhada depois do pisca-pisca: o laço fica por cima dos
 * fios, como quem amarra o festão e o fio juntos. Mesmas coordenadas do
 * festão (desenho deslocado 30px para a esquerda).
 *
 * As peças (alça, fita, nó) são desenhadas uma vez, do lado esquerdo, e cada
 * laço as monta espelhando para a direita. A cor vem de quem usa a peça, por
 * isso o corpo delas não tem `fill`; só as sombras e brilhos têm cor própria.
 */
export const LacosDeNatal = memo(function LacosDeNatal() {
  if (!fraseDeNatal()) return null;
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <svg
        width={LARGURA_DO_FESTAO}
        height="40"
        style={{ position: 'absolute', top: 0, left: -30 }}
      >
        <defs>
          <filter
            id="natal-laco-sombra"
            filterUnits="userSpaceOnUse"
            x="0"
            y="-20"
            width={LARGURA_DO_FESTAO}
            height="70"
          >
            <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodOpacity=".55" />
          </filter>
          {TONS_DO_LACO.map(([claro, fechado], k) => (
            <linearGradient
              key={k}
              id={`natal-laco-${k}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0" stopColor={claro} />
              <stop offset="1" stopColor={fechado} />
            </linearGradient>
          ))}
          {/* alça esquerda: a fita dobrada, o oco escuro e o brilho no alto */}
          <g id="natal-laco-alca">
            <path d="M-1-.6C-3.5-5.6-9.6-6.3-9.9-1.6-10.1 2.3-5 3.3-1 .8Z" />
            <path
              d="M-2.7-.5C-4.5-3.3-7.9-3.8-8.2-1.6-8.3.3-5.3.9-2.7-.1Z"
              fill="#5A0710"
              fillOpacity=".55"
              stroke="none"
            />
            <path
              d="M-2.1-1.9C-3.9-4.5-7.5-5.2-8.9-3.1"
              fill="none"
              stroke="#fff"
              strokeOpacity=".55"
              strokeWidth=".55"
              strokeLinecap="round"
            />
          </g>
          {/* fita esquerda: torcida no meio, com ponta cortada em V */}
          <g id="natal-laco-fita">
            <path d="M-1 1.2C-2 4-3.6 6.6-5.5 9.7L-3.7 9-2.7 10.7C-1.6 7.7-.4 4.7.6 1.6Z" />
            <path
              d="M-1 1.2C-1.6 3.2-2.4 4.6-3.3 6-2.4 5.6-1.5 3.9-.2 1.4Z"
              fill="#5A0710"
              fillOpacity=".45"
              stroke="none"
            />
          </g>
          {/* nó, com as dobras do aperto */}
          <g id="natal-laco-no">
            <rect x="-1.8" y="-2" width="3.6" height="3.8" rx="1.2" />
            <path
              d="M-.9-1.6C-.5-.4-.5.6-.9 1.5M.9-1.6C.5-.4.5.6.9 1.5"
              fill="none"
              stroke="#5A0710"
              strokeOpacity=".6"
              strokeWidth=".35"
            />
            <path
              d="M-1-1.3C-.3-1.6.3-1.6 1-1.3"
              fill="none"
              stroke="#fff"
              strokeOpacity=".5"
              strokeWidth=".4"
              strokeLinecap="round"
            />
          </g>
        </defs>
        <g
          filter="url(#natal-laco-sombra)"
          stroke="#5E0710"
          strokeWidth=".35"
          strokeLinejoin="round"
        >
          {LACOS.map((laco, k) => (
            <g
              key={k}
              fill={`url(#natal-laco-${laco.tom})`}
              transform={`translate(${laco.x} ${laco.y}) rotate(${laco.giro}) scale(${laco.tamanho})`}
            >
              <use
                href="#natal-laco-fita"
                transform={`scale(1 ${laco.fitaEsquerda})`}
              />
              <use
                href="#natal-laco-fita"
                transform={`scale(-1 ${laco.fitaDireita})`}
              />
              <use href="#natal-laco-alca" />
              <use href="#natal-laco-alca" transform="scale(-1 1)" />
              <use href="#natal-laco-no" />
            </g>
          ))}
        </g>
      </svg>
    </Box>
  );
});

/**
 * Estrela de Belém no fim de "Eventos", um pouco acima da linha, como um
 * sobrescrito; a frase do tempo litúrgico vai no tooltip.
 */
export const EstrelaDeBelem = memo(function EstrelaDeBelem() {
  const frase = fraseDeNatal();
  if (!frase) return null;
  return (
    <Tooltip title={frase}>
      <Box
        component="span"
        aria-label={frase}
        sx={{
          display: 'inline-flex',
          ml: '3px',
          verticalAlign: 'top',
          position: 'relative',
          top: -5,
          // brilho fixo: só escala e opacidade animam, sem redesenho
          filter: `drop-shadow(0 0 4px ${OURO})`,
          animation: `${cintilar} 2.4s ease-in-out infinite`,
          [semMovimento]: { animation: 'none' },
        }}
      >
        <svg width="12" height="16" viewBox="0 0 24 32" fill={OURO}>
          <path d="M12 0 13.6 10.4 24 12 13.6 13.6 12 32 10.4 13.6 0 12 10.4 10.4Z" />
        </svg>
      </Box>
    </Tooltip>
  );
});

/** Neve e estrela-guia por cima da tela inteira, sem pegar clique. */
export const NeveDeNatal = memo(function NeveDeNatal() {
  const flocos = useMemo(
    () =>
      // 36 no computador; em tela estreita eles lotavam, então lá a conta é
      // ~1 floco a cada 55px (7 num celular de 375px)
      Array.from(
        {
          length:
            window.innerWidth < 900
              ? Math.max(6, Math.round(window.innerWidth / 55))
              : 36,
        },
        () => {
          const duracao = 9 + Math.random() * 9;
          return {
            left: `${Math.random() * 100}%`,
            size: 12 + Math.random() * 10,
            opacity: 0.35 + Math.random() * 0.25,
            duracao,
            // atraso negativo: a tela já abre nevando, sem esperar o 1º floco
            atraso: -Math.random() * duracao,
          };
        }
      ),
    []
  );
  if (!fraseDeNatal()) return null;
  return (
    <Box
      aria-hidden
      sx={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        // acima da régua lateral (1200), abaixo dos modais (1300)
        zIndex: 1250,
        [semMovimento]: { display: 'none' },
      }}
    >
      {flocos.map((f, i) => (
        <Box
          key={i}
          component="svg"
          viewBox="-12 -12 24 24"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duracao}s`,
            animationDelay: `${f.atraso}s`,
          }}
          sx={{
            position: 'absolute',
            top: 0,
            stroke: '#fff',
            strokeWidth: 1.8,
            strokeLinecap: 'round',
            fill: 'none',
            // o halo azulado deixa o floco visível também no tema claro
            filter: 'drop-shadow(0 0 1.5px rgb(60,100,170))',
            animation: `${cair} linear infinite`,
          }}
        >
          {[0, 60, 120, 180, 240, 300].map((graus) => (
            <path
              key={graus}
              d={BRACO_DO_FLOCO}
              transform={`rotate(${graus})`}
            />
          ))}
        </Box>
      ))}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 120,
          height: 4,
          borderRadius: 4,
          background: `linear-gradient(90deg, transparent, ${OURO})`,
          animation: `${cometa} 30s ease-out infinite`,
          animationDelay: '4s',
          opacity: 0,
          '&::after': {
            content: '""',
            position: 'absolute',
            right: -4,
            top: -3,
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: '#FFF6D5',
            boxShadow: `0 0 12px 4px ${OURO}`,
          },
        }}
      />
    </Box>
  );
});
