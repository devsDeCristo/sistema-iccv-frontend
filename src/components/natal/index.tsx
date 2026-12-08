import { useMemo } from 'react';
import { Box, Tooltip } from '@mui/material';
import { keyframes } from '@emotion/react';

/**
 * Decoração de Natal, só com símbolos cristãos (sem Papai Noel): pisca-pisca
 * na barra do topo, Estrela de Belém sobre a logo, neve e a estrela-guia dos
 * Magos cruzando a tela. Cores tradicionais de Natal, não as do tema.
 *
 * Vale do 1º de dezembro ao Dia de Reis (6/1), pela data do navegador; fora
 * disso nada é desenhado. A frase da estrela acompanha o tempo litúrgico.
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

const piscar = keyframes`
  0%, 100% {
    filter: brightness(1.15) drop-shadow(0 0 3px currentColor)
      drop-shadow(0 0 8px currentColor);
  }
  50% { filter: brightness(.4) saturate(.6); }
`;
const cintilar = keyframes`
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 3px ${OURO}); }
  50% { transform: scale(1.18); filter: drop-shadow(0 0 9px ${OURO}); }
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

/** Leve desvio de cada lâmpada, para o fio não parecer régua. */
const INCLINACOES = [-10, 7, -4, 9, -7, 3, -9, 5];
/** Onde, ao longo do vão, a lâmpada se prende (0 a 1). */
const POSICOES = [0.5, 0.4, 0.6, 0.46, 0.56, 0.36];

/** Largura e caimento de cada vão do fio. */
const VAO = 52;
const FLECHA = 9;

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

/**
 * Lâmpada C9: argolinha prateada, soquete preto com anel na cor da lâmpada
 * e vidro em gota com reflexo. O vidro é um SVG à parte para só ele brilhar.
 */
function Lampada({ i }: { i: number }) {
  const k = i % CORES_DO_PISCA.length;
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
          fill={CORES_DO_PISCA[k].viva}
          opacity=".55"
        />
      </svg>
      <Box
        component="svg"
        width={12}
        height={14}
        viewBox="0 12.5 12 14"
        sx={{
          display: 'block',
          color: CORES_DO_PISCA[k].viva,
          animation: `${piscar} 2.2s ease-in-out infinite`,
          // dois circuitos alternados, como os fios de verdade, com
          // uma pequena folga entre lâmpadas do mesmo circuito
          animationDelay: `${(i % 2) * 1.1 + (i % 5) * 0.07}s`,
          [semMovimento]: { animation: 'none' },
        }}
      >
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
      </Box>
    </>
  );
}

/**
 * Um vão do fio: dois fios pretos trançados (afastam no meio e se juntam nos
 * apoios) e uma lâmpada presa ao longo da curva, perpendicular ao fio.
 */
function Vao({ i, vao, flecha }: { i: number; vao: number; flecha: number }) {
  // curva quadrática de (0,1) a (vao,1) com controle em (vao/2, flecha+1)
  const t = POSICOES[i % POSICOES.length];
  const x = vao * t;
  const y = 1 + 2 * (1 - t) * t * flecha;
  // a lâmpada acompanha a inclinação do fio, mas a gravidade puxa para baixo
  const angulo =
    ((Math.atan2(2 * flecha * (1 - 2 * t), vao) * 180) / Math.PI) * 0.7 +
    INCLINACOES[i % INCLINACOES.length];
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
        <Lampada i={i} />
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
export function FioDePisca() {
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
      {/* sobra vão de propósito: o overflow corta o que não cabe na tela */}
      <Box sx={{ display: 'flex', ml: '-24px' }}>
        {Array.from({ length: 80 }, (_, i) => (
          <Vao key={i} i={i} vao={VAO} flecha={FLECHA} />
        ))}
      </Box>
    </Box>
  );
}

/** Estrela de Belém sobre a logo; a frase do tempo litúrgico vai no tooltip. */
export function EstrelaDeBelem() {
  const frase = fraseDeNatal();
  if (!frase) return null;
  return (
    <Tooltip title={frase}>
      <Box
        component="span"
        aria-label={frase}
        sx={{
          position: 'absolute',
          top: -6,
          left: 0,
          display: 'flex',
          animation: `${cintilar} 2.4s ease-in-out infinite`,
          [semMovimento]: { animation: 'none' },
        }}
      >
        <svg width="18" height="24" viewBox="0 0 24 32" fill={OURO}>
          <path d="M12 0 13.6 10.4 24 12 13.6 13.6 12 32 10.4 13.6 0 12 10.4 10.4Z" />
        </svg>
      </Box>
    </Tooltip>
  );
}

/** Neve e estrela-guia por cima da tela inteira, sem pegar clique. */
export function NeveDeNatal() {
  const flocos = useMemo(
    () =>
      Array.from({ length: 36 }, () => {
        const duracao = 9 + Math.random() * 9;
        return {
          left: `${Math.random() * 100}%`,
          size: 12 + Math.random() * 10,
          opacity: 0.35 + Math.random() * 0.25,
          duracao,
          // atraso negativo: a tela já abre nevando, sem esperar o 1º floco
          atraso: -Math.random() * duracao,
        };
      }),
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
}
