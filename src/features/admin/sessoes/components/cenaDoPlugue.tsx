import { Box } from '@mui/material';
import { Aparelho, Luz, naCor, Plugue, Tomada } from './cabos';
import { Sessao } from '../api';

const CABO = 'M-300 84C-160 20 -90 128 20 70S120 58 158 58';

/**
 * A confirmação de encerrar: o aparelho ligado na tomada. Com o mouse no botão
 * o plugue começa a sair; enquanto encerra, ele solta e a tela apaga.
 */
export const CenaDoPlugue = ({
  tipo,
  encerrando,
}: {
  tipo: Sessao['dispositivo']['tipo'];
  encerrando: boolean;
}) => (
  <Box
    component="svg"
    viewBox="0 0 460 116"
    aria-hidden
    sx={[
      naCor('#F26B4A'),
      ({ palette }) => ({
        '--tela': encerrando ? '#4A4F66' : '#FFE3C9',
        '--tinta': encerrando ? '#6B7088' : '#F2A96B',
        display: 'block',
        flexShrink: 0,
        width: '100%',
        height: 116,
        background: `linear-gradient(110deg, color-mix(in srgb, #8B5CF6 30%, ${palette.background.paper}), color-mix(in srgb, #F26B4A 24%, ${palette.background.paper}) 62%, color-mix(in srgb, #EFA21F 24%, ${palette.background.paper}))`,
        '& .plugue': {
          transition: 'transform .55s cubic-bezier(.3, 1.4, .5, 1)',
          transform: encerrando ? 'translateX(-64px)' : 'none',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        },
        ...(!encerrando && {
          '[role="dialog"]:has(footer button:last-of-type:is(:hover, :focus-visible)) & .plugue':
            { transform: 'translateX(-14px)' },
        }),
      }),
    ]}
  >
    <path d="M246 58h56" stroke="#7780A0" strokeWidth="9" />
    <Aparelho tipo={tipo} width={136} x={236} y={8} />
    <Tomada x={222} y={38} />
    {encerrando && (
      <path
        d="M204 38l-6-10M212 32v-12M220 38l6-10M204 78l-6 10M212 84v12M220 78l6 10"
        stroke="#F0A020"
        strokeWidth="4"
        strokeLinecap="round"
      />
    )}
    <g className="plugue">
      <path
        d={CABO}
        fill="none"
        stroke="var(--cabo)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Luz d={CABO} />
      <Plugue x={156} y={42} width={70} height={32} />
    </g>
  </Box>
);
