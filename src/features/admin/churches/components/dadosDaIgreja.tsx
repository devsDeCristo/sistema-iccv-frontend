import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Stack, SxProps, Theme, Tooltip } from '@mui/material';
import { WorkspacePremiumOutlined } from '@mui/icons-material';
import {
  CHAVE_DO_MODULO,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { ROTULO_DO_MODULO } from '../../../../constants/modulos';
import { Church } from '../api/getChurches';
import { CHURCH_STATUS_LABELS, CHURCH_STATUS_OPTIONS } from '../constants';
import { corDaSituacao } from '../fachada';

/** Quantos ícones de módulo cabem na linha; o resto vira "+N" */
const MODULOS_A_VISTA = 3;

/** O nome abre o painel da igreja */
export function NomeDaIgreja({
  igreja,
  sx,
}: {
  igreja: Church;
  sx?: SxProps<Theme>;
}) {
  return (
    <Link
      component={RouterLink}
      to={`/admin/igrejas/${igreja.id}`}
      underline="none"
      title={igreja.name}
      aria-label={`Abrir painel de ${igreja.name}`}
      sx={[
        {
          color: 'text.primary',
          fontWeight: 600,
          '&:hover': { color: 'primary.main' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {igreja.name}
    </Link>
  );
}

export function SituacaoDaIgreja({
  igreja,
  sx,
}: {
  igreja: Church;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      component="span"
      title={
        CHURCH_STATUS_OPTIONS.find(({ value }) => value === igreja.status)
          ?.ajuda
      }
      sx={[
        (theme) => {
          const cor = corDaSituacao(theme, igreja.status);
          const { paper } = theme.palette.background;

          return {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            height: 24,
            px: 1,
            borderRadius: 3,
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            color: `color-mix(in srgb, ${cor} 84%, ${theme.palette.text.primary})`,
            // cheio, e não transparente: no card ele fica por cima da cena
            backgroundColor: `color-mix(in srgb, ${cor} 14%, ${paper})`,
            '&::before': {
              content: '""',
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: cor,
            },
          };
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {CHURCH_STATUS_LABELS[igreja.status] ?? '—'}
    </Box>
  );
}

/** O nome do plano e os módulos que ele libera; a lista inteira fica na dica */
export function PlanoDaIgreja({
  igreja: { plan },
  prefixo = '',
}: {
  igreja: Church;
  prefixo?: string;
}) {
  const modulos = plan?.modules ?? [];
  const aVista =
    modulos.length > MODULOS_A_VISTA
      ? modulos.slice(0, MODULOS_A_VISTA - 1)
      : modulos;

  return (
    <Tooltip
      placement="bottom-start"
      title={
        plan
          ? modulos.map((modulo) => ROTULO_DO_MODULO[modulo]).join(', ') ||
            'Nenhum módulo'
          : 'Sem plano, a igreja não tem módulo nenhum'
      }
    >
      <Stack
        direction="row"
        alignItems="center"
        gap={1}
        tabIndex={0}
        sx={{
          width: '100%',
          minWidth: 0,
          fontSize: 13,
          lineHeight: '20px',
          borderRadius: 1,
          color: plan ? 'text.secondary' : 'chips.alert',
          fontWeight: plan ? 400 : 600,
        }}
      >
        <WorkspacePremiumOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {plan ? `${prefixo}${plan.name}` : 'Sem plano'}
        </Box>
        <Stack
          direction="row"
          gap="2px"
          aria-hidden
          sx={{
            flexShrink: 0,
            ml: 'auto',
            '& > *': {
              display: 'grid',
              placeItems: 'center',
              minWidth: 20,
              height: 20,
              borderRadius: 99,
            },
          }}
        >
          {aVista.map((modulo) => {
            const chave = CHAVE_DO_MODULO[modulo];
            const Icone = ICONE_DO_MODULO[chave];

            return (
              <Box
                key={modulo}
                sx={(theme) => ({
                  backgroundColor: `color-mix(in srgb, ${corDoModulo(theme, chave)} 16%, ${theme.palette.background.paper})`,
                  '& svg': { fontSize: 13 },
                })}
              >
                <Icone />
              </Box>
            );
          })}
          {modulos.length > aVista.length && (
            <Box
              sx={({ palette }) => ({
                px: '2px',
                fontSize: 12,
                lineHeight: 1,
                fontWeight: 600,
                color: 'text.primary',
                backgroundColor: `color-mix(in srgb, ${palette.text.secondary} 18%, ${palette.background.paper})`,
              })}
            >
              +{modulos.length - aVista.length}
            </Box>
          )}
        </Stack>
      </Stack>
    </Tooltip>
  );
}
