import { Box, Typography } from '@mui/material';
import { Marca } from '../../../components/marca';
import { IconeIngresso } from '../../../components/iconeDoModulo';
import { TituloDaSecao } from '../../../components/tituloDaSecao';
import {
  EsqueletoDoIngresso,
  EventCard,
} from '../../myRegisters/components/eventCard';
import { useMeusIngressos } from '../useMeusIngressos';

const styles = {
  /** quantos couberem, com o mínimo que o conteúdo aguenta */
  grade: {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: {
      xs: 'minmax(0, 1fr)',
      sm: 'repeat(auto-fill, minmax(236px, 1fr))',
    },
  },
  /** entram da esquerda, um depois do outro, como quem os põe na mesa */
  chega: {
    animation: 'chegaDoLado .65s cubic-bezier(.2, .7, .2, 1) both',
    '@keyframes chegaDoLado': {
      from: { opacity: 0, transform: 'translateX(-22px)' },
    },
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  },
  vazio: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    p: 2,
    border: '1px dashed',
    borderColor: 'border',
    borderRadius: 3,
  },
};

/**
 * Os ingressos ativos na página inicial (ver `useMeusIngressos`). O filtro de
 * igreja da página vale para eles também.
 */
function MeusIngressos({
  igrejaId,
  igrejaFiltrada,
}: {
  igrejaId: string;
  /** nome da igreja escolhida no filtro, quando há uma */
  igrejaFiltrada?: string;
}) {
  const { ingressos, carregando } = useMeusIngressos(igrejaId);

  return (
    <Box component="section">
      <TituloDaSecao
        modulo="eventos"
        Icone={IconeIngresso}
        lado={
          ingressos.length > 0 &&
          (ingressos.length === 1
            ? '1 ingresso'
            : `${ingressos.length} ingressos`)
        }
      >
        Meus ingressos ativos
      </TituloDaSecao>

      {carregando ? (
        <Box sx={styles.grade}>
          {[0, 1, 2].map((posicao) => (
            <EsqueletoDoIngresso key={posicao} />
          ))}
        </Box>
      ) : ingressos.length > 0 ? (
        // a chave faz a entrada valer de novo quando a igreja muda
        <Box key={igrejaId} sx={styles.grade}>
          {ingressos.map(({ inscricao, event }, posicao) => (
            <Box
              key={inscricao.eventId}
              sx={{ ...styles.chega, animationDelay: `${posicao * 55}ms` }}
            >
              <EventCard payment={inscricao} compacto periodo={event} />
            </Box>
          ))}
        </Box>
      ) : (
        <Box sx={styles.vazio}>
          <Box aria-hidden sx={{ flexShrink: 0, display: 'flex' }}>
            <Marca soCoroa altura={48} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
              {igrejaFiltrada
                ? `Nenhum ingresso ativo em ${igrejaFiltrada}`
                : 'Seus ingressos ficam aqui'}
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              {igrejaFiltrada
                ? 'Ingressos de eventos de outras igrejas aparecem em "Todas as igrejas".'
                : 'Assim que você se inscrever num evento, o ingresso aparece neste lugar.'}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}

export { MeusIngressos };
