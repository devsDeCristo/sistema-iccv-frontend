import { ReactNode } from 'react';
import { ChaveDoModulo } from '../../../../constants/identidadeDosModulos';

/**
 * Os desenhos usam as cores que o card declara: `--cor`, `--forte` e `--viva`
 * são a secundária, a primária e a terciária do módulo; `--folha` é o papel do
 * objeto; `--linha`, o texto de mentira; `--fundo`, a cor do próprio card.
 */
const Texto = ({
  x,
  y,
  largura,
  cor = '--linha',
}: {
  x: number;
  y: number;
  largura: number;
  cor?: string;
}) => (
  <rect
    x={x}
    y={y}
    width={largura}
    height={cor === '--linha' ? 5 : 6}
    rx="3"
    fill={`var(${cor})`}
  />
);

/** O caderno de famílias, uma cor para cada */
const familias = ['--cor', '--viva', '--forte'].map((cor, i) => (
  <g key={cor} transform={`translate(0 ${i * 62})`}>
    <path d="M14 10h132v62H14z" fill="var(--folha)" />
    <path d="M14 10h132v20H14z" fill={`var(${cor})`} opacity=".24" />
    <path d="M14 10h6v62h-6z" fill={`var(${cor})`} />
    <Texto x={30} y={17} largura={54} cor={cor} />
    <circle cx="37" cy="41" r="7" fill={`var(${cor})`} opacity=".55" />
    <Texto x={51} y={38} largura={62} />
    <circle cx="37" cy="62" r="7" fill={`var(${cor})`} opacity=".55" />
    <Texto x={51} y={59} largura={46} />
  </g>
));

/** O livro-caixa: as duas páginas e o visto de cada linha conferida */
const lancamentos = [36, 40, 30, 38, 34].map((largura, i) => (
  <g key={i} transform={`translate(0 ${i * 31})`}>
    <Texto x={25} y={48} largura={largura} cor="--cor" />
    <Texto x={25} y={59} largura={24} />
    <Texto x={102} y={48} largura={largura} cor="--cor" />
    <Texto x={102} y={59} largura={28} />
    <circle cx="84" cy="55" r="11" fill="var(--viva)" />
    <path
      d="M79 55l3.5 3.5 6.5-7"
      fill="none"
      stroke="#fff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
));

const DESENHOS: Partial<Record<ChaveDoModulo, ReactNode>> = {
  membros: familias,
  // o ingresso, com outro atrás
  eventos: (
    <>
      <rect
        x="38"
        y="10"
        width="96"
        height="196"
        rx="10"
        fill="var(--cor)"
        transform="rotate(7 86 206)"
      />
      <path
        d="M30 20a10 10 0 0110-10h76a10 10 0 0110 10v112a8 8 0 000 16v48a10 10 0 01-10 10H40a10 10 0 01-10-10v-48a8 8 0 000-16z"
        fill="var(--folha)"
      />
      <path
        d="M30 20a10 10 0 0110-10h76a10 10 0 0110 10v44H30z"
        fill="var(--forte)"
      />
      <path
        d="M78 19l6.3 12.7 14 2-10.1 9.9 2.4 14L78 51l-12.6 6.6 2.4-14-10.1-9.9 14-2z"
        fill="var(--folha)"
      />
      <Texto x={42} y={76} largura={40} cor="--cor" />
      <Texto x={42} y={90} largura={68} />
      <Texto x={42} y={102} largura={52} />
      <Texto x={42} y={114} largura={62} />
      <path
        d="M42 140h72"
        stroke="var(--linha)"
        strokeWidth="2"
        strokeDasharray="5 4"
      />
      <circle cx="52" cy="164" r="9" fill="var(--viva)" />
      <Texto x={68} y={158} largura={44} />
      <Texto x={68} y={168} largura={30} />
      <Texto x={42} y={186} largura={68} />
    </>
  ),
  // o aviso preso no mural, com a foto da igreja: um salão com letreiro
  noticias: (
    <>
      <rect x="22" y="14" width="122" height="192" rx="9" fill="var(--folha)" />
      <path d="M22 23a9 9 0 019-9h104a9 9 0 019 9v57H22z" fill="var(--cor)" />
      <path
        d="M22 80V66l24-14 20 10 26-18 30 20 22-10v26z"
        fill="var(--forte)"
      />
      <path d="M52 80V49l62-10v41z" fill="#fff" />
      <path d="M74 80V64h18v16z" fill="var(--forte)" />
      <rect x="60" y="53" width="46" height="5" rx="2.5" fill="var(--cor)" />
      <Texto x={34} y={92} largura={64} cor="--cor" />
      <Texto x={34} y={106} largura={98} />
      <Texto x={34} y={118} largura={82} />
      <path d="M34 133h98" stroke="var(--linha)" strokeWidth="1.5" />
      <rect x="34" y="143" width="32" height="30" rx="5" fill="var(--viva)" />
      <Texto x={74} y={146} largura={50} cor="--cor" />
      <Texto x={74} y={159} largura={58} />
      <Texto x={34} y={185} largura={90} />
      <circle cx="83" cy="12" r="7" fill="var(--viva)" />
      <circle cx="81" cy="10" r="2" fill="#fff" opacity=".7" />
    </>
  ),
  tesouraria: (
    <>
      <rect x="16" y="14" width="62" height="192" rx="8" fill="var(--folha)" />
      <rect x="90" y="14" width="62" height="192" rx="8" fill="var(--folha)" />
      <path
        d="M16 22a8 8 0 018-8h46a8 8 0 018 8v12H16zM90 22a8 8 0 018-8h46a8 8 0 018 8v12H90z"
        fill="var(--cor)"
        opacity=".34"
      />
      {lancamentos}
    </>
  ),
  // a folha arrancada do bloco, com o carimbo de aprovada
  solicitacoes: (
    <>
      <path d="M24 14h118v192H24z" fill="var(--folha)" />
      <path
        d="M33 14h112"
        stroke="var(--fundo)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="0 12.5"
      />
      <path
        d="M24 29h118"
        stroke="var(--linha)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <Texto x={36} y={42} largura={50} cor="--forte" />
      <Texto x={36} y={56} largura={34} />
      <g
        transform="rotate(-10 112 72)"
        stroke="var(--cor)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="82" y="55" width="54" height="30" rx="5" fill="var(--folha)" />
        <path d="M99 70l7 7 13-14" fill="none" />
      </g>
      <Texto x={36} y={102} largura={92} cor="--cor" />
      <Texto x={36} y={116} largura={80} />
      <Texto x={36} y={128} largura={88} />
      <Texto x={36} y={141} largura={26} />
      <Texto x={88} y={141} largura={32} />
      <Texto x={36} y={165} largura={30} />
      <Texto x={88} y={165} largura={24} />
      <path
        d="M36 152h40M88 152h42M36 176h40M88 176h42"
        stroke="var(--linha)"
        strokeWidth="2"
      />
    </>
  ),
  // o crachá pendurado pela fita
  oportunidades: (
    <>
      <path d="M60-26h17l9 72H76zM106-26H89l-9 72h10z" fill="var(--cor)" />
      <g transform="translate(83 40) scale(1.22) translate(-83 -32)">
        <rect
          x="34"
          y="32"
          width="98"
          height="112"
          rx="11"
          fill="var(--folha)"
        />
        <Texto x={70} y={41} largura={26} />
        <rect
          x="58"
          y="56"
          width="50"
          height="46"
          rx="8"
          fill="var(--cor)"
          opacity=".26"
        />
        <circle cx="83" cy="72" r="8.5" fill="var(--cor)" />
        <path d="M66 102c0-11 7-18 17-18s17 7 17 18z" fill="var(--cor)" />
        <Texto x={56} y={111} largura={54} cor="--forte" />
        <Texto x={63} y={123} largura={40} />
        <path d="M34 135h98v7H34z" fill="var(--cor)" />
      </g>
    </>
  ),
};

/** O objeto de cada módulo, em miniatura: a arte do card dele na home */
export function MiniaturaDoModulo({ modulo }: { modulo: ChaveDoModulo }) {
  return (
    <svg viewBox="0 0 168 206" aria-hidden>
      {DESENHOS[modulo]}
    </svg>
  );
}
