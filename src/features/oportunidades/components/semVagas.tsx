import { ReactNode } from 'react';
import { Box } from '@mui/material';

import { EstadoVazio } from '../../../components/estadoVazio';
import { ICONE_DO_MODULO } from '../../../constants/identidadeDosModulos';

const Cracha = ICONE_DO_MODULO.oportunidades;

/** Nada para mostrar: o crachá fica balançando à espera */
export function SemVagas({
  titulo,
  acao,
}: {
  titulo: string;
  acao?: ReactNode;
}) {
  return (
    <EstadoVazio
      titulo={titulo}
      acao={acao}
      desenho={
        <Box
          sx={{
            display: 'flex',
            transformOrigin: '50% 0',
            '@keyframes esperar-vaga': {
              '0%, 100%': { transform: 'rotate(-4deg)' },
              '50%': { transform: 'rotate(5deg)' },
            },
            animation: 'esperar-vaga 4s ease-in-out infinite',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          <Cracha />
        </Box>
      }
    />
  );
}
