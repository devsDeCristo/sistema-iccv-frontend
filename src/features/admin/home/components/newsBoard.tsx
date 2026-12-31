import { Box, Button, ButtonBase, Typography, useTheme } from '@mui/material';
import { ChevronRight, NewspaperOutlined } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { CaixaDoModulo } from '../../../../components/caixaDoModulo';
import CustomChip from '../../../../components/customChip';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { corDoModulo } from '../../../../constants/identidadeDosModulos';
import { COR_DA_MARCA } from '../../../../themes/cores';
import { formatDate } from '../../../../utils';
import { NewsBoard as NewsBoardData } from '../types';

/**
 * O mural da igreja: o que foi anunciado por último e o que ficou pela metade.
 *
 * O rascunho tem lugar de destaque de propósito — notícia escrita e não
 * publicada é a que ninguém lembra que existe, porque some no meio das
 * publicadas na tela de notícias.
 */
export function NewsBoard({ news }: { news: NewsBoardData }) {
  const theme = useTheme();
  const { items, drafts } = news;
  const vazio = items.length === 0;

  return (
    <CaixaDoModulo
      modulo="noticias"
      titulo="Mural"
      acao={
        !vazio && (
          <Button
            component={Link}
            to="/admin/noticias"
            sx={{ color: corDoModulo(theme, 'noticias') }}
          >
            Ver todas
          </Button>
        )
      }
    >
      {drafts > 0 && (
        <ButtonBase
          component={Link}
          to="/admin/noticias"
          sx={{
            display: 'flex',
            justifyContent: 'flex-start',
            gap: 1.25,
            width: '100%',
            minHeight: { xs: 44, lg: 40 },
            px: 2,
            borderBottom: `1px solid ${theme.palette.divider}`,
            backgroundColor: `color-mix(in srgb, ${COR_DA_MARCA.dourado} 17%, transparent)`,
            '&:hover, &.Mui-focusVisible': {
              backgroundColor: `color-mix(in srgb, ${COR_DA_MARCA.dourado} 28%, transparent)`,
            },
            '& svg': { fontSize: 20, color: theme.palette.chips.alert },
          }}
        >
          <NewspaperOutlined />
          <Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>
            {drafts === 1
              ? '1 rascunho sem publicar'
              : `${drafts} rascunhos sem publicar`}
          </Typography>
          <ChevronRight />
        </ButtonBase>
      )}

      {vazio ? (
        <EstadoVazio
          solto
          modulo="noticias"
          titulo="Nenhuma notícia publicada"
          acao={
            <Button
              component={Link}
              to="/admin/noticias"
              variant="outlined"
              size="large"
            >
              Publicar a primeira
            </Button>
          }
        >
          Avisos e notícias aparecem no mural de todos os inscritos.
        </EstadoVazio>
      ) : (
        items.map((noticia) => (
          <Box
            key={noticia.id}
            sx={{
              mx: 2,
              py: 1.5,
              '& + &': { borderTop: `1px solid ${theme.palette.divider}` },
            }}
          >
            <Typography
              sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}
            >
              {noticia.title}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                mt: 0.5,
              }}
            >
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {noticia.publishedAt
                  ? formatDate(new Date(noticia.publishedAt))
                  : 'sem data'}
              </Typography>
              {/* sem evento é aviso geral, que vai para o mural de todo mundo */}
              <CustomChip
                size="small"
                variant={noticia.eventName ? 'filled' : 'outlined'}
                label={noticia.eventName ?? 'Aviso geral'}
                customColor={
                  noticia.eventName
                    ? corDoModulo(theme, 'noticias')
                    : theme.palette.text.secondary
                }
                sx={{
                  minWidth: 0,
                  '&.MuiChip-outlined': { backgroundColor: 'transparent' },
                }}
              />
            </Box>
          </Box>
        ))
      )}
    </CaixaDoModulo>
  );
}
