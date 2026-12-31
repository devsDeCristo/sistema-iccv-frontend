import { keyframes } from '@mui/material';

/** A medalha balança pela fita, e para */
export const balanco = keyframes`
  0% { transform: rotate(-14deg) }
  35% { transform: rotate(10deg) }
  65% { transform: rotate(-5deg) }
  85% { transform: rotate(2deg) }
`;

export const chegada = keyframes`
  from { opacity: 0; transform: translateY(16px) }
`;

export const enchimento = keyframes`
  from { transform: scaleX(0) }
`;

export const QUIETO = '@media (prefers-reduced-motion: reduce)';

/** Os cartões lado a lado, da mesma altura */
export const gradeDosPlanos = {
  display: 'grid',
  gap: { xs: 1.5, sm: 2 },
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    sm: 'repeat(2, minmax(0, 1fr))',
    md: 'repeat(3, minmax(0, 1fr))',
    lg: 'repeat(4, minmax(0, 1fr))',
  },
};
