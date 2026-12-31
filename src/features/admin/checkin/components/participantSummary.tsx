import { Box, Typography } from '@mui/material';
import {
  BadgeOutlined,
  BedOutlined,
  GroupsOutlined,
} from '@mui/icons-material';
import { UserAvatar } from '../../../../components/userAvatar';
import { horaCurta } from '../constants';
import { CheckinParticipant } from '../types';
import { equipesEmTexto } from '../utils';

interface ParticipantSummaryProps {
  participant: CheckinParticipant;
  /** Foto recém-tirada, ainda não salva, para o inscrito já se ver nela */
  previewPhotoUrl?: string | null;
  fundo: string;
}

/** Mostra o CPF só com os dígitos do meio, o suficiente para conferência. */
function cpfParcial(cpf?: string | null) {
  const digitos = (cpf || '').replace(/\D/g, '');
  if (digitos.length !== 11) return cpf || '';

  return `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
}

/** Quem está sendo atendido, no alto do posto de foto */
function ParticipantSummary({
  participant,
  previewPhotoUrl,
  fundo,
}: ParticipantSummaryProps) {
  const {
    fullName,
    profilePhotoUrl,
    registrationNumber,
    cpf,
    groups,
    badgeName,
    bedroom,
    badgeDeliveredAt,
    badgeDeliveredBy,
  } = participant;
  const selos = [
    { Icone: BadgeOutlined, texto: badgeName, nome: 'Crachá' },
    { Icone: BedOutlined, texto: bedroom, nome: 'Quarto' },
    {
      Icone: GroupsOutlined,
      texto: equipesEmTexto(participant),
      nome: 'Equipe',
    },
  ].filter(({ texto }) => texto);

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        columnGap: 2,
        rowGap: 1,
        px: { xs: 1.5, sm: 2.5 },
        py: 2,
        background: fundo,
      }}
    >
      <UserAvatar
        name={fullName}
        photoUrl={previewPhotoUrl || profilePhotoUrl}
        sx={{
          gridRow: { sm: '1 / 3' },
          width: { xs: 88, sm: 112 },
          height: { xs: 88, sm: 112 },
          fontSize: 30,
          boxShadow: ({ palette }) => `0 0 0 5px ${palette.background.paper}`,
        }}
      />
      <Box sx={{ alignSelf: { xs: 'center', sm: 'end' }, minWidth: 0 }}>
        <Typography
          component="h2"
          sx={{
            fontSize: { xs: 20, sm: 24 },
            fontWeight: 600,
            lineHeight: 1.12,
            letterSpacing: '-.02em',
            overflowWrap: 'anywhere',
          }}
        >
          {fullName}
        </Typography>
        <Typography sx={{ mt: 0.5, fontSize: 14, color: 'text.secondary' }}>
          {[
            `nº ${registrationNumber}`,
            `CPF ${cpfParcial(cpf)}`,
            ...groups,
          ].join(', ')}
          .{/* rastro de quem fez o quê: resolve discussão de balcão na hora */}
          {badgeDeliveredAt &&
            ` Crachá entregue${badgeDeliveredBy ? ` por ${badgeDeliveredBy}` : ''} às ${horaCurta(badgeDeliveredAt)}.`}
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          gridColumn: { xs: '1 / -1', sm: 2 },
        }}
      >
        {selos.map(({ Icone, texto, nome }) => (
          <Box
            key={nome}
            title={nome}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              minHeight: 32,
              px: 1.25,
              borderRadius: 2,
              fontSize: 14,
              fontWeight: 500,
              backgroundColor: 'background.paper',
            }}
          >
            <Icone sx={{ fontSize: 18, color: 'primary.main' }} />
            {texto}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export { ParticipantSummary };
