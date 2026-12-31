import { useEffect, useRef, useState } from 'react';
import { alpha, Box, Skeleton, Stack, Typography } from '@mui/material';

import { sombraDeCartao } from '../../../components/listPageStyles';
import { MinhaSolicitacao } from '../types';
import { CabecalhoDaFolha, Campo, CampoDoMinisterio } from './folhaDoPedido';

/** Os furos são recortados: atrás deles aparece o que estiver atrás do card */
const FUROS = 'radial-gradient(circle at 7px 0, transparent 5px, #000 5.6px)';

/** O picote no alto: a folha foi arrancada do bloco */
const picoteSx = {
  flex: 'none',
  height: 12,
  backgroundColor: 'background.paper',
  borderBottom: '1px dashed',
  borderColor: 'border',
  maskImage: FUROS,
  WebkitMaskImage: FUROS,
  maskSize: '14px 12px',
  WebkitMaskSize: '14px 12px',
  maskRepeat: 'repeat-x',
  WebkitMaskRepeat: 'repeat-x',
};

const corpoSx = {
  flex: 1,
  minWidth: 0,
  px: 2,
  pt: 1.5,
  pb: 2,
  borderRadius: '0 0 8px 8px',
  backgroundColor: 'background.paper',
};

const camposSx = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: 2,
};

/**
 * Uma solicitação, do ponto de vista de quem pediu: a folha arrancada do talão
 * de requisições. É a mesma que, aberta, aparece presa na prancheta
 * (`ModalDaMinhaSolicitacao`).
 *
 * Antes de chegar na tela a folha é só uma marca d'água; ao chegar, assenta e
 * leva o carimbo.
 */
function CardDaSolicitacao({
  solicitacao: s,
  ordem,
  onAbrir,
}: {
  solicitacao: MinhaSolicitacao;
  /** O lugar na grade: as folhas assentam uma depois da outra */
  ordem: number;
  onAbrir: () => void;
}) {
  const folha = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState(false);
  // acabou de ser enviada: o picote rasga da esquerda para a direita
  const [nova] = useState(
    () => Date.now() - new Date(s.createdAt).getTime() < 10_000
  );
  const espera = `${(ordem % 6) * 60}ms`;

  useEffect(() => {
    const olheiro = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      setVista(true);
      olheiro.disconnect();
    });
    if (folha.current) olheiro.observe(folha.current);
    return () => olheiro.disconnect();
  }, []);

  return (
    <Box
      ref={folha}
      component="article"
      role="button"
      tabIndex={0}
      aria-label={`Abrir a solicitação ${s.title}`}
      onClick={onAbrir}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAbrir();
        }
      }}
      sx={(theme) => ({
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        borderRadius: '0 0 8px 8px',
        cursor: 'pointer',
        filter: sombraDeCartao(theme),
        transition: 'transform .2s, filter .2s',
        '&:hover': {
          transform: 'translateY(-2px)',
          filter: `drop-shadow(0 0 1px ${theme.palette.secondary.main}) drop-shadow(0 10px 18px ${alpha(theme.palette.secondary.main, 0.22)})`,
        },
        '&:focus-visible': {
          outline: `2px solid ${theme.palette.primary.main}`,
          outlineOffset: 4,
        },
        '@media (prefers-reduced-motion: no-preference)': vista
          ? {
              '@keyframes assentarFolha': {
                from: { opacity: 0.26, transform: 'translateY(16px)' },
              },
              animation: `assentarFolha .55s ${espera} cubic-bezier(.22, 1, .36, 1) backwards`,
              '& .carimbo': {
                animation: `baterCarimbo .34s calc(${espera} + .3s) cubic-bezier(.3, 1.4, .5, 1) backwards`,
              },
              ...(nova && {
                '@keyframes rasgarPicote': {
                  from: { clipPath: 'inset(0 100% 0 0)' },
                  to: { clipPath: 'inset(0)' },
                },
                '& > :first-of-type': {
                  animation: 'rasgarPicote .7s .1s backwards',
                },
              }),
            }
          : {
              opacity: 0.26,
              transform: 'translateY(16px)',
              '& .carimbo': { opacity: 0 },
            },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      })}
    >
      <Box aria-hidden sx={picoteSx} />
      <Stack gap={1.5} sx={corpoSx}>
        <CabecalhoDaFolha nome="Requisição" s={s} />
        <Typography
          component="h3"
          sx={{
            display: '-webkit-box',
            overflow: 'hidden',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: '2',
            fontSize: 18,
            fontWeight: 700,
            lineHeight: 1.25,
            letterSpacing: '-.01em',
            overflowWrap: 'anywhere',
          }}
        >
          {s.title}
        </Typography>
        <Box sx={camposSx}>
          <CampoDoMinisterio s={s} />
          <Campo rotulo="Pedido em">
            {new Date(s.createdAt).toLocaleDateString('pt-BR')}
          </Campo>
        </Box>
        <Typography sx={{ mt: 'auto', fontSize: 13, color: 'text.secondary' }}>
          {s.items.length} {s.items.length === 1 ? 'produto' : 'produtos'} ·{' '}
          {s.response ? 'respondida pela igreja' : s.church.name}
        </Typography>
      </Stack>
    </Box>
  );
}

/** A folha ainda em branco, enquanto as solicitações chegam */
function FolhaCarregando() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        filter: (theme) => sombraDeCartao(theme),
      }}
    >
      <Box sx={picoteSx} />
      <Stack gap={1.5} sx={corpoSx}>
        <Box
          sx={{
            minHeight: 44,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Skeleton width={104} height={16} />
          <Skeleton width={72} height={16} />
        </Box>
        <Skeleton width="72%" height={24} />
        <Box sx={camposSx}>
          {[96, 80].map((largura) => (
            <Box key={largura}>
              <Skeleton width={64} height={16} />
              <Skeleton width={largura} height={24} />
            </Box>
          ))}
        </Box>
        <Skeleton width="56%" height={16} />
      </Stack>
    </Box>
  );
}

export { CardDaSolicitacao, FolhaCarregando };
