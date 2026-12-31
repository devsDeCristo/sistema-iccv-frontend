import { ReactNode } from 'react';
import { Box, Paper, Tooltip, Typography, useTheme } from '@mui/material';
import {
  BedOutlined,
  CalendarMonthOutlined,
  DirectionsBusOutlined,
  GroupsOutlined,
  LocalMallOutlined,
  RoomOutlined,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import CustomChip from '../../../../../components/customChip';
import { IconeEventos } from '../../../../../components/iconeDoModulo';
import { ehCorHex } from '../../eventColors';
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from '../../constants';
import {
  DateAndLocalFormType,
  EventLogoFormType,
  EventType,
  GeneralInfoFormType,
  GroupRole,
  ModulesFormType,
} from '../../types';
import { formatCurrency } from '../../../../../utils';
import { CapaDoEvento } from '../../../../events/components/capaDoEvento';
import {
  furos,
  linhaDoPicote,
  sombraDoIngresso,
} from '../../../../events/components/ingresso';
import { formatarPeriodo } from '../../../../events/utils';
import { usePreviaArquivo } from '../uploadHelpers';

/** Quantos grupos cabem no ingresso; os outros viram "e mais N" */
const GRUPOS_A_VISTA = 3;

export interface EventoNoIngresso {
  tipo?: EventType;
  geral: GeneralInfoFormType;
  local: DateAndLocalFormType;
  modulos: ModulesFormType;
  imagens: EventLogoFormType;
  grupos: GroupRole[];
  temProdutos: boolean;
  igreja?: string;
}

/** O valor do grupo: um só, ou o maior dos que ele tem */
function valorDoGrupo({ roles }: GroupRole) {
  const precos = roles.map(({ price }) => price ?? 0);
  const maior = Math.max(...precos);
  if (!maior) return 'Grátis';
  return `${Math.min(...precos) < maior ? 'até ' : ''}${formatCurrency(maior)}`;
}

/** O ingresso do evento como está ficando, com o que já foi preenchido */
function PreviaDoIngresso({
  tipo,
  geral,
  local,
  modulos,
  imagens,
  grupos,
  temProdutos,
  igreja,
}: EventoNoIngresso) {
  const theme = useTheme();
  const { palette } = theme;
  const cor = ehCorHex(imagens.primaryColor)
    ? imagens.primaryColor
    : palette.primary.main;
  const capa = usePreviaArquivo(imagens.eventCover) || imagens.coverUrl;
  const logo = usePreviaArquivo(imagens.eventLogo) || imagens.logoUrl;
  const comValor = grupos.filter((g) => g.active !== false && g.roles?.length);
  const tem = [
    { nome: 'Quartos', Icone: BedOutlined, liga: modulos.moduleBedrooms },
    { nome: 'Equipes', Icone: GroupsOutlined, liga: modulos.moduleTeams },
    {
      nome: 'Transporte',
      Icone: DirectionsBusOutlined,
      liga: modulos.moduleTransport,
    },
    {
      nome: 'Certificado',
      Icone: WorkspacePremiumOutlined,
      liga: modulos.certificate.enabled,
    },
    { nome: 'Produtos', Icone: LocalMallOutlined, liga: temProdutos },
  ].filter(({ liga }) => liga);

  const linha = (icone: ReactNode, texto?: string | false, vazio?: string) => (
    <Typography
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        fontSize: 14,
        color: texto ? 'text.primary' : 'text.secondary',
        '& svg': { fontSize: 18, color: cor },
      }}
    >
      {icone}
      {texto || vazio}
    </Typography>
  );

  return (
    <Box
      sx={{
        position: 'relative',
        isolation: 'isolate',
        filter: sombraDoIngresso(theme),
        // a folha de trás, na cor do evento
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          borderRadius: '14px',
          backgroundColor: cor,
          rotate: '-1.6deg',
        },
      }}
    >
      <Paper
        sx={{
          boxShadow: 'none',
          borderRadius: '14px 14px 0 0',
          ...furos('baixo', 8),
        }}
      >
        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            placeItems: 'center',
            height: 124,
            overflow: 'hidden',
            borderRadius: '14px 14px 0 0',
            backgroundImage: `repeating-linear-gradient(135deg, color-mix(in srgb, ${cor} 20%, ${palette.background.paper}) 0 10px, color-mix(in srgb, ${cor} 9%, ${palette.background.paper}) 10px 20px)`,
          }}
        >
          {capa && <CapaDoEvento url={capa} cor={cor} />}
          {logo ? (
            <Box
              component="img"
              src={logo}
              alt=""
              sx={{
                position: 'relative',
                maxWidth: '70%',
                height: 80,
                objectFit: 'contain',
                filter: 'drop-shadow(0 3px 10px rgba(0, 0, 0, .5))',
              }}
            />
          ) : (
            !capa && <IconeEventos sx={{ fontSize: 64 }} />
          )}
          {tipo && (
            <Box
              component="span"
              sx={{
                position: 'absolute',
                left: 12,
                bottom: 8,
                px: 1,
                borderRadius: '6px',
                backgroundColor: 'rgba(16, 10, 28, .72)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {EVENT_TYPE_LABELS[tipo]}
            </Box>
          )}
        </Box>
        <Box sx={{ display: 'grid', gap: 1.5, p: 2, pb: 1.5 }}>
          <Box>
            <Typography
              sx={{
                mb: 0.5,
                fontSize: 16,
                fontWeight: 600,
                lineHeight: 1.3,
                overflowWrap: 'anywhere',
                color: geral.name?.trim() ? 'text.primary' : 'text.secondary',
              }}
            >
              {geral.name?.trim() || 'Nome do evento'}
            </Typography>
            {linha(
              <CalendarMonthOutlined />,
              local.startDate &&
                formatarPeriodo(local.startDate, local.endDate, {
                  comAno: true,
                }).replace(/ · .*/, ''),
              'Quando'
            )}
            {linha(<RoomOutlined />, local.localName, 'Onde')}
          </Box>
          {comValor.length ? (
            <Box
              component="ul"
              sx={{ display: 'grid', gap: 0.5, m: 0, p: 0, listStyle: 'none' }}
            >
              {comValor.slice(0, GRUPOS_A_VISTA).map((grupo, i) => (
                <Box
                  component="li"
                  key={grupo.id ?? i}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 1.25,
                    fontSize: 14,
                    fontWeight: 400,
                    color: 'text.secondary',
                    '& span': { overflow: 'hidden', textOverflow: 'ellipsis' },
                    whiteSpace: 'nowrap',
                    '& b': { fontWeight: 600, color: 'text.primary' },
                  }}
                >
                  <span>{grupo.name || `Grupo ${i + 1}`}</span>
                  <b>{valorDoGrupo(grupo)}</b>
                </Box>
              ))}
              {comValor.length > GRUPOS_A_VISTA && (
                <Typography
                  component="li"
                  sx={{ fontSize: 14, color: 'text.secondary' }}
                >
                  e mais {comValor.length - GRUPOS_A_VISTA}{' '}
                  {comValor.length - GRUPOS_A_VISTA === 1 ? 'grupo' : 'grupos'}
                </Typography>
              )}
            </Box>
          ) : (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              Grupos e valores entram aqui
            </Typography>
          )}
          {tem.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1.5, color: 'text.secondary' }}>
              {tem.map(({ nome, Icone }) => (
                <Tooltip key={nome} title={nome}>
                  <Icone titleAccess={nome} sx={{ fontSize: 20 }} />
                </Tooltip>
              ))}
            </Box>
          )}
        </Box>
      </Paper>
      <Paper
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          minHeight: 56,
          px: 2,
          boxShadow: 'none',
          borderTop: linhaDoPicote(theme),
          borderRadius: '0 0 14px 14px',
          ...furos('cima', 8),
        }}
      >
        <CustomChip
          size="small"
          label={EVENT_STATUS_LABELS[geral.status]}
          customColor={
            {
              ACTIVE: palette.success.main,
              TEST: palette.warning.main,
              INACTIVE: palette.text.secondary,
            }[geral.status]
          }
        />
        <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
          {igreja}
        </Typography>
      </Paper>
    </Box>
  );
}

export { PreviaDoIngresso };
