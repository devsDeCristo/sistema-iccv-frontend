import { Box, ButtonBase } from '@mui/material';
import {
  ArrowBack,
  CreditCardOutlined,
  LocalMallOutlined,
} from '@mui/icons-material';
import { CARVAO } from '../../../../themes/cores';
import { EventDetails } from '../../../admin/events/types';
import { coresNaCapa } from '../../coresDaPagina';
import { CapaDoEvento } from '../capaDoEvento';
import {
  anima,
  LETRA_DE_CARTAZ,
  naRegua,
  rasgado,
} from '../paginaDoEvento/estilos';
import { BOTAO_DA_CAPA } from '../paginaDoEvento/moldura';

const sombra = (parte: number) =>
  `color-mix(in srgb, ${CARVAO} ${parte}%, transparent)`;

const SEM_CAPA = [
  'radial-gradient(circle at 88% 0, color-mix(in srgb, var(--terciaria) 46%, transparent), transparent 44%)',
  'repeating-radial-gradient(circle at 88% 0, transparent 0 58px, rgba(255, 255, 255, .07) 58px 60px)',
  `linear-gradient(120deg, color-mix(in srgb, var(--fundo) 42%, ${CARVAO}), var(--fundo))`,
].join(', ');

/** Do tamanho deste em diante, o nome sai numa letra menor */
const NOME_COMPRIDO = 24;

interface CapaDaLojaProps {
  event: EventDetails;
  /** "3 produtos" */
  quantos: string;
  onVoltar: () => void;
}

/** A abertura da loja: a capa de ponta a ponta com o nome do evento em cartaz */
function CapaDaLoja({ event, quantos, onVoltar }: CapaDaLojaProps) {
  const { name, data } = event;

  const styles = {
    capa: {
      ...coresNaCapa(data?.colors),
      ...naRegua,
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      // a barra do topo fica por cima da capa; as fitas, por cima do pé
      pt: 'calc(var(--barra) + 4px)',
      pb: { xs: 8, md: 9 },
      backgroundColor: CARVAO,
      color: '#fff',
    },
    foto: {
      zIndex: -2,
      left: 'auto',
      right: 0,
      width: { xs: '100%', sm: '86%' },
      objectPosition: '50% 74%',
      maskImage: { sm: 'linear-gradient(90deg, transparent, #000 34%)' },
    },
    veu: {
      position: 'absolute',
      zIndex: -1,
      inset: 0,
      backgroundImage: {
        xs: `linear-gradient(${sombra(62)} 40%, ${CARVAO} 96%)`,
        sm: `linear-gradient(transparent 46%, ${sombra(66)} 78%, ${CARVAO}), linear-gradient(90deg, ${sombra(92)} 8%, ${sombra(74)} 40%, ${sombra(16)} 78%)`,
      },
    },
    rasgo: {
      position: 'absolute',
      zIndex: 1,
      inset: '0 0 auto',
      height: 14,
      backgroundColor: 'var(--primaria)',
      ...rasgado(600, 20, -4),
      '@keyframes correrORasgo': { to: { maskPosition: '600px -4px' } },
      ...anima('correrORasgo 30s linear infinite'),
    },
    logo: {
      display: 'block',
      maxWidth: 'min(300px, 80%)',
      maxHeight: { xs: 64, md: 84 },
      objectFit: 'contain',
      mt: 1.5,
      filter: 'drop-shadow(0 4px 14px rgba(0, 0, 0, .6))',
    },
    selo: {
      display: 'table',
      mt: 1.5,
      px: 1.75,
      py: 0.5,
      borderRadius: 99,
      border: '1px solid rgba(255, 255, 255, .5)',
      backgroundColor: 'rgba(10, 6, 16, .5)',
      fontSize: 14,
      fontWeight: 600,
      lineHeight: 1.4,
    },
    nome: {
      m: 0,
      mt: 1.25,
      pt: '.04em',
      maxWidth: '14em',
      fontFamily: LETRA_DE_CARTAZ,
      fontSize:
        name.length > NOME_COMPRIDO
          ? { xs: 'clamp(32px, 9.4cqw, 44px)', md: 'clamp(44px, 4.4cqw, 62px)' }
          : { xs: 'clamp(38px, 11.8cqw, 54px)', md: 'clamp(50px, 6cqw, 84px)' },
      fontWeight: 900,
      lineHeight: 0.92,
      letterSpacing: '-.016em',
      textTransform: 'uppercase',
      textWrap: 'balance',
      overflowWrap: 'anywhere',
      color: 'var(--titulo)',
      '@keyframes subirONome': { from: { opacity: 0, translate: '0 34px' } },
      ...anima('subirONome .7s cubic-bezier(.2, .8, .2, 1) backwards'),
    },
    fichas: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: { xs: 1.25, sm: 3 },
      rowGap: 0.5,
      mt: 1.5,
      fontSize: { xs: 14, sm: 16 },
      fontWeight: 500,
      '& span': { display: 'inline-flex', alignItems: 'center', gap: 0.75 },
      '& svg': { fontSize: { xs: 18, sm: 20 }, color: 'var(--titulo)' },
    },
  };

  return (
    <Box component="header" sx={styles.capa}>
      {data?.coverUrl ? (
        <>
          <CapaDoEvento
            url={data.coverUrl}
            cor="var(--fundo)"
            sx={styles.foto}
          />
          <Box sx={styles.veu} />
        </>
      ) : (
        <Box sx={{ ...styles.veu, backgroundImage: SEM_CAPA }} />
      )}
      <Box aria-hidden sx={styles.rasgo} />

      <ButtonBase onClick={onVoltar} sx={{ ...BOTAO_DA_CAPA, px: 2 }}>
        <ArrowBack />
        Voltar para o evento
      </ButtonBase>
      {data?.logoUrl && (
        <Box
          component="img"
          src={data.logoUrl}
          alt={`Logo de ${name}`}
          sx={styles.logo}
        />
      )}
      <Box component="span" sx={styles.selo}>
        Loja oficial
      </Box>
      <Box component="h1" sx={styles.nome}>
        {name}
      </Box>
      <Box sx={styles.fichas}>
        <span>
          <LocalMallOutlined />
          {quantos}
        </span>
        <span>
          <CreditCardOutlined />
          Pagamento separado da inscrição
        </span>
      </Box>
    </Box>
  );
}

export { CapaDaLoja };
