import { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  alpha,
  Box,
  ButtonBase,
  Chip,
  Stack,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  AttachMoney,
  BadgeOutlined,
  Block,
  LockOutlined,
  MailOutline,
  PhoneOutlined,
  Public,
} from '@mui/icons-material';
import CustomChip from '../../../../components/customChip';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { CoroaDeAdmin } from '../../../../components/seloDePerfil/coroa';
import { UserAvatar } from '../../../../components/userAvatar';
import { Role } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { CORES } from '../../../../themes/cores';
import { User } from '../../../../types/user';
import { formatPhoneNumber } from '../../../../utils';
import { eventosEmAberto, permissoesDaPessoa, travadoAte } from '../utils';

const estiloDoChip = {
  maxWidth: '100%',
  fontSize: 12,
  '& .MuiChip-label': { px: 1 },
  '& .MuiChip-icon': { fontSize: 14, ml: 1, mr: -0.5, color: 'inherit' },
} as const;

/** O texto que um clique copia */
function Copiavel({
  children,
  icone,
  forte = false,
}: {
  children?: string | null;
  icone?: ReactNode;
  forte?: boolean;
}) {
  if (!children) return null;

  return (
    <Tooltip title="Clique para copiar">
      <ButtonBase
        onClick={() => {
          navigator.clipboard.writeText(children);
          toast.success('Conteúdo copiado para a área de transferência!');
        }}
        sx={{
          justifyContent: 'flex-start',
          gap: 0.5,
          maxWidth: '100%',
          minHeight: { xs: 24, lg: 20 },
          borderRadius: 1,
          fontFamily: 'inherit',
          fontSize: forte ? 14 : 13,
          fontWeight: forte ? 600 : 400,
          lineHeight: '20px',
          fontVariantNumeric: 'tabular-nums',
          cursor: 'copy',
          '& svg': { flexShrink: 0, fontSize: 14, color: 'text.secondary' },
          '&:hover > span': {
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          },
        }}
      >
        {icone}
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {children}
        </Box>
      </ButtonBase>
    </Tooltip>
  );
}

/** O rosto; com foto, o clique a abre grande */
function RostoDoUsuario({ user }: { user: User }) {
  const { palette } = useTheme();
  const [aberta, setAberta] = useState(false);

  const rosto = (
    <UserAvatar
      name={user.fullName}
      photoUrl={user.profilePhotoUrl}
      sx={{
        flexShrink: 0,
        width: 32,
        height: 32,
        fontSize: 12,
        '&.MuiAvatar-colorDefault': {
          color: 'text.primary',
          backgroundColor: `color-mix(in srgb, ${palette.secondary.main} 18%, ${palette.background.paper})`,
        },
        boxShadow: `0 0 0 2px ${palette.background.paper}, 0 0 0 3px ${alpha(palette.secondary.main, 0.55)}`,
      }}
    />
  );
  if (!user.profilePhotoUrl) return rosto;

  return (
    <>
      <ButtonBase
        aria-label={`Ver a foto de ${user.fullName}`}
        onClick={() => setAberta(true)}
        sx={{
          flexShrink: 0,
          borderRadius: '50%',
          '&::after': { content: '""', position: 'absolute', inset: -6 },
        }}
      >
        {rosto}
      </ButtonBase>
      <ResponsiveModal
        open={aberta}
        onClose={() => setAberta(false)}
        title={user.fullName}
        maxWidth="xs"
      >
        <Box
          component="img"
          src={user.profilePhotoUrl}
          alt={`Foto de ${user.fullName}`}
          sx={{
            display: 'block',
            width: '100%',
            aspectRatio: '1',
            objectFit: 'cover',
            borderRadius: 3,
          }}
        />
      </ResponsiveModal>
    </>
  );
}

function NomeDoUsuario({ user }: { user: User }) {
  return (
    <>
      <Copiavel forte>{user.fullName}</Copiavel>
      {user.badgeName && (
        <Stack
          direction="row"
          alignItems="center"
          gap={0.5}
          sx={{
            fontSize: 12,
            lineHeight: 1.35,
            color: 'text.secondary',
            '& svg': { fontSize: 14 },
          }}
        >
          <BadgeOutlined titleAccess="Nome do crachá" />
          {user.badgeName}
        </Stack>
      )}
    </>
  );
}

/** Conta bloqueada e login travado: só o super admin recebe do servidor */
function AvisosDaConta({ user }: { user: User }) {
  const { palette } = useTheme();
  const travado = travadoAte(user);

  const avisos = [
    user.block && {
      texto: 'Bloqueada',
      dica: `Motivo: ${user.block.reason}`,
      cor: palette.error.main,
      Icone: Block,
    },
    user.loginExigeRedefinicao && {
      texto: 'Login travado · redefinir senha',
      dica: 'Errou a senha 9 vezes: só entra redefinindo a senha',
      cor: palette.warning.main,
      Icone: LockOutlined,
    },
    travado && {
      texto: `Login travado · ${Math.ceil((travado.getTime() - Date.now()) / 60000)} min`,
      dica: `Senha errada demais. Libera às ${travado.toLocaleTimeString(
        'pt-BR',
        { hour: '2-digit', minute: '2-digit' }
      )}`,
      cor: palette.warning.main,
      Icone: LockOutlined,
    },
  ].filter((aviso) => !!aviso);

  if (!avisos.length) return null;

  return (
    <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ maxWidth: '100%' }}>
      {avisos.map(
        (aviso) =>
          aviso && (
            <Tooltip key={aviso.texto} title={aviso.dica}>
              <CustomChip
                size="small"
                tabIndex={0}
                label={aviso.texto}
                icon={<aviso.Icone />}
                customColor={aviso.cor}
                sx={estiloDoChip}
              />
            </Tooltip>
          )
      )}
    </Stack>
  );
}

function ContatoDoUsuario({ user }: { user: User }) {
  return (
    <Stack alignItems="flex-start" sx={{ minWidth: 0, maxWidth: '100%' }}>
      <Copiavel icone={<PhoneOutlined />}>
        {user.cellphone && formatPhoneNumber(user.cellphone)}
      </Copiavel>
      <Copiavel icone={<MailOutline />}>{user.email}</Copiavel>
    </Stack>
  );
}

function EventosDoUsuario({ user }: { user: User }) {
  const { palette } = useTheme();
  const navigate = useNavigate();

  return (
    <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ minWidth: 0 }}>
      {eventosEmAberto(user).map((evento) => (
        <Chip
          key={evento.id}
          size="small"
          variant="outlined"
          label={evento.name}
          title={`Abrir os inscritos de ${evento.name}`}
          onClick={() =>
            navigate(`/admin/eventos/${evento.id}/detalhes/usuarios`)
          }
          sx={{
            ...estiloDoChip,
            minHeight: { xs: 32, lg: 24 },
            fontWeight: 500,
            color: 'success.main',
            borderColor: alpha(palette.success.main, 0.38),
            backgroundColor: alpha(palette.success.main, 0.09),
            '&&:hover': { backgroundColor: alpha(palette.success.main, 0.2) },
          }}
        />
      ))}
    </Stack>
  );
}

function PermissoesDoUsuario({ user }: { user: User }) {
  const { palette } = useTheme();
  const { isSuperAdmin } = useRole();
  const escuro = palette.mode === 'dark';

  const cara: Record<number, { cor: string; icone?: JSX.Element }> = {
    [Role.SUPER_ADMIN]: {
      // o laranja da marca, no tom que se lê sobre o fundo dele
      cor: escuro ? '#FDAA8D' : '#A33D1E',
      icone: <Public />,
    },
    // o admin é roxo em todo o sistema, e não a cor deste módulo
    [Role.ADMIN]: {
      cor: CORES[escuro ? 'escuro' : 'claro'].destaque,
      icone: <CoroaDeAdmin />,
    },
    [Role.TESOURARIA]: { cor: palette.success.main, icone: <AttachMoney /> },
  };

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      gap={0.5}
      sx={{ width: '100%', minWidth: 0 }}
    >
      {permissoesDaPessoa(user, isSuperAdmin).map(({ role, texto, dica }) => (
        <Tooltip key={texto} title={dica}>
          <CustomChip
            size="small"
            tabIndex={0}
            label={texto}
            icon={cara[role]?.icone}
            customColor={cara[role]?.cor ?? palette.text.secondary}
            sx={{
              ...estiloDoChip,
              ...(role === Role.DEV && {
                color: 'background.paper',
                backgroundColor: 'text.primary',
              }),
            }}
          />
        </Tooltip>
      ))}
    </Stack>
  );
}

export {
  AvisosDaConta,
  ContatoDoUsuario,
  Copiavel,
  EventosDoUsuario,
  NomeDoUsuario,
  PermissoesDoUsuario,
  RostoDoUsuario,
};
