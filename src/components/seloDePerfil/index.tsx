import { AttachMoney, Code } from '@mui/icons-material';
import { useTheme } from '@mui/material';
import { Role, ROLE_LABELS } from '../../constants/roles';
import CustomChip from '../customChip';
import { CoroaDeAdmin } from './coroa';

/** O perfil da pessoa numa lista: Admin, Tesouraria */
function SeloDePerfil({ perfil }: { perfil: number }) {
  const { palette } = useTheme();
  const tesouraria = perfil === Role.TESOURARIA;

  return (
    <CustomChip
      size="small"
      label={ROLE_LABELS[perfil]}
      icon={
        tesouraria ? (
          <AttachMoney />
        ) : perfil === Role.DEV ? (
          <Code />
        ) : (
          <CoroaDeAdmin />
        )
      }
      customColor={tesouraria ? palette.success.main : palette.primary.main}
      sx={{ '& .MuiChip-icon': { fontSize: 16, color: 'inherit' } }}
    />
  );
}

export { SeloDePerfil };
