import { Box, Button, Typography } from '@mui/material';
import {
  BedOutlined,
  ErrorOutline,
  PhotoCameraOutlined,
} from '@mui/icons-material';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { CheckinParticipant } from '../types';

interface BadgeDeliveredModalProps {
  /** Participante da última entrega; null mantém o modal fechado */
  participante: CheckinParticipant | null;
  /** Evento usa o módulo de quartos; sem ele não há quarto para mostrar */
  comQuartos?: boolean;
  onClose: () => void;
}

/** O crachá pendurado na fita, que balança ao chegar; papel nos dois temas */
function Cracha({ participante }: { participante: CheckinParticipant }) {
  const { fullName, badgeName, groups, profilePhotoUrl } = participante;
  return (
    <Box
      sx={{
        position: 'relative',
        display: 'grid',
        justifyItems: 'center',
        pt: 11.5,
        pb: 1,
        transformOrigin: '50% -60px',
        animation: 'balancaOCracha 2.4s cubic-bezier(.3, .6, .3, 1)',
        '@keyframes balancaOCracha': {
          '0%': { translate: '0 -340px' },
          '26%': { translate: '0 0', rotate: '7deg' },
          '44%': { rotate: '-5deg' },
          '62%': { rotate: '3deg' },
          '80%': { rotate: '-1.2deg' },
        },
        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
      }}
    >
      <Box
        component="svg"
        aria-hidden
        viewBox="0 0 140 130"
        sx={{
          position: 'absolute',
          top: -20,
          width: 140,
          height: 130,
          overflow: 'visible',
        }}
      >
        <path
          d="M-6-160 62 108M146-160 78 108"
          stroke="#6b3a8c"
          strokeWidth="13"
        />
        <path
          d="M-6-160 62 108M146-160 78 108"
          stroke="#edaa3b"
          strokeWidth="2.5"
          strokeDasharray="7 9"
        />
        <rect x="57" y="104" width="26" height="15" rx="4" fill="#8d8798" />
      </Box>
      <Box
        sx={{
          position: 'relative',
          width: 216,
          pt: 3,
          borderRadius: 4,
          overflow: 'hidden',
          textAlign: 'center',
          color: '#16131e',
          background:
            'linear-gradient(110deg, #8450b8, #c2567f 55%, #f26b4a) 0 0 / 100% 74px no-repeat #fff',
          boxShadow:
            '0 0 0 1px rgba(66, 40, 88, .12), 0 22px 40px -14px rgba(66, 40, 88, .5)',
          // o furo por onde passa a presilha
          '&::after': {
            content: '""',
            position: 'absolute',
            top: 9,
            left: 'calc(50% - 22px)',
            width: 44,
            height: 9,
            borderRadius: 2,
            backgroundColor: '#fff',
            boxShadow: 'inset 0 1px 3px rgba(20, 10, 30, .4)',
          },
        }}
      >
        <UserAvatar
          name={fullName}
          photoUrl={profilePhotoUrl}
          disablePreview
          sx={{
            width: 98,
            height: 98,
            mx: 'auto',
            fontSize: 30,
            color: '#16131e',
            backgroundColor: '#efe6fb',
            boxShadow: '0 0 0 5px #fff',
          }}
        />
        <Box sx={{ px: 2, pt: 1, pb: 1.5, overflowWrap: 'anywhere' }}>
          <Box
            component="strong"
            sx={{
              display: 'block',
              fontSize: 24,
              fontWeight: 700,
              lineHeight: 1.05,
            }}
          >
            {badgeName || fullName}
          </Box>
          {badgeName && (
            <Box sx={{ mt: 0.5, fontSize: 13, color: '#5c5563' }}>
              {fullName}
            </Box>
          )}
        </Box>
        {groups.length > 0 && (
          <Box
            sx={{
              p: 1,
              fontSize: 13,
              fontWeight: 600,
              color: '#4b1f5c',
              backgroundColor: '#f3edf9',
            }}
          >
            {groups.join(', ')}
          </Box>
        )}
      </Box>
    </Box>
  );
}

/**
 * Confirmação da entrega do crachá.
 *
 * O quarto é alocado no mesmo instante da entrega, e é uma informação que o
 * recepcionista precisa ler em voz alta para a pessoa que está no balcão.
 * Num toast isso passa batido: o modal segura a tela até alguém confirmar.
 */
function BadgeDeliveredModal({
  participante,
  comQuartos = true,
  onClose,
}: BadgeDeliveredModalProps) {
  return (
    <ResponsiveModal
      open={!!participante}
      onClose={onClose}
      title="Crachá entregue"
      maxWidth="xs"
      actions={
        // autoFocus para o balcão fechar com Enter e voltar a digitar
        <Button
          size="large"
          variant="contained"
          autoFocus
          onClick={onClose}
          sx={{ '&&': { flex: 1 } }}
        >
          OK
        </Button>
      }
    >
      {participante && (
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1.5, mt: -2 }}>
          <Cracha participante={participante} />
          {comQuartos &&
            (participante.bedroom ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1.5,
                  width: 1,
                  px: 2,
                  py: 1.5,
                  borderRadius: 3,
                  color: 'primary.main',
                  backgroundColor: ({ palette }) =>
                    `color-mix(in srgb, ${palette.primary.main} 11%, transparent)`,
                }}
              >
                <BedOutlined sx={{ fontSize: 34 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, lineHeight: 1.3 }}>
                    Hospedagem
                  </Typography>
                  {/* o nome do quarto é o que o operador fala em voz alta */}
                  <Typography
                    sx={{
                      fontSize: 24,
                      fontWeight: 600,
                      lineHeight: 1.15,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {participante.bedroom}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Box
                role="alert"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 2,
                  py: 1.5,
                  borderRadius: 3,
                  fontSize: 14,
                  color: 'warning.main',
                  backgroundColor: ({ palette }) =>
                    `color-mix(in srgb, ${palette.warning.main} 12%, transparent)`,
                }}
              >
                <ErrorOutline sx={{ fontSize: 28 }} />
                <span>
                  Não havia vaga automática para esta pessoa. Defina o quarto
                  manualmente na aba <strong>Quartos</strong> do evento.
                </span>
              </Box>
            ))}
          <Typography
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: 14,
              color: 'text.secondary',
            }}
          >
            <PhotoCameraOutlined sx={{ fontSize: 20 }} />
            Encaminhe ao posto de foto.
          </Typography>
        </Box>
      )}
    </ResponsiveModal>
  );
}

export { BadgeDeliveredModal };
