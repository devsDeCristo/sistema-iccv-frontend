import { ReactNode } from 'react';
import { Box, Tooltip } from '@mui/material';
import { AttachMoney, Code } from '@mui/icons-material';
import { CoroaDeAdmin } from '../../../../components/seloDePerfil/coroa';
import { ROLE_LABELS, Role } from '../../../../constants/roles';
import { CARVAO, COR_DA_MARCA, CORES } from '../../../../themes/cores';

/** Como cada perfil se apresenta no canto do retrato */
function selo(role?: number | null) {
  if (role === Role.DEV) {
    return { icone: <Code />, cor: CORES.escuro.destaque };
  }
  if (role === Role.TESOURARIA) {
    return { icone: <AttachMoney />, cor: CORES.escuro.certo };
  }
  if (role === Role.ADMIN || role === Role.SUPER_ADMIN) {
    return { icone: <CoroaDeAdmin />, cor: COR_DA_MARCA.dourado };
  }
  return null;
}

interface RoleBadgeProps {
  role?: number | null;
  children: ReactNode;
}

/**
 * Marca o perfil no canto do retrato, sobre a faixa escura.
 *
 * É reforço, não o único sinal: a frase ao lado já diz o cargo por extenso, e
 * quem não distingue o desenho continua lendo quem é.
 */
export function RoleBadge({ role, children }: RoleBadgeProps) {
  const marca = selo(role);

  return (
    <Box sx={{ position: 'relative', flexShrink: 0 }}>
      {children}
      {marca && (
        <Tooltip title={ROLE_LABELS[role as number] ?? ''}>
          <Box
            sx={{
              position: 'absolute',
              right: -5,
              bottom: -4,
              display: 'grid',
              placeItems: 'center',
              width: { xs: 24, sm: 28 },
              height: { xs: 24, sm: 28 },
              borderRadius: '50%',
              backgroundColor: marca.cor,
              color: CARVAO,
              // o aro da cor da faixa separa o selo da foto por baixo
              boxShadow: '0 0 0 3px var(--faixa)',
              '& svg': { fontSize: 16 },
            }}
          >
            {marca.icone}
          </Box>
        </Tooltip>
      )}
    </Box>
  );
}
