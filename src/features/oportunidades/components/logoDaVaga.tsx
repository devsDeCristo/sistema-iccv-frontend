import { alpha, Box, useTheme } from '@mui/material';
import { WorkOutline } from '@mui/icons-material';

import { corDoModulo } from '../../../constants/identidadeDosModulos';
import { legivelSobre } from '../corDaImagem';
import { Oportunidade } from '../types';

/**
 * A logo num quadrado: `contain` sobre branco, nunca cortada nem esticada.
 * Sem logo, a maleta na cor da vaga (ou do módulo).
 */
export function LogoDaVaga({
  vaga,
  tamanho,
}: {
  vaga: Pick<Oportunidade, 'imagemUrl' | 'company'> & { cor?: string | null };
  tamanho: number;
}) {
  const theme = useTheme();
  const cor = vaga.cor ?? corDoModulo(theme, 'oportunidades');
  const { paper } = theme.palette.background;

  return (
    <Box
      className="logo-da-vaga"
      sx={{
        flex: 'none',
        display: 'grid',
        placeItems: 'center',
        width: tamanho,
        height: tamanho,
        p: vaga.imagemUrl ? `${Math.max(4, Math.round(tamanho / 9))}px` : 0,
        borderRadius: tamanho > 48 ? '14px' : '10px',
        overflow: 'hidden',
        backgroundColor: vaga.imagemUrl ? '#fff' : alpha(cor, 0.16),
        boxShadow: vaga.imagemUrl
          ? `inset 0 0 0 1px ${theme.palette.divider}`
          : 'none',
      }}
    >
      {vaga.imagemUrl ? (
        <Box
          component="img"
          src={vaga.imagemUrl}
          alt={`Logo de ${vaga.company}`}
          sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : (
        <WorkOutline
          aria-hidden
          sx={{ fontSize: tamanho * 0.56, color: legivelSobre(cor, paper, 3) }}
        />
      )}
    </Box>
  );
}
