import { Box, Skeleton, Typography, useTheme } from '@mui/material';
import { CalendarTodayOutlined, RefreshOutlined } from '@mui/icons-material';
import { Loading } from '../../../../components/loading';
import { NomeDaFigura, Poeira } from '../../../../components/poeira';
import { CARVAO, COR_DA_MARCA } from '../../../../themes/cores';
import { BotaoDoEvento } from './botao';
import { anima, LETRA_DE_CARTAZ, rasgado } from './estilos';

/** A página antes de saber qual é o evento veste as cores do Purim */
const CORES_DO_PURIM = {
  '--primaria': COR_DA_MARCA.laranja,
  '--sobrePrimaria': CARVAO,
};

/** O papel rasgado no topo, o mesmo da capa */
const Rasgo = () => (
  <Box
    aria-hidden
    sx={{
      position: 'absolute',
      top: -6,
      left: 0,
      right: 0,
      height: 16,
      backgroundColor: COR_DA_MARCA.laranja,
      ...rasgado(600, 20, -2),
      '@keyframes correrORasgo': { to: { maskPosition: '600px -2px' } },
      ...anima('correrORasgo 30s linear infinite'),
    }}
  />
);

/** A página do evento em branco, com a coroa no lugar da contagem */
function AbrindoOEvento() {
  const blocos = [
    { width: 190, height: 84 },
    { width: 'min(620px, 86%)', height: 60 },
    { width: 'min(440px, 64%)', height: 60 },
    { width: 'min(500px, 92%)', height: 22 },
    { width: 220, height: 50, borderRadius: 99 },
  ];
  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100%',
        overflow: 'hidden',
        px: { xs: 2.5, md: 5 },
        pt: { xs: 5, md: 7 },
        pb: 6,
      }}
    >
      <Rasgo />
      <Loading
        frase="Abrindo o evento"
        tamanho={84}
        sx={{
          position: 'absolute',
          zIndex: 1,
          top: { xs: 60, md: 170 },
          right: { xs: 0, md: 100 },
          width: { xs: '100%', md: 'auto' },
          height: 'auto',
        }}
      />
      <Box
        aria-hidden
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          gap: 1.5,
          minHeight: { xs: 440, md: 430 },
          mb: 5,
          '& > *': { maxWidth: { xs: '100%', md: '62%' } },
        }}
      >
        {blocos.map((sx, i) => (
          <Skeleton key={i} variant="rounded" sx={sx} />
        ))}
      </Box>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' },
          gap: 1.5,
        }}
      >
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={86}
            sx={{
              borderRadius: '18px',
              display: { xs: i === 2 ? 'none' : 'block', md: 'block' },
            }}
          />
        ))}
      </Box>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 376px' },
          gap: 2.5,
          mt: 6,
        }}
      >
        <Box sx={{ display: 'grid', alignContent: 'start', gap: 1.5 }}>
          <Skeleton variant="rounded" width="50%" height={38} />
          <Skeleton variant="rounded" height={16} />
          <Skeleton variant="rounded" height={16} />
          <Skeleton variant="rounded" width="64%" height={16} />
        </Box>
        <Box sx={{ display: 'grid', gap: 1.5 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={56} />
          ))}
        </Box>
      </Box>
    </Box>
  );
}

const PERGUNTA: NomeDaFigura[] = ['interrogacao'];
const SEM_SINAL: NomeDaFigura[] = ['semSinal'];

interface SemEventoProps {
  /** Rede fora ou servidor com erro: vale tentar de novo */
  falhou: boolean;
  tentando: boolean;
  onTentar: () => void;
  onVerOutros: () => void;
}

/** No lugar do evento que não existe, ou que não deu para carregar */
function SemEvento({
  falhou,
  tentando,
  onTentar,
  onVerOutros,
}: SemEventoProps) {
  const escuro = useTheme().palette.mode === 'dark';
  return (
    <Box
      sx={{
        ...CORES_DO_PURIM,
        position: 'relative',
        isolation: 'isolate',
        overflow: 'hidden',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 1.75,
        px: 3,
        pt: '58vh',
        pb: '9vh',
        textAlign: 'center',
        backgroundImage: escuro
          ? `radial-gradient(ellipse 60% 56% at 50% 42%, color-mix(in srgb, #6B3A8C 44%, ${CARVAO}), ${CARVAO} 100%)`
          : 'radial-gradient(ellipse 60% 56% at 50% 42%, #E9DDF5, transparent 100%)',
      }}
    >
      <Rasgo />
      <Poeira
        figuras={falhou ? SEM_SINAL : PERGUNTA}
        cores={
          escuro
            ? [COR_DA_MARCA.laranja, COR_DA_MARCA.lilas]
            : ['#E5522F', '#8A62C9']
        }
        escalaMaxima={1.75}
        sx={{ inset: '3vh 0 auto', height: '56vh' }}
      />
      <Typography
        component="h1"
        sx={{
          maxWidth: 900,
          fontFamily: LETRA_DE_CARTAZ,
          fontSize: { xs: 40, md: 62 },
          fontWeight: 800,
          lineHeight: 0.98,
          textTransform: 'uppercase',
          textWrap: 'balance',
        }}
      >
        {falhou
          ? 'Não foi possível carregar o evento'
          : 'Não encontramos este evento'}
      </Typography>
      <Typography sx={{ fontSize: { xs: 16, md: 18 } }}>
        {falhou
          ? 'Confira a sua internet e tente de novo.'
          : 'O link pode estar incompleto, ou o evento saiu do ar.'}
      </Typography>
      <BotaoDoEvento
        Icone={falhou ? RefreshOutlined : CalendarTodayOutlined}
        onClick={falhou ? onTentar : onVerOutros}
        sx={{ mt: 2, width: 'auto' }}
      >
        {!falhou
          ? 'Ver outros eventos'
          : tentando
            ? 'Tentando...'
            : 'Tentar de novo'}
      </BotaoDoEvento>
    </Box>
  );
}

export { AbrindoOEvento, SemEvento };
