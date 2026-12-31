import { Box, Typography, useTheme } from '@mui/material';
import ReactQuillViewer from '../../../../components/reactQuill';
import { NomeDaFigura, Poeira } from '../../../../components/poeira';
import { cartao, comARolagem, tituloDaParte } from './estilos';

/** Sem texto, a poeira pergunta */
const FIGURAS_DO_VAZIO: NomeDaFigura[] = ['conversa', 'interrogacao', 'livro'];

/** O texto de apresentação, com a formatação que veio do editor */
function Sobre({ texto }: { texto?: string }) {
  const theme = useTheme();
  const titulo = (
    <Typography component="h2" sx={tituloDaParte}>
      Sobre o evento
    </Typography>
  );
  const base = {
    ...cartao(theme),
    gridArea: 'sobre',
    minWidth: 0,
    px: { xs: 2.25, md: 3.5 },
    pt: { xs: 2.5, md: 3.5 },
    pb: { xs: 2.5, md: 4 },
  };

  if (!texto?.trim()) {
    const papel = theme.palette.mode === 'dark' ? '#272232' : '#fff';
    return (
      <Box
        component="section"
        sx={{
          ...base,
          position: 'relative',
          isolation: 'isolate',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: { xs: 400, md: 470 },
          backgroundImage: `radial-gradient(ellipse 52% 58% at 50% 50%, color-mix(in srgb, var(--primaria) 15%, ${papel}), ${papel} 100%)`,
        }}
      >
        <Poeira
          figuras={FIGURAS_DO_VAZIO}
          cores={['var(--primaria)', 'var(--terciaria)']}
        />
        {titulo}
        <Typography sx={{ fontSize: 16, fontWeight: 500, textAlign: 'center' }}>
          Hmm... ainda não nos{' '}
          <Box
            component="em"
            sx={{
              px: '.06em',
              fontFamily: '"Playfair Display", Georgia, serif',
              fontSize: '1.28em',
              fontWeight: 600,
              lineHeight: 1,
              color: 'var(--titulo)',
            }}
          >
            contaram
          </Box>{' '}
          sobre este evento.
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="section" sx={base}>
      {titulo}
      <Box
        sx={{
          mt: 2,
          maxWidth: '46em',
          fontSize: 16,
          // o editor traz caixa, letra e altura próprias; aqui o texto é da página
          '& .viewer-rquil': { minHeight: '0 !important' },
          '& .ql-container.ql-snow': {
            border: 0,
            fontFamily: 'inherit',
            fontSize: 'inherit',
          },
          '& .ql-editor': {
            p: 0,
            lineHeight: 1.6,
            overflowY: 'visible',
          },
          '& .ql-editor img': {
            maxWidth: '100%',
            borderRadius: '12px',
          },
          '& .ql-editor blockquote': {
            borderLeft: '4px solid var(--primaria)',
          },
          '& .ql-editor a': { color: 'var(--titulo)' },
          ...comARolagem('subir', 'entry 0% entry 60%'),
        }}
      >
        <ReactQuillViewer value={texto} />
      </Box>
    </Box>
  );
}

export { Sobre };
