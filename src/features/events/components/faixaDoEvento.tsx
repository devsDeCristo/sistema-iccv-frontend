import { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import {
  CalendarTodayOutlined,
  ChevronLeft,
  RoomOutlined,
} from '@mui/icons-material';
import { CARVAO } from '../../../themes/cores';
import { EventoNoTopo, periodoDoEvento } from '../eventoNoTopo';
import { CapaDoEvento } from './capaDoEvento';

const sombra = (parte: number) =>
  `color-mix(in srgb, #0F0B18 ${parte}%, transparent)`;

const SEM_CAPA = `linear-gradient(100deg, color-mix(in srgb, var(--fundo) 82%, ${CARVAO}), var(--fundo) 60%, color-mix(in srgb, var(--p0) 60%, var(--fundo)))`;

interface FaixaDoEventoProps {
  event: EventoNoTopo;
  /** O que se faz na página: "Inscrição", "Pagamento por Pix" */
  rotulo: string;
  textoVoltar?: string;
  onVoltar: () => void;
  /** Mais fichas depois da data e do lugar, cada uma num `span` */
  fichas?: ReactNode;
  /** Mais alto, no lugar da logo, que passa para cima do nome */
  aoLado?: ReactNode;
  /** O botão embaixo das fichas */
  children?: ReactNode;
}

/**
 * O evento no alto da inscrição, do pagamento e do quadrante: a capa, o nome,
 * quando, onde e a logo. As cores vêm de `coresDaInscricao`, posta pela página.
 */
function FaixaDoEvento({
  event,
  rotulo,
  textoVoltar = 'Voltar para o evento',
  onVoltar,
  fichas,
  aoLado,
  children,
}: FaixaDoEventoProps) {
  const { name, data } = event;
  const periodo = periodoDoEvento(event, true);
  const capa = data?.coverUrl;

  const styles = {
    faixa: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 3,
      minHeight: { sm: 160 },
      // no celular a capa vai de ponta a ponta, por cima do respiro da página
      mx: { xs: -2, sm: 0 },
      mt: { xs: -2, sm: 0 },
      py: { xs: 1, sm: 2 },
      pb: 2,
      pl: { xs: 2, sm: 3 },
      pr: { xs: 2, sm: 5 },
      borderRadius: { xs: 0, sm: '16px' },
      backgroundColor: 'var(--fundo)',
      color: '#fff',
      ...(!capa && { backgroundImage: SEM_CAPA }),
      boxShadow: (theme: { palette: { mode: string } }) =>
        theme.palette.mode === 'dark'
          ? 'inset 0 0 0 1px rgba(255, 255, 255, .08)'
          : 'none',
    },
    foto: { zIndex: -2, objectPosition: '50% 72%' },
    veu: {
      position: 'absolute',
      zIndex: -1,
      inset: 0,
      backgroundImage: {
        xs: `linear-gradient(${sombra(72)}, ${sombra(62)})`,
        sm: `linear-gradient(90deg, color-mix(in srgb, var(--fundo) 45%, ${sombra(60)}) 6%, ${sombra(70)} 46%, ${sombra(24)} 82%)`,
      },
    },
    voltar: {
      gap: 0.5,
      minHeight: { xs: 44, lg: 32 },
      ml: '-7px',
      mb: { xs: 0, sm: 0.5, lg: 1.5 },
      pl: 0.5,
      pr: 1.25,
      borderRadius: '8px',
      fontSize: 14,
      whiteSpace: 'nowrap',
      color: 'inherit',
      '& svg': { fontSize: 20 },
      '&:hover': { backgroundColor: 'rgba(255, 255, 255, .15)' },
      '&.Mui-focusVisible': { outline: '2px solid #fff' },
    },
    rotulo: {
      display: 'block',
      font: "italic 600 20px/1.1 'Playfair Display', Georgia, serif",
      fontSize: { xs: 18, sm: 20 },
      color: 'var(--tituloNaCapa)',
    },
    nome: {
      mt: '3px',
      fontSize: { xs: 24, sm: 30 },
      fontWeight: 600,
      lineHeight: 1.08,
      letterSpacing: '-.022em',
      textWrap: 'balance',
      overflowWrap: 'anywhere',
      color: 'inherit',
    },
    fichas: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: 2,
      rowGap: 0.5,
      mt: { xs: 1, sm: 1.25 },
      fontSize: { xs: 14, sm: 16 },
      '& span': { display: 'inline-flex', alignItems: 'center', gap: 1 },
      '& svg': { fontSize: 18, color: 'var(--tituloNaCapa)' },
    },
    logo: {
      display: { xs: 'none', sm: 'block' },
      flexShrink: 0,
      maxWidth: { sm: 180, lg: 280 },
      maxHeight: aoLado ? 56 : 112,
      mb: aoLado ? 1 : 0,
      objectFit: 'contain',
      filter: 'drop-shadow(0 4px 14px rgba(0, 0, 0, .55))',
    },
  };

  const logo = data?.logoUrl && (
    <Box
      component="img"
      src={data.logoUrl}
      alt={`Logo de ${name}`}
      sx={styles.logo}
    />
  );

  return (
    <Box component="header" sx={styles.faixa}>
      {capa && (
        <>
          <CapaDoEvento url={capa} cor="var(--fundo)" sx={styles.foto} />
          <Box sx={styles.veu} />
        </>
      )}
      <Box sx={{ minWidth: 0 }}>
        <ButtonBase onClick={onVoltar} sx={styles.voltar}>
          <ChevronLeft />
          {textoVoltar}
        </ButtonBase>
        {aoLado && logo}
        <Box component="span" sx={styles.rotulo}>
          {rotulo}
        </Box>
        <Typography component="h1" sx={styles.nome}>
          {name}
        </Typography>
        <Box sx={styles.fichas}>
          {periodo && (
            <span>
              <CalendarTodayOutlined />
              {periodo}
            </span>
          )}
          {data?.localName && (
            <span>
              <RoomOutlined />
              {data.localName}
            </span>
          )}
          {fichas}
        </Box>
        {children}
      </Box>
      {aoLado ?? logo}
    </Box>
  );
}

export { FaixaDoEvento };
