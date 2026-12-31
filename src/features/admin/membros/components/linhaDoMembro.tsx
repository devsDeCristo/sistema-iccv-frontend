import { alpha, Box, Checkbox, IconButton, Typography } from '@mui/material';
import { MoreVert } from '@mui/icons-material';
import dayjs from 'dayjs';
import { SeloDePerfil } from '../../../../components/seloDePerfil';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatCPF, formatPhoneNumber } from '../../../../utils';
import { Membro } from '../types';
import { colunasDosMembros, rostoNaCor } from './estilos';

interface LinhaDoMembroProps {
  membro: Membro;
  /** A cor da família dele */
  cor?: string;
  somenteLeitura: boolean;
  marcado: boolean;
  onMarcar: () => void;
  onMenu: (ancora: HTMLElement) => void;
}

/** Um membro: uma linha na tela grande, um cartão de duas linhas no celular */
function LinhaDoMembro({
  membro,
  cor,
  somenteLeitura,
  marcado,
  onMarcar,
  onMenu,
}: LinhaDoMembroProps) {
  const desde = membro.memberSince ? dayjs(membro.memberSince) : null;
  const telefone = formatPhoneNumber(membro.cellphone);

  return (
    <Box
      role="row"
      sx={{
        ...colunasDosMembros(somenteLeitura),
        minHeight: 54,
        py: { xs: 1, lg: 0.5 },
        borderTop: '1px solid var(--linha)',
        backgroundColor: (theme) =>
          marcado ? alpha(theme.palette.primary.main, 0.13) : undefined,
        '&:hover': {
          backgroundColor: (theme) =>
            alpha(
              marcado
                ? theme.palette.primary.main
                : cor || theme.palette.border,
              marcado ? 0.16 : 0.09
            ),
        },
        '& .apoio': {
          fontSize: 13,
          lineHeight: 1.35,
          color: 'text.secondary',
        },
      }}
    >
      {!somenteLeitura && (
        <Box sx={{ gridArea: 'marca', alignSelf: 'start', my: 'auto' }}>
          <Checkbox
            checked={marcado}
            onChange={onMarcar}
            inputProps={{ 'aria-label': `Marcar ${membro.fullName}` }}
            sx={{ ml: -0.75, p: { xs: 1.25, lg: 0.75 } }}
          />
        </Box>
      )}

      <Box
        role="cell"
        sx={{
          gridArea: 'pessoa',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          minWidth: 0,
        }}
      >
        <UserAvatar
          name={membro.fullName}
          photoUrl={membro.profilePhotoUrl}
          sx={rostoNaCor(cor)}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={membro.fullName}
            sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}
          >
            {membro.fullName}
          </Typography>
          <Typography className="apoio" noWrap>
            {formatCPF(membro.cpf)}
          </Typography>
          {/* no celular o contato não tem coluna: vai embaixo do CPF. O e-mail,
              só para quem não tem o menu que abre o cadastro */}
          <Box sx={{ display: { lg: 'none' } }}>
            <Typography className="apoio" noWrap>
              {telefone}
            </Typography>
            {somenteLeitura && (
              <Typography className="apoio" noWrap>
                {membro.email}
              </Typography>
            )}
          </Box>
        </Box>
      </Box>

      <Box
        role="cell"
        sx={{
          gridArea: 'contato',
          display: { xs: 'none', lg: 'block' },
          minWidth: 0,
        }}
      >
        <Typography sx={{ fontSize: 14, lineHeight: 1.35 }}>
          {telefone}
        </Typography>
        <Typography className="apoio" noWrap title={membro.email}>
          {membro.email}
        </Typography>
      </Box>

      <Box
        role="cell"
        sx={{
          gridArea: 'perfil',
          // no celular, embaixo do nome e não do rosto
          pl: { xs: 6, lg: 0 },
          pt: { xs: membro.perfil ? 0.5 : 0, lg: 0 },
        }}
      >
        {membro.perfil && <SeloDePerfil perfil={membro.perfil} />}
      </Box>

      <Box
        role="cell"
        sx={{
          gridArea: 'desde',
          fontSize: { xs: 13, lg: 14 },
          color: 'text.secondary',
          textAlign: { xs: 'right', lg: 'left' },
        }}
      >
        {desde ? (
          <>
            <Box component="span" sx={{ display: { lg: 'none' } }}>
              Desde {desde.format('YYYY')}
            </Box>
            <Box
              component="span"
              sx={{ display: { xs: 'none', lg: 'inline' } }}
            >
              {desde.format('DD/MM/YYYY')}
            </Box>
          </>
        ) : (
          '—'
        )}
      </Box>

      {!somenteLeitura && (
        <Box role="cell" sx={{ gridArea: 'acoes', textAlign: 'right' }}>
          <IconButton
            aria-label={`Ações de ${membro.fullName}`}
            aria-haspopup="menu"
            onClick={(evento) => onMenu(evento.currentTarget)}
            sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
          >
            <MoreVert sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>
      )}
    </Box>
  );
}

export { LinhaDoMembro };
