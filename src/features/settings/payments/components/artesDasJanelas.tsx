import { Box, keyframes, SxProps } from '@mui/material';
import { Bancada } from '../../shared/bancada';
import { PaymentProviderKey } from '../types';
import { Impressora, useCoresDoPapel } from './impressora';
import { Maquininha } from './maquininha';
import { ProviderLogo } from './providerLogo';

const QUIETO = '@media (prefers-reduced-motion: reduce)';

const apaga = keyframes`
  from { filter: none }
  to { filter: grayscale(1) brightness(.75) }
`;
const desce = keyframes`
  from { transform: translateY(-34px) }
  to { transform: translateY(22px) }
`;

/** A maquininha apaga */
export const ArteDesligar = ({
  provider,
}: {
  provider: PaymentProviderKey;
}) => (
  <Bancada
    sx={{
      pt: 2.5,
      '& > div': { animation: `${apaga} .7s 1s forwards` },
      [QUIETO]: { '& > div': { animation: 'none' } },
    }}
  >
    <div>
      <Maquininha ligada largura={104}>
        <ProviderLogo provider={provider} size={46} />
      </Maquininha>
    </div>
  </Bancada>
);

/** Sai o papel com o endereço de hoje riscado e o lugar do próximo */
export const ArteNovoEndereco = ({
  slug,
  atual,
}: {
  slug: string;
  atual?: string;
}) => {
  const linha: SxProps = {
    display: 'block',
    fontSize: 14,
    lineHeight: '26px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };
  return (
    <Bancada>
      <Impressora sx={{ width: 'min(360px, 88%)', height: 136 }}>
        <Box
          component="code"
          sx={{ ...linha, textDecoration: 'line-through #b3301f 2px' }}
        >
          …/{slug}/{atual?.split('/').pop() ?? ''}
        </Box>
        <Box
          component="code"
          sx={{
            ...linha,
            mt: 0.5,
            pt: 0.5,
            fontWeight: 600,
            borderTop: '1px dashed currentColor',
          }}
        >
          …/{slug}/<span style={{ color: '#1f6650' }}>••••••••</span>
        </Box>
      </Impressora>
    </Bancada>
  );
};

/** O papel com as credenciais entra na máquina e sai em tiras */
export const ArteRemover = ({
  provider,
  nome,
}: {
  provider: PaymentProviderKey;
  nome: string;
}) => {
  const { papel, tinta } = useCoresDoPapel();
  const tiras =
    'repeating-linear-gradient(90deg, #000 0 10px, #0000 10px 13px)';

  const folha = (embaixo: boolean) => (
    <Box
      sx={{
        position: 'absolute',
        left: 22,
        right: 22,
        overflow: 'hidden',
        ...(embaixo
          ? { top: 84, height: 52, WebkitMask: tiras, mask: tiras }
          : { top: 0, height: 72 }),
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          // embaixo é a mesma folha, vista a partir da boca da máquina
          top: embaixo ? -72 : 12,
          height: 92,
          p: 1.75,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          fontSize: 14,
          fontWeight: 600,
          color: tinta,
          bgcolor: papel,
          animation: `${desce} 1.7s .35s cubic-bezier(.45,.1,.4,1) both`,
          [QUIETO]: { animation: 'none', transform: 'translateY(22px)' },
          '& > i': {
            height: 5,
            borderRadius: '3px',
            bgcolor: `${tinta}42`,
            width: '100%',
          },
          '& > i:last-child': { width: '62%' },
        }}
      >
        <ProviderLogo provider={provider} size={22} />
        {nome}
        <i />
        <i />
      </Box>
    </Box>
  );

  return (
    <Bancada>
      <Box sx={{ position: 'relative', width: 240, height: 136 }}>
        {folha(false)}
        {folha(true)}
        <Box
          sx={{
            position: 'absolute',
            inset: '70px 0 auto',
            height: 16,
            borderRadius: '8px',
            background: 'linear-gradient(#54505f, #2b2933)',
            border: '1px solid rgb(255 255 255 / .16)',
            '&::after': {
              content: '""',
              position: 'absolute',
              left: 18,
              right: 18,
              top: 5,
              height: 4,
              borderRadius: '2px',
              background: '#0c0b10',
            },
          }}
        />
      </Box>
    </Bancada>
  );
};
