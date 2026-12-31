import { Box, ButtonBase, Tooltip, Typography } from '@mui/material';
import { EditOutlined } from '@mui/icons-material';

import { UserAvatar } from '../../../../components/userAvatar';
import { formatCPF, formatCurrency } from '../../../../utils';
import { EmFamilia } from '../../membros/familias';
import { Dizimista } from '../types';

/** O que a tabela e a lista do celular recebem */
export interface DizimosProps {
  linhas: EmFamilia<Dizimista>[];
  carregando: boolean;
  /** 1 a 12: dos seguintes, nem o traço */
  ultimoMes: number;
  porMesDaIgreja: number[];
  totalDaIgreja: number;
  onEditar: (dizimista: Dizimista) => void;
}

/** Foto, nome e CPF, com a cor da família na foto */
function Pessoa({ linha }: { linha: EmFamilia<Dizimista> }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <UserAvatar
        name={linha.fullName}
        photoUrl={linha.profilePhotoUrl}
        sx={{
          width: 32,
          height: 32,
          fontSize: 12,
          fontWeight: 600,
          ...(linha.cor && {
            color: 'text.primary',
            backgroundColor: `color-mix(in srgb, ${linha.cor} 20%, transparent)`,
          }),
        }}
      />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          title={linha.fullName}
          noWrap
          sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}
        >
          {linha.fullName}
        </Typography>
        <Typography
          sx={{ fontSize: 12, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {formatCPF(linha.cpf)}
        </Typography>
      </Box>
    </Box>
  );
}

/** O valor do dízimo, que é ele mesmo o botão de editar */
function ValorDoDizimo({
  linha,
  onEditar,
}: {
  linha: EmFamilia<Dizimista>;
  onEditar: (dizimista: Dizimista) => void;
}) {
  return (
    <Tooltip title="Mudar o valor do dízimo">
      <ButtonBase
        aria-label={`Mudar o valor do dízimo de ${linha.fullName}`}
        onClick={() => onEditar(linha)}
        sx={{
          gap: 0.75,
          minHeight: { xs: 44, lg: 32 },
          px: 0.75,
          mr: { sm: -0.75 },
          borderRadius: 2,
          fontSize: 13,
          fontVariantNumeric: 'tabular-nums',
          color: linha.titheAmount ? 'text.primary' : 'text.secondary',
          '& svg': { fontSize: 14, opacity: 0.6 },
          '&:hover': { backgroundColor: 'action.hover' },
          '&:hover svg': { opacity: 1 },
        }}
      >
        {linha.titheAmount ? formatCurrency(linha.titheAmount) : '—'}
        <EditOutlined />
      </ButtonBase>
    </Tooltip>
  );
}

export { Pessoa, ValorDoDizimo };
