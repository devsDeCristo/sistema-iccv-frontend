import { Box, Typography } from '@mui/material';
import { Block, HourglassEmpty, Schedule, SyncAlt } from '@mui/icons-material';
import { PixCheckout } from '../../api/pixCheckout';
import { EventoNoTopo } from '../../eventoNoTopo';
import { SituacaoDoPix } from '../../situacaoDoPix';
import { IngressoCarimbado } from '../ingressoCarimbado';
import { PapelDoQr } from './qrDoPix';

const CARIMBOS: { [S in SituacaoDoPix]?: string } = {
  pago: 'Pago!',
  comprovanteRecebido: 'Recebido',
  naoIncluido: 'Sem vaga',
};
const SEM_VALOR: { [S in SituacaoDoPix]?: typeof Block } = {
  expirado: Schedule,
  substituido: SyncAlt,
  faltaComprovante: SyncAlt,
  encerrado: Block,
};

interface ResultadoDoPixProps {
  situacao: SituacaoDoPix;
  pix: PixCheckout;
  event: EventoNoTopo;
}

/** No lugar do QR: o ingresso carimbado, o código apagado ou a ampulheta */
function ResultadoDoPix({ situacao, pix, event }: ResultadoDoPixProps) {
  const carimbo = CARIMBOS[situacao];
  if (carimbo) {
    return (
      <IngressoCarimbado
        event={event}
        texto={carimbo}
        tipo={situacao === 'naoIncluido' ? 'warning' : 'success'}
      />
    );
  }

  const Apagado = SEM_VALOR[situacao];
  if (Apagado) {
    return (
      <Box sx={{ width: { xs: 'min(222px, 100%)', sm: 'min(268px, 100%)' } }}>
        <PapelDoQr codigo={pix.code || 'sem código'} Apagado={Apagado} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        placeItems: 'center',
        width: 128,
        height: 128,
        borderRadius: '50%',
        backgroundColor: 'color-mix(in srgb, var(--modulo) 14%, transparent)',
        color: 'var(--moduloForte)',
        '@keyframes virarAmpulheta': {
          '0%, 45%': { rotate: '0deg' },
          '60%, 100%': { rotate: '180deg' },
        },
        '& svg': {
          fontSize: 64,
          '@media (prefers-reduced-motion: no-preference)': {
            animation:
              'virarAmpulheta 3.2s cubic-bezier(.6, 0, .3, 1) infinite',
          },
        },
      }}
    >
      <HourglassEmpty />
    </Box>
  );
}

interface TextoDoResultadoProps {
  titulo: string;
  texto: string;
}

function TextoDoResultado({ titulo, texto }: TextoDoResultadoProps) {
  return (
    <Box role="status">
      <Typography
        component="h2"
        sx={{
          fontSize: { xs: 20, sm: 24 },
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '-.015em',
          textWrap: 'balance',
        }}
      >
        {titulo}
      </Typography>
      <Typography
        sx={{
          maxWidth: '58ch',
          mt: 1,
          fontSize: { xs: 14, sm: 16 },
          lineHeight: 1.5,
          color: 'text.secondary',
        }}
      >
        {texto}
      </Typography>
    </Box>
  );
}

export { ResultadoDoPix, TextoDoResultado };
