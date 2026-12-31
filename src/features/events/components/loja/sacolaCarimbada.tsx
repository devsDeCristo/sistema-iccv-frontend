import { Box } from '@mui/material';
import { Marca } from '../../../../components/marca';
import { carimbo } from '../carimbo';

/** A sacola com a logo do evento e o carimbo de "Registrada" */
function SacolaCarimbada({ logoUrl }: { logoUrl?: string | null }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: 176,
        mb: 2.5,
        '& > svg': { display: 'block', width: '100%', overflow: 'visible' },
        '@keyframes subir': { from: { opacity: 0, translate: '0 34px' } },
        '@media (prefers-reduced-motion: no-preference)': {
          animation: 'subir .6s cubic-bezier(.2, .9, .3, 1)',
        },
      }}
    >
      <svg viewBox="0 0 200 190">
        <path
          d="M66 62V44a34 34 0 0168 0v18"
          fill="none"
          stroke="var(--p0)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M28 56h144l12 126a6 6 0 01-6 6H22a6 6 0 01-6-6z"
          fill="var(--fundo)"
        />
        <path d="M28 56h144l1.4 15H26.6z" fill="#fff" opacity=".16" />
        <path d="M172 56l12 126a6 6 0 01-6 6h-22z" opacity=".16" />
        <circle cx="66" cy="66" r="4.5" fill="#fff" />
        <circle cx="134" cy="66" r="4.5" fill="#fff" />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: '44% 14% 10%',
          display: 'grid',
          placeItems: 'center',
          '& img': { maxWidth: '100%', maxHeight: 72, objectFit: 'contain' },
        }}
      >
        {logoUrl ? <img src={logoUrl} alt="" /> : <Marca soCoroa altura={40} />}
      </Box>
      <Box
        component="span"
        sx={{ ...carimbo('success.main'), right: -30, bottom: -9 }}
      >
        Registrada
      </Box>
    </Box>
  );
}

export { SacolaCarimbada };
