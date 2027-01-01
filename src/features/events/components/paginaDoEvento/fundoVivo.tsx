import { Box } from '@mui/material';
import { LETRA_DE_CARTAZ, semParar } from './estilos';

/** O nome do evento em letra gigante, quase apagado, correndo no fundo */
function LetreiroGigante({ nome, volta }: { nome: string; volta?: boolean }) {
  // o bastante para encher a tela; duas vezes, para a emenda não aparecer
  const vezes = Math.max(2, Math.ceil(64 / (nome.length + 3)));
  return (
    <Box
      sx={{
        position: 'absolute',
        left: 0,
        ...(volta ? { bottom: 8 } : { top: 52 }),
        display: 'flex',
        width: 'max-content',
        whiteSpace: 'nowrap',
        fontFamily: LETRA_DE_CARTAZ,
        fontSize: { xs: 74, md: 112 },
        fontWeight: 900,
        lineHeight: 1,
        textTransform: 'uppercase',
        color: 'rgba(255, 255, 255, .07)',
        '& span': { pr: '.35em' },
        ...semParar(
          `correrOLetreiro 70s linear infinite ${volta ? 'reverse' : ''}`
        ),
        '@keyframes correrOLetreiro': { to: { translate: '-50% 0' } },
      }}
    >
      {Array.from({ length: vezes * 2 }, (_, i) => (
        <span key={i}>{nome}</span>
      ))}
    </Box>
  );
}

export { LetreiroGigante };
