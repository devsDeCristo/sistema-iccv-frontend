import { alpha, Box, keyframes, Skeleton, Tooltip } from '@mui/material';
import { PontoAoVivo } from '../../../../components/pontoAoVivo';
import { Cabo, naCor } from './cabos';

const entra = keyframes`
  from { translate: 40px 0; opacity: 0 }
`;

export interface TomadaDoResumo {
  /** Sem ele, ainda carregando */
  valor?: number;
  rotulo: string;
  dica: string;
  cor: string;
  /** A luz que pisca: o número é de agora */
  aoVivo?: boolean;
  /** Embaixo do rótulo: os alertas por nível */
  detalhe?: React.ReactNode;
}

/** O pino embaixo da tomada, de onde sai o cabo */
const pino = {
  content: '""',
  position: 'absolute',
  bottom: { xs: -8, sm: -10 },
  width: { xs: 14, sm: 18 },
  height: { xs: 8, sm: 10 },
  background: 'linear-gradient(var(--sombra), var(--cabo))',
};

/** Os números da aba dentro da faixa: tomadas ligadas uma na outra por cabos */
export const ResumoEmTomadas = ({ tomadas }: { tomadas: TomadaDoResumo[] }) => (
  <Box
    role="group"
    aria-label="Resumo dos acessos"
    sx={{
      position: 'relative',
      display: 'flex',
      gap: { xs: 1, sm: 2.5 },
      pb: { xs: 1.75, lg: 1.5 },
      mr: { xl: 6.5 },
      animation: `${entra} .45s cubic-bezier(.22,1,.36,1)`,
      '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
    }}
  >
    {tomadas.map(({ valor, rotulo, dica, cor, aoVivo, detalhe }, posicao) => (
      <Tooltip key={rotulo} title={dica}>
        <Box
          tabIndex={0}
          sx={[
            naCor(cor),
            ({ palette }) => ({
              position: 'relative',
              flex: { xs: 1, lg: 'none' },
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'center',
              justifyContent: 'center',
              gap: { xs: 0.5, sm: 1.25 },
              minWidth: { xs: 0, lg: 122 },
              height: { xs: 80, sm: 56 },
              px: { xs: 0.25, sm: 1 },
              border: `1px solid ${alpha(palette.secondary.main, 0.34)}`,
              borderRadius: 3,
              fontSize: 12,
              lineHeight: 1.25,
              textAlign: { xs: 'center', sm: 'left' },
              color: 'text.primary',
              backgroundColor: 'background.paper',
              backgroundImage: `linear-gradient(170deg, transparent, ${alpha(palette.secondary.main, 0.09)})`,
              boxShadow: '0 6px 14px -8px rgba(30, 26, 50, .5)',
              // a primeira só alimenta a seguinte: não recebe cabo
              '&::before': posicao && { ...pino, left: { xs: 10, sm: 27 } },
              '&::after': { ...pino, right: { xs: 10, sm: 27 } },
            }),
          ]}
        >
          {posicao > 0 && (
            <Cabo
              d="M0 0C0 113 100 113 100 0"
              sx={{
                position: 'absolute',
                top: { xs: 'calc(100% + 7px)', sm: 'calc(100% + 9px)' },
                right: { xs: 'calc(100% - 17px)', sm: 'calc(100% - 36px)' },
                width: { xs: 42, sm: 92 },
                height: { xs: 14, sm: 22 },
              }}
            />
          )}
          {!detalhe && (
            <PontoAoVivo
              parado={!aoVivo}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 7,
                height: 7,
                backgroundColor: 'var(--cabo)',
              }}
            />
          )}
          <Box
            component="b"
            sx={{
              fontSize: { xs: 20, sm: 24 },
              fontWeight: 700,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {valor ?? <Skeleton width={28} />}
          </Box>
          <Box sx={{ maxWidth: { sm: 72 } }}>
            {rotulo}
            {valor !== undefined && detalhe}
          </Box>
        </Box>
      </Tooltip>
    ))}
    {/* o cabo que sai da última tomada e vai embora pela borda da faixa */}
    <Cabo
      d="M-23 6C73 6 83 37 50 54S33 89 73 93"
      sx={{
        ...naCor('#F26B4A'),
        display: { xs: 'none', xl: 'block' },
        position: 'absolute',
        right: -70,
        top: -22,
        width: 52,
        height: 104,
      }}
    />
  </Box>
);
