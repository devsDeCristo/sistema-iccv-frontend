import { alpha, Box, ButtonBase, Tooltip, Typography } from '@mui/material';
import { DescriptionOutlined } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';

import CustomChip from '../../../components/customChip';
import { UserAvatar } from '../../../components/userAvatar';
import { dataCurta, pretensao, temCurriculo } from '../candidaturas';
import { etapaDe, formatarSalario } from '../formulario';
import { Interessado } from '../types';

/** Um candidato na lista da esquerda; a faixa marca o que está aberto */
export function ItemDoCandidato({
  candidato,
  ativo,
  onAbrir,
}: {
  candidato: Interessado;
  ativo: boolean;
  onAbrir: () => void;
}) {
  const theme = useTheme();
  const tom = theme.palette.secondary.main;
  const etapa = etapaDe(candidato.stage);
  return (
    <ButtonBase
      onClick={onAbrir}
      aria-current={ativo || undefined}
      sx={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: '36px minmax(0, 1fr) auto 20px',
        alignItems: 'center',
        gap: 1,
        width: '100%',
        minHeight: 56,
        px: 1.5,
        py: 1,
        textAlign: 'left',
        backgroundColor: ativo ? alpha(tom, 0.12) : 'transparent',
        transition: 'background-color .15s',
        // `button +` e não `& +`: o ativo tem outra classe, e o divisor sumia
        'button + &': { borderTop: `1px solid ${theme.palette.divider}` },
        '&:hover': { backgroundColor: alpha(tom, ativo ? 0.12 : 0.07) },
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 0,
          top: 8,
          bottom: 8,
          width: 4,
          borderRadius: '0 4px 4px 0',
          backgroundColor: tom,
          transform: ativo ? 'none' : 'scaleY(0)',
          transition: 'transform .25s cubic-bezier(.3, 1.3, .5, 1)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '&, &::before': { transition: 'none' },
        },
      }}
    >
      <UserAvatar
        name={candidato.user.fullName}
        photoUrl={candidato.user.profilePhotoUrl ?? undefined}
        sx={{ width: 36, height: 36, fontSize: 14 }}
      />
      <Box minWidth={0}>
        <Typography
          sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}
          noWrap
        >
          {candidato.user.fullName}
        </Typography>
        <Typography
          sx={{ fontSize: 12, lineHeight: 1.4, color: 'text.secondary' }}
          noWrap
        >
          {[
            dataCurta(candidato.createdAt),
            formatarSalario(pretensao(candidato)),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Typography>
      </Box>
      <CustomChip
        size="small"
        label={etapa.rotulo}
        customColor={etapa.cor(theme)}
        sx={{ '&&': { fontSize: 12 } }}
      />
      {temCurriculo(candidato) && (
        <Tooltip title="Enviou currículo">
          <DescriptionOutlined
            titleAccess="Enviou currículo"
            sx={{ fontSize: 18, color: 'success.main' }}
          />
        </Tooltip>
      )}
    </ButtonBase>
  );
}
