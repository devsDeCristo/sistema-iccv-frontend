import { ReactNode } from 'react';
import { Box, Button, Skeleton, Typography, useTheme } from '@mui/material';
import {
  CalendarMonthOutlined,
  ChurchOutlined,
  RoomOutlined,
} from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { COR_DA_MARCA, ROXO_VIVO } from '../../../themes/cores';
import { emAndamento } from '../../admin/events/utils/eventStatus';
import { Event } from '../../admin/events/types';
import { tonsDoEvento, veu } from '../identidadeDoEvento';
import { contagemRegressiva, formatarPeriodo } from '../utils';
import { CapaDoEvento } from './capaDoEvento';

/** Como o usuário aparece neste evento, se aparecer. */
type MinhaSituacao = 'inscrito' | 'espera' | null;

/** O fundo e a borda dos selos que falam de uma situação, sobre a capa */
const SELOS = {
  inscrito: { fundo: '#17694F', borda: '#4FC79D' },
  espera: { fundo: '#1F5287', borda: '#6FB4F2' },
  teste: { fundo: '#6E4300', borda: COR_DA_MARCA.dourado },
};

function Selo({
  tipo,
  aoVivo,
  children,
}: {
  tipo?: keyof typeof SELOS;
  /** com a bolinha que pulsa: está acontecendo agora */
  aoVivo?: boolean;
  children: ReactNode;
}) {
  const cores = tipo && SELOS[tipo];

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: '2px',
        borderRadius: 99,
        border: '1px solid',
        borderColor: cores?.borda ?? 'rgba(255, 255, 255, .34)',
        backgroundColor: cores?.fundo ?? 'rgba(255, 255, 255, .17)',
        fontSize: 13,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        ...(aoVivo && {
          '&::before': {
            content: '""',
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: '#8FF0CB',
            animation: 'pulsar 2s infinite',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          },
          '@keyframes pulsar': {
            from: { boxShadow: '0 0 0 0 rgba(143, 240, 203, .65)' },
            '70%, to': { boxShadow: '0 0 0 8px transparent' },
          },
        }),
      }}
    >
      {children}
    </Box>
  );
}

/** Quando ou onde, com o ícone na cor do evento */
function Meta({
  icone,
  cor,
  children,
}: {
  icone: ReactNode;
  cor: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        maxWidth: '100%',
        fontSize: 14,
        color: '#F1EBF6',
        textShadow: `0 1px 6px ${veu(0.75)}`,
        '& svg': { flexShrink: 0, fontSize: 18, color: cor },
      }}
    >
      {icone}
      <Typography
        component="span"
        sx={{ fontSize: 14, lineHeight: 1.35, color: 'inherit' }}
      >
        {children}
      </Typography>
    </Box>
  );
}

/** A altura mínima; o esqueleto usa a mesma, para a lista não pular */
const ALTURA = { comum: 132, agora: 152 };

/**
 * Um evento como um cartaz pequeno, com a capa, a logo e a cor dele. A página
 * inicial e o histórico mostram o mesmo.
 *
 * `compacto` é o cartaz em duas colunas do histórico: a logo fica menor e o
 * botão divide a linha com a data.
 */
function CartazDoEvento({
  event,
  minhaSituacao,
  compacto = false,
}: {
  event: Event;
  minhaSituacao: MinhaSituacao;
  compacto?: boolean;
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const { cor, claro } = tonsDoEvento(theme, event.data?.colors?.primary);
  const temLogo = !!event.data?.logoUrl;
  const caminho = `/eventos/${event.id}`;
  // o que está acontecendo é o destaque da lista: mais alto e de botão cheio
  const agora = emAndamento(event);
  const contagem = contagemRegressiva(event.startDate, event.endDate);

  const styles = {
    cartaz: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'grid',
      columnGap: 2,
      rowGap: compacto ? 0.75 : 1,
      gridTemplateColumns: {
        xs: `${temLogo ? (compacto ? '64px ' : '72px ') : ''}minmax(0, 1fr) auto`,
        sm: compacto
          ? `${temLogo ? '62px ' : ''}minmax(0, 1fr) auto`
          : `${temLogo ? '104px ' : ''}minmax(0, 1fr) auto`,
      },
      gridTemplateAreas: {
        xs: compacto
          ? temLogo
            ? '"logo texto texto" "meta meta botao"'
            : '"texto texto" "meta botao"'
          : temLogo
            ? '"logo texto texto" "botao botao botao"'
            : '"texto texto" "botao botao"',
        sm: compacto
          ? temLogo
            ? '"logo texto texto" "logo meta botao"'
            : '"texto texto" "meta botao"'
          : temLogo
            ? '"logo texto botao"'
            : '"texto botao"',
      },
      gridTemplateRows: { sm: compacto ? '1fr auto' : '1fr' },
      minHeight: { sm: agora ? ALTURA.agora : ALTURA.comum },
      // em cima fica a etiqueta da igreja
      p: {
        xs: '38px 16px 16px 20px',
        sm: compacto ? '30px 14px 12px 18px' : '16px 16px 16px 20px',
      },
      borderRadius: '14px',
      cursor: 'pointer',
      color: '#fff',
      backgroundColor: `color-mix(in srgb, ${cor} 24%, #130F1C)`,
      // a barra na cor do evento
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: '0 auto 0 0',
        width: 5,
        backgroundColor: cor,
      },
      '&:hover .capa-do-evento': { transform: 'scale(1.045)' },
    },
    capa: {
      zIndex: -2,
      // à direita do cartaz, sumindo aos poucos embaixo da etiqueta
      width: { xs: '100%', sm: event.data?.coverUrl ? '86%' : '100%' },
      maskImage: {
        sm: event.data?.coverUrl
          ? 'linear-gradient(90deg, #000 80%, transparent)'
          : 'none',
      },
      transition: 'transform .7s cubic-bezier(.2, .7, .2, 1)',
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    /** escuro onde está o texto, aberto onde a capa aparece */
    veu: {
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      backgroundImage: {
        xs: `linear-gradient(90deg, ${veu(0.88)}, ${veu(0.7)} 60%, ${veu(0.42)})`,
        sm: compacto
          ? `linear-gradient(90deg, ${veu(0.86)}, ${veu(0.74)} 60%, ${veu(0.36)})`
          : `linear-gradient(90deg, ${veu(0.9)}, ${veu(0.84)} 46%, ${veu(0.6)} 60%, ${veu(0.1)} 77%, ${veu(0.3)})`,
      },
    },
    etiqueta: {
      position: 'absolute',
      top: 0,
      right: 0,
      display: 'flex',
      alignItems: 'center',
      gap: 0.75,
      maxWidth: '62%',
      px: 1.5,
      py: 0.5,
      borderBottomLeftRadius: 13,
      backgroundColor: ROXO_VIVO,
      fontSize: 13,
      fontWeight: 600,
      '& svg': { flexShrink: 0, fontSize: 16 },
    },
    logo: {
      gridArea: 'logo',
      alignSelf: 'center',
      justifySelf: 'center',
      width: '100%',
      maxHeight: { xs: 64, sm: compacto ? 62 : 104 },
      objectFit: 'contain',
      filter: `drop-shadow(0 4px 12px ${veu(0.6)})`,
    },
    texto: { gridArea: 'texto', minWidth: 0, alignSelf: 'center' },
    nome: {
      fontSize: {
        xs: 18,
        sm: compacto ? 18 : agora ? 24 : 20,
      },
      fontWeight: 700,
      lineHeight: 1.2,
      letterSpacing: '-.01em',
      color: 'inherit',
      textShadow: `0 2px 12px ${veu(0.5)}`,
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
    },
    metas: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '2px 18px',
      minWidth: 0,
    },
    botao: {
      gridArea: 'botao',
      alignSelf: 'end',
      justifySelf: 'end',
      minHeight: { xs: 44, lg: 36 },
      px: 2,
      borderRadius: 99,
      fontSize: 14,
      whiteSpace: 'nowrap',
      border: '1px solid',
      ...(agora
        ? { color: '#16131E', backgroundColor: '#fff', borderColor: '#fff' }
        : {
            color: '#fff',
            backgroundColor: veu(0.72),
            borderColor: 'rgba(255, 255, 255, .55)',
          }),
      '&:hover, &:focus-visible': {
        color: '#16131E',
        backgroundColor: '#fff',
      },
    },
  };

  const metas = (
    <Box sx={styles.metas}>
      <Meta icone={<CalendarMonthOutlined />} cor={claro}>
        {formatarPeriodo(event.startDate, event.endDate)}
      </Meta>
      {/* local com o nome da igreja não repete a etiqueta do canto */}
      {event.data?.localName && event.data.localName !== event.church?.name && (
        <Meta icone={<RoomOutlined />} cor={claro}>
          {event.data.localName}
        </Meta>
      )}
    </Box>
  );

  return (
    <Box
      component="article"
      sx={styles.cartaz}
      onClick={() => navigate(caminho)}
    >
      <CapaDoEvento url={event.data?.coverUrl} cor={cor} sx={styles.capa} />
      <Box sx={styles.veu} />
      {event.church?.name && (
        <Box sx={styles.etiqueta}>
          <ChurchOutlined />
          <Typography
            component="span"
            noWrap
            sx={{ font: 'inherit', color: 'inherit' }}
          >
            {event.church.name}
          </Typography>
        </Box>
      )}
      {temLogo && (
        <Box
          component="img"
          src={event.data!.logoUrl!}
          alt=""
          loading="lazy"
          sx={styles.logo}
        />
      )}

      <Box sx={styles.texto}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 0.75 }}>
          {/* "Outro" não diz nada sobre o evento: sem selo */}
          {event.type && event.type !== 'OUTRO' && <Selo>{event.type}</Selo>}
          {contagem && (
            <Selo tipo={agora ? 'inscrito' : undefined} aoVivo={agora}>
              {contagem}
            </Selo>
          )}
          {event.status === 'TEST' && <Selo tipo="teste">Teste</Selo>}
          {minhaSituacao && (
            <Selo tipo={minhaSituacao}>
              {minhaSituacao === 'inscrito' ? 'Inscrito' : 'Lista de espera'}
            </Selo>
          )}
        </Box>
        <Typography component="h3" sx={styles.nome}>
          {event.name}
        </Typography>
        {!compacto && <Box sx={{ mt: 0.75 }}>{metas}</Box>}
      </Box>

      {compacto && (
        <Box sx={{ gridArea: 'meta', alignSelf: 'end', minWidth: 0 }}>
          {metas}
        </Box>
      )}

      <Button
        component={Link}
        to={caminho}
        aria-label={`${minhaSituacao ? 'Ver meu evento' : 'Ver detalhes'}: ${event.name}`}
        // o cartaz inteiro também abre: sem isto a página entrava duas vezes
        // no histórico do navegador
        onClick={(clique) => clique.stopPropagation()}
        sx={styles.botao}
      >
        {minhaSituacao ? 'Ver meu evento' : 'Ver detalhes'}
      </Button>
    </Box>
  );
}

/** O vazio tem o formato do cartaz, para a lista não pular quando ele chega. */
function EsqueletoDoCartaz() {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        height: ALTURA.comum,
        px: 2.5,
        borderRadius: '14px',
        backgroundColor: 'background.paper',
      }}
    >
      <Skeleton
        variant="rounded"
        sx={{
          flexShrink: 0,
          width: { xs: 56, sm: 80 },
          height: { xs: 56, sm: 80 },
        }}
      />
      <Box sx={{ flex: 1 }}>
        <Skeleton width="34%" height={24} />
        <Skeleton width="62%" height={28} />
        <Skeleton width="48%" height={20} />
      </Box>
    </Box>
  );
}

export { CartazDoEvento, EsqueletoDoCartaz };
export type { MinhaSituacao };
