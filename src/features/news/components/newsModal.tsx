import { Box, Dialog, IconButton, Typography } from '@mui/material';
import { Close } from '@mui/icons-material';
import ReactQuillViewer from '../../../components/reactQuill';
import { News } from '../types';
import { dataDaNoticia } from '../utils';

/** Notícia inteira. O texto vem do editor, então é renderizado pelo viewer. */
function NewsModal({
  news,
  onClose,
}: {
  news: News | null;
  onClose: () => void;
}) {
  const comImagem = !!news?.imageUrl;
  const styles = {
    fechar: {
      position: 'absolute',
      zIndex: 1,
      top: 12,
      right: 12,
      width: { xs: 44, lg: 40 },
      height: { xs: 44, lg: 40 },
      color: 'text.primary',
      // por cima da foto, o X precisa de um fundo dele
      ...(comImagem && {
        color: '#fff',
        backgroundColor: 'rgba(20, 17, 27, .72)',
        '&:hover': { backgroundColor: 'rgba(20, 17, 27, .9)' },
      }),
    },
    imagem: {
      flexShrink: 0,
      width: '100%',
      height: { xs: 200, sm: 260 },
      objectFit: 'cover',
    },
    texto: {
      mt: 2,
      fontSize: 16,
      // o editor traz caixa, letra e altura próprias, que aqui seriam uma
      // caixa dentro da janela
      '& .viewer-rquil': { minHeight: '0 !important' },
      '& .ql-container.ql-snow': {
        border: 0,
        fontFamily: 'inherit',
        fontSize: 'inherit',
      },
      '& .ql-editor': { p: 0, lineHeight: 1.6, overflowY: 'visible' },
      '& .ql-editor img': { maxWidth: '100%', borderRadius: '12px' },
    },
  };

  return (
    <Dialog
      open={!!news}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="titulo-da-noticia"
    >
      {news && (
        <>
          <IconButton aria-label="Fechar" onClick={onClose} sx={styles.fechar}>
            <Close sx={{ fontSize: 22 }} />
          </IconButton>
          <Box sx={{ overflowY: 'auto', overscrollBehavior: 'contain' }}>
            {news.imageUrl && (
              <Box
                component="img"
                src={news.imageUrl}
                alt=""
                sx={{ ...styles.imagem, display: 'block' }}
              />
            )}
            <Box sx={{ px: { xs: 2, sm: 3 }, py: 3 }}>
              <Typography
                id="titulo-da-noticia"
                component="h2"
                sx={{
                  pr: comImagem ? 0 : 5,
                  fontSize: 20,
                  fontWeight: 600,
                  lineHeight: 1.3,
                }}
              >
                {news.title}
              </Typography>
              <Typography
                sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary' }}
              >
                {[
                  dataDaNoticia(news),
                  news.event?.name ?? news.church?.name,
                  news.author?.fullName,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
              <Box sx={styles.texto}>
                <ReactQuillViewer value={news.content} />
              </Box>
            </Box>
          </Box>
        </>
      )}
    </Dialog>
  );
}

export { NewsModal };
