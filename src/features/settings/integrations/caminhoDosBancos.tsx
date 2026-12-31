import { ReactNode } from 'react';
import { alpha, Box, keyframes, SxProps, useTheme } from '@mui/material';
import {
  Add,
  Check,
  Close,
  LockOutlined,
  WarningAmber,
} from '@mui/icons-material';
import { ContaDoBanco, PluggyIntegration, PluggyTeste } from './api';
import { PluggyLogo } from './pluggyLogo';
import { APARELHO_FRACO } from '../../../utils/movimento';

/** As cores de cada tesouraria; divididos, o banco usa a da tesouraria dele */
export const TESOURARIAS: { conta: ContaDoBanco; nome: string; cor: string }[] =
  [
    { conta: 'ADMINISTRATIVE', nome: 'Administrativa', cor: '#7a4a12' },
    { conta: 'EVENTS', nome: 'Eventos', cor: '#246b5a' },
    { conta: 'CONGREGATIONS', nome: 'Congregações', cor: '#5b4a8a' },
  ];
const CORES_DOS_BANCOS = ['#3f5f8a', '#7d4b78', '#3a7459'];

export const corDoBanco = (indice: number, conta?: ContaDoBanco) =>
  TESOURARIAS.find((tesouraria) => tesouraria.conta === conta)?.cor ??
  CORES_DOS_BANCOS[indice % CORES_DOS_BANCOS.length];

export type EstadoDaPluggy =
  'ligada' | 'desligada' | 'reconectar' | 'indisponivel' | 'vazia';

const ALTURA = 296;
/** Cartões à vista; o que passar disso vira "+N bancos" */
const A_VISTA = 3;

const corrente = keyframes`
  to { stroke-dashoffset: -48 }
`;

/** Um banco: o cartão, com o chip */
export const CartaoDoBanco = ({
  cor,
  children,
  sx,
}: {
  cor: string;
  children?: ReactNode;
  sx?: SxProps;
}) => (
  <Box
    sx={[
      {
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-end',
        width: '100%',
        height: 62,
        p: '0 12px 8px',
        borderRadius: 2,
        fontSize: 13,
        fontWeight: 600,
        color: '#fff',
        background: `linear-gradient(120deg, rgb(255 255 255 / .16), transparent 45%), ${cor}`,
        boxShadow: '0 6px 12px -6px rgb(20 10 30 / .5)',
        '& > span': {
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        },
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 12,
          top: 11,
          width: 20,
          height: 15,
          borderRadius: '4px',
          background:
            'linear-gradient(90deg, transparent 46%, rgb(90 60 10 / .5) 46% 54%, transparent 54%), #e8c069',
        },
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {children && <span>{children}</span>}
  </Box>
);

/** O livro aberto da tesouraria. `lancamentos`: as linhas já escritas */
export const Livro = ({ lancamentos }: { lancamentos?: boolean }) => (
  <Box
    component="svg"
    viewBox="0 0 160 136"
    sx={{
      display: 'block',
      width: '100%',
      filter: 'drop-shadow(0 10px 8px rgb(20 10 30 / .24))',
    }}
  >
    <rect x="6" y="19" width="148" height="104" rx="5" fill="#7a4a12" />
    <path
      d="M80 25C66 15 32 14 12 19v96c20-5 54-4 68 6zM80 25c14-10 48-11 68-6v96c-20-5-54-4-68 6z"
      fill="#fffaf0"
      stroke="#3c281440"
    />
    <path d="M80 25v96" stroke="#3c28145c" strokeWidth="2" />
    <path d="M60 22v90M136 19v93" stroke="#c44a3c66" />
    {lancamentos && (
      <g fill="none" strokeWidth="3" strokeLinecap="round" opacity=".75">
        <path
          d="M17 40h34M17 53h27M17 66h36M17 79h22M17 92h30M17 105h25M88 40h34M88 53h27M88 66h36M88 79h22M88 92h30M88 105h25"
          stroke="#463c5a"
        />
        <path
          d="M62 40h12M62 66h13M62 79h11M62 105h12M133 40h12M133 66h13M133 79h11M133 105h12"
          stroke="#2f8a65"
        />
        <path d="M62 53h9M62 92h8M133 53h9M133 92h8" stroke="#b8503e" />
      </g>
    )}
    <path d="M108 12v26l5-5 5 5V12z" fill="#c14b3a" />
  </Box>
);

/** Os fios entre uma coluna de `quantos` cartões e a Pluggy, no meio */
function Fios({
  quantos,
  passo,
  estado,
  chegando = false,
}: {
  quantos: number;
  /** De um cartão ao seguinte, em px */
  passo: number;
  estado: EstadoDaPluggy;
  /** Saem da Pluggy, em vez de chegar nela */
  chegando?: boolean;
}) {
  const { palette } = useTheme();
  const ligada = estado === 'ligada';
  const cor = {
    ligada: palette.success.main,
    desligada: palette.text.secondary,
    reconectar: palette.warning.main,
    indisponivel: palette.error.main,
    vazia: palette.text.secondary,
  }[estado];
  const tracejado = {
    ligada: undefined,
    desligada: undefined,
    reconectar: '7 6',
    indisponivel: '1 6',
    vazia: '1 6',
  }[estado];

  return (
    <Box
      component="svg"
      viewBox={`0 0 100 ${ALTURA}`}
      preserveAspectRatio="none"
      sx={{
        flex: 1,
        minWidth: 0,
        height: ALTURA,
        '& path': {
          fill: 'none',
          stroke: alpha(cor, ligada || estado === 'desligada' ? 0.42 : 0.9),
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeDasharray: tracejado,
          vectorEffect: 'non-scaling-stroke',
        },
        '& .corrente': {
          stroke: cor,
          strokeWidth: 3,
          strokeDasharray: '10 38',
          animation: APARELHO_FRACO
            ? 'none'
            : `${corrente} 1.8s linear infinite`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
      }}
    >
      {Array.from({ length: quantos }, (_, i) => {
        const y = ALTURA / 2 + (i - (quantos - 1) / 2) * passo;
        const meio = ALTURA / 2;
        const d = chegando
          ? `M0 ${meio}C50 ${meio} 50 ${y} 100 ${y}`
          : `M0 ${y}C50 ${y} 50 ${meio} 100 ${meio}`;
        return (
          <g key={i}>
            <path d={d} />
            {ligada && <path d={d} className="corrente" />}
          </g>
        );
      })}
    </Box>
  );
}

interface CaminhoDosBancosProps {
  integracao: PluggyIntegration | null;
  estado: EstadoDaPluggy;
  /** O resultado do último teste: o nome e o sinal de cada banco */
  teste?: PluggyTeste | null;
}

/** De onde vem o extrato e para onde ele vai: bancos → Pluggy → tesouraria */
function CaminhoDosBancos({
  integracao,
  estado,
  teste,
}: CaminhoDosBancosProps) {
  const bancos = integracao?.itemIds ?? [];
  const dividido = !!integracao?.splitByTreasury;
  const contaDe = (id: string) =>
    integracao?.itemAccounts[id] ?? 'ADMINISTRATIVE';
  const aVista = bancos.slice(0, A_VISTA);
  const resto = bancos.length - aVista.length;
  const resultados = new Map(teste?.itens.map((item) => [item.itemId, item]));

  return (
    <Box
      aria-hidden
      sx={{
        display: 'flex',
        alignItems: 'center',
        minWidth: 0,
        ...(estado === 'desligada' && {
          filter: 'grayscale(1)',
          opacity: 0.7,
        }),
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          flexShrink: 0,
          width: { xs: 92, sm: 140 },
        }}
      >
        {aVista.map((id, i) => {
          const item = resultados.get(id);
          return (
            <CartaoDoBanco
              key={id}
              cor={corDoBanco(i, dividido ? contaDe(id) : undefined)}
            >
              {item?.banco ?? `Banco ${i + 1}`}
              {item && (
                <Box
                  sx={{
                    position: 'absolute',
                    right: -8,
                    top: -8,
                    display: 'grid',
                    placeItems: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: 'background.paper',
                    color: '#fff',
                    backgroundColor: item.ok ? '#1f7a5c' : '#b3301f',
                    '& svg': { fontSize: 14 },
                  }}
                >
                  {item.ok ? <Check /> : <Close />}
                </Box>
              )}
            </CartaoDoBanco>
          );
        })}
        {(resto > 0 || !bancos.length) && (
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              height: 62,
              borderRadius: 2,
              border: bancos.length ? '1px solid' : '2px dashed',
              borderColor: 'border',
              fontSize: 13,
              fontWeight: 600,
              backgroundColor: 'background.paper',
              boxShadow: bancos.length
                ? ({ palette }) =>
                    `4px 4px 0 -1px ${palette.background.paper}, 4px 4px 0 ${palette.border}`
                : undefined,
            }}
          >
            {bancos.length ? (
              `+${resto} ${resto === 1 ? 'banco' : 'bancos'}`
            ) : (
              <Add sx={{ fontSize: 20 }} />
            )}
          </Box>
        )}
      </Box>

      <Fios
        quantos={aVista.length + (resto > 0 || !bancos.length ? 1 : 0)}
        passo={74}
        estado={estado}
      />
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          width: { xs: 40, sm: 58 },
          height: { xs: 40, sm: 58 },
          borderRadius: { xs: 3, sm: 4 },
          border: 1,
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          boxShadow: '0 6px 14px -8px rgb(20 10 30 / .5)',
        }}
      >
        {estado === 'reconectar' ? (
          <WarningAmber color="warning" />
        ) : estado === 'indisponivel' ? (
          <LockOutlined color="error" />
        ) : (
          <PluggyLogo
            size={42}
            sx={{
              width: { xs: 28, sm: 42 },
              height: { xs: 28, sm: 42 },
              opacity: estado === 'vazia' ? 0.7 : 1,
            }}
          />
        )}
      </Box>
      <Fios
        chegando
        quantos={dividido ? TESOURARIAS.length : 1}
        passo={94}
        estado={estado}
      />

      {dividido ? (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            flexShrink: 0,
            width: { xs: 118, sm: 184 },
          }}
        >
          {TESOURARIAS.map(({ conta, nome, cor }) => {
            const quantos = bancos.filter((id) => contaDe(id) === conta).length;
            return (
              <Box
                key={conta}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  height: 78,
                  px: { xs: 1.75, sm: 3 },
                  pb: 1,
                  fontSize: 12,
                  lineHeight: 1.4,
                  color: '#fff',
                  borderRadius: '6px 2px 2px 6px',
                  // a lombada, a capa e as folhas embaixo
                  background: `linear-gradient(90deg, rgb(0 0 0 / .22) 8px, transparent 8px) 0 0 / 100% 70px no-repeat, linear-gradient(${cor} 0 0) 0 0 / 100% 70px no-repeat, repeating-linear-gradient(#f4ecdc 0 2px, #cdbfa6 2px 3px)`,
                  boxShadow: '0 8px 14px -8px rgb(20 10 30 / .5)',
                  '& b': { fontSize: { xs: 13, sm: 14 }, fontWeight: 600 },
                }}
              >
                <b>{nome}</b>
                {quantos} {quantos === 1 ? 'banco' : 'bancos'}
              </Box>
            );
          })}
        </Box>
      ) : (
        <Box
          sx={{
            position: 'relative',
            flexShrink: 0,
            width: { xs: 118, sm: 208 },
            fontSize: { xs: 12, sm: 13 },
            fontWeight: 600,
            textAlign: 'center',
            color: 'primary.main',
          }}
        >
          <Livro lancamentos={!!integracao?.lastSyncAt} />
          {/* fora da altura, para o fio chegar no meio do livro */}
          <Box sx={{ position: 'absolute', inset: '100% 0 auto', mt: 0.5 }}>
            {integracao ? 'Qualquer tesouraria' : 'Tesouraria'}
          </Box>
        </Box>
      )}
    </Box>
  );
}

export { CaminhoDosBancos };
