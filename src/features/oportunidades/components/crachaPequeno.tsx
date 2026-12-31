import { alpha, Box, useTheme } from '@mui/material';
import { WorkOutline } from '@mui/icons-material';

import { corDoModulo } from '../../../constants/identidadeDosModulos';
import { legivelSobre } from '../corDaImagem';
import { Oportunidade } from '../types';

/**
 * No lugar da foto 3x4 do contrato, a miniatura do crachá que abre nos
 * detalhes, presa no canto e com a fita na cor da logo.
 */
export function CrachaPequeno({ vaga }: { vaga: Oportunidade }) {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';
  const fita = vaga.cor ?? corDoModulo(theme, 'oportunidades');

  return (
    <Box
      aria-hidden
      className="cracha"
      sx={{
        position: 'absolute',
        top: 0,
        right: 8,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: 74,
        transform: 'rotate(4deg)',
        transformOrigin: '50% 0',
        pointerEvents: 'none',
      }}
    >
      <Box
        sx={{
          width: 14,
          height: 14,
          backgroundColor: fita,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0 4px, rgba(0,0,0,.12) 4px 5px)',
          boxShadow:
            'inset 2px 0 0 rgba(255,255,255,.18), inset -2px 0 0 rgba(0,0,0,.14)',
        }}
      />
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          width: 8,
          height: 14,
          mt: '-3px',
          borderRadius: '7px',
          background: 'linear-gradient(90deg, #8e949e, #e3e6ea 45%, #a2a8b1)',
          boxShadow: '0 1px 3px rgba(0,0,0,.4)',
        }}
      />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 74,
          height: 92,
          mt: '-6px',
          pt: 1,
          borderRadius: 2,
          overflow: 'hidden',
          backgroundColor: 'background.default',
          boxShadow: escuro
            ? '0 0 0 1px rgba(255,255,255,.12), 0 4px 10px rgba(0,0,0,.45)'
            : '0 4px 10px rgba(0,0,0,.3)',
        }}
      >
        <Box
          sx={{
            flex: 'none',
            width: 24,
            height: 5,
            borderRadius: '5px',
            backgroundColor: escuro ? '#0b0a10' : alpha('#16181d', 0.24),
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,.45)',
          }}
        />
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 46,
            height: 46,
            mt: 1,
            p: 0.5,
            borderRadius: 3,
            // a logo sobre branco: no escuro, a escura ou transparente sumiria
            backgroundColor: vaga.imagemUrl ? '#fff' : alpha(fita, 0.16),
          }}
        >
          {vaga.imagemUrl ? (
            <Box
              component="img"
              src={vaga.imagemUrl}
              alt=""
              sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <WorkOutline
              sx={{
                fontSize: 26,
                color: legivelSobre(fita, theme.palette.background.paper, 3),
              }}
            />
          )}
        </Box>
        <Box sx={{ mt: 'auto', width: '100%', height: 5, bgcolor: fita }} />
      </Box>
    </Box>
  );
}
