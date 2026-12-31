import { useState } from 'react';
import {
  Box,
  ButtonBase,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { CaixaDoModulo } from '../../../components/caixaDoModulo';
import { CORES_DO_MODULO } from '../../../constants/coresDosModulos';
import { useGetNews } from '../api/getNews';
import { News } from '../types';
import { dataDaNoticia } from '../utils';
import { NewsModal } from './newsModal';

/** Quantas notícias o feed da tela de eventos carrega. */
const LIMITE_DO_FEED = 6;

/** Três linhas no máximo: o texto inteiro abre na janela */
const ateLinhas = (linhas: number) => ({
  display: '-webkit-box',
  WebkitLineClamp: linhas,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

function ItemDoFeed({
  news,
  primeira,
  onClick,
}: {
  news: News;
  /** a mais nova abre o mural, com a imagem na largura toda */
  primeira: boolean;
  onClick: () => void;
}) {
  const theme = useTheme();
  const { primaria } =
    CORES_DO_MODULO.noticias[
      theme.palette.mode === 'dark' ? 'escuro' : 'claro'
    ];
  const aoLado = !!news.imageUrl && !primeira;
  // anúncio restrito a um evento: quem lê só chegou aqui porque está nele. O
  // aviso para todos é de todas as igrejas, então diz de qual delas saiu
  const origem = news.event?.name ?? news.church?.name;

  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        display: 'grid',
        gridTemplateColumns: aoLado ? '72px minmax(0, 1fr)' : 'minmax(0, 1fr)',
        alignItems: 'start',
        gap: 1.25,
        width: '100%',
        p: 1.25,
        borderRadius: 2,
        textAlign: 'left',
        '&:hover, &.Mui-focusVisible': {
          backgroundColor: 'background.hover',
          '& .titulo-noticia': { color: primaria },
        },
      }}
    >
      {news.imageUrl && (
        <Box
          component="img"
          src={news.imageUrl}
          alt=""
          loading="lazy"
          sx={{
            width: '100%',
            height: primeira ? 112 : 72,
            borderRadius: '9px',
            objectFit: 'cover',
          }}
        />
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          <Box component="b" sx={{ fontWeight: 600, color: primaria }}>
            {dataDaNoticia(news)}
          </Box>
          {origem && ` · ${origem}`}
        </Typography>
        <Typography
          className="titulo-noticia"
          sx={{
            my: '2px',
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1.35,
            ...ateLinhas(2),
          }}
        >
          {news.title}
        </Typography>
        {news.summary && (
          <Typography
            sx={{ fontSize: 14, color: 'text.secondary', ...ateLinhas(2) }}
          >
            {news.summary}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  );
}

/**
 * Mural de notícias ao lado dos eventos.
 *
 * Fica em coluna estreita de propósito: é recado curto (inscrições abertas,
 * mudança de local, aviso da secretaria), e quem entra na tela vem pelos
 * eventos. O texto inteiro abre em modal, sem trocar de página.
 */
function NewsFeed() {
  const { data, isLoading } = useGetNews({ take: LIMITE_DO_FEED });
  const [aberta, setAberta] = useState<News | null>(null);

  const noticias = Array.isArray(data) ? data : [];

  return (
    <CaixaDoModulo modulo="noticias" titulo="Notícias">
      {isLoading ? (
        <Stack gap={2} sx={{ p: 2 }}>
          {[0, 1, 2].map((posicao) => (
            <Stack direction="row" gap={1.5} key={posicao}>
              <Skeleton
                variant="rounded"
                width={72}
                height={72}
                sx={{ flexShrink: 0 }}
              />
              <Box sx={{ flexGrow: 1 }}>
                <Skeleton width={70} height={16} />
                <Skeleton width="80%" height={20} />
                <Skeleton width="60%" height={16} />
              </Box>
            </Stack>
          ))}
        </Stack>
      ) : noticias.length === 0 ? (
        <Typography sx={{ p: 2, fontSize: 14, color: 'text.secondary' }}>
          Nenhuma notícia por aqui ainda. Os avisos da secretaria aparecem neste
          espaço.
        </Typography>
      ) : (
        <Box
          sx={{
            p: 1,
            '& > button + button': {
              mt: 1,
              // a linha fica entre as duas, sem encostar no destaque do mouse
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: '-4px 10px auto',
                borderTop: '1px solid',
                borderColor: 'divider',
              },
            },
          }}
        >
          {noticias.map((news, posicao) => (
            <ItemDoFeed
              key={news.id}
              news={news}
              primeira={posicao === 0}
              onClick={() => setAberta(news)}
            />
          ))}
        </Box>
      )}

      <NewsModal news={aberta} onClose={() => setAberta(null)} />
    </CaixaDoModulo>
  );
}

export { NewsFeed };
