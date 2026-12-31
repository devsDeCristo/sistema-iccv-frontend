import { ReactNode } from 'react';
import { alpha, Box, ButtonBase, Stack, Theme, Tooltip } from '@mui/material';
import {
  GppGoodOutlined,
  GppMaybeOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import CustomChip from '../../../../components/customChip';
import { UserAvatar } from '../../../../components/userAvatar';
import { CORES } from '../../../../themes/cores';
import { tempoRelativo } from '../../../../utils';
import { AlertaResumido, PessoaComSessao, Sessao } from '../api';
import { contarAbas, MONO, nomeDoAparelho } from '../utils';
import { Aparelho, doCabo, estadoDaSessao } from './cabos';
import { pior, useCorDoNivel } from './nivel';

const emLinhas = { tooltip: { sx: { whiteSpace: 'pre-line' } } };

/** O roxo da plataforma, e não a cor do módulo: marca o que é de quem vê */
export const roxo = ({ palette }: Theme) =>
  CORES[palette.mode === 'dark' ? 'escuro' : 'claro'].destaque;

/** O texto na cor do estado: verde online, roxo a sua, cinza parada */
export const corDaSessao = (sessao: Sessao) => (theme: Theme) =>
  sessao.minha
    ? roxo(theme)
    : sessao.online
      ? theme.palette.success.main
      : theme.palette.text.secondary;

export const Voce = ({ children = 'Você' }: { children?: ReactNode }) => (
  <Box
    component="span"
    sx={{
      flexShrink: 0,
      px: 0.75,
      borderRadius: '6px',
      fontSize: 12,
      lineHeight: '18px',
      fontWeight: 600,
      color: 'background.paper',
      backgroundColor: roxo,
    }}
  >
    {children}
  </Box>
);

/** Online: um anel verde ao redor da foto */
export const Rosto = ({
  pessoa,
  tamanho = 34,
}: {
  pessoa: { name: string; photoUrl: string | null; online?: boolean };
  tamanho?: number;
}) => (
  <UserAvatar
    name={pessoa.name}
    photoUrl={pessoa.photoUrl}
    disablePreview
    sx={({ palette }) => ({
      flexShrink: 0,
      width: tamanho,
      height: tamanho,
      fontSize: tamanho > 40 ? 18 : 12,
      boxShadow: `0 0 0 2px ${palette.background.paper}, ${
        pessoa.online
          ? `0 0 0 4px ${palette.success.main}`
          : `0 0 0 3px ${alpha(palette.secondary.main, 0.4)}`
      }`,
    })}
  />
);

export const Pessoa = ({
  pessoa,
  onAbrir,
}: {
  pessoa: PessoaComSessao;
  onAbrir: () => void;
}) => (
  <Stack direction="row" alignItems="center" gap={1.5} sx={{ minWidth: 0 }}>
    <Rosto pessoa={pessoa} />
    <Box sx={{ minWidth: 0 }}>
      <ButtonBase
        onClick={(evento) => {
          evento.stopPropagation();
          onAbrir();
        }}
        aria-label={`Ver as sessões de ${pessoa.name}`}
        sx={{
          display: 'block',
          maxWidth: '100%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          borderRadius: 1,
          fontSize: 14,
          fontWeight: 600,
          lineHeight: '20px',
          textAlign: 'left',
          '&:hover': { textDecoration: 'underline', textUnderlineOffset: 3 },
        }}
      >
        {pessoa.name}
      </ButtonBase>
      <Stack
        direction="row"
        alignItems="center"
        gap={0.75}
        sx={{ fontSize: 12, lineHeight: 1.35, color: 'text.secondary' }}
      >
        {pessoa.sessoes.some((sessao) => sessao.minha) && <Voce />}
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            ...(pessoa.online && { color: 'success.main', fontWeight: 500 }),
          }}
        >
          {pessoa.online
            ? `Online · ${
                pessoa.sessoes.some(({ abas }) => abas.length)
                  ? contarAbas(
                      pessoa.sessoes.reduce((n, { abas }) => n + abas.length, 0)
                    )
                  : 'no app'
              }`
            : pessoa.ultimoAcesso
              ? `Visto ${tempoRelativo(pessoa.ultimoAcesso)}`
              : '—'}
          {pessoa.bloqueada && ' · conta bloqueada'}
        </Box>
      </Stack>
    </Box>
  </Stack>
);

const ondeEsta = (sessao: Sessao) =>
  sessao.online
    ? (sessao.abas[0]?.pagina ??
      (sessao.abas.length ? 'tela não informada' : 'no app'))
    : `inativa · uso ${tempoRelativo(sessao.lastSeenAt)}`;

/** O aparelho e o que ele está fazendo agora */
export const TextoDoAparelho = ({ sessao }: { sessao: Sessao }) => (
  <Box
    sx={{
      minWidth: 0,
      fontSize: 12,
      lineHeight: 1.4,
      '& > div': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
    }}
  >
    <div>
      <strong>
        {sessao.dispositivo.navegador ?? sessao.dispositivo.resumo ?? '?'}
      </strong>
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {' '}
        · {sessao.dispositivo.sistema ?? '?'}
      </Box>
    </div>
    <Stack direction="row" gap={0.75} sx={{ color: corDaSessao(sessao) }}>
      <Box
        component="span"
        sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
      >
        {ondeEsta(sessao)}
      </Box>
      {sessao.abas.length > 1 && <b>+{sessao.abas.length - 1}</b>}
    </Stack>
  </Box>
);

/** O pedaço de cabo que chega pela esquerda */
const cabo = {
  content: '""',
  position: 'absolute',
  right: '100%',
  top: '50%',
  width: 26,
  height: 4,
  mt: '-2px',
  backgroundColor: 'var(--cabo)',
};
const naLinha = {
  position: 'relative',
  flexShrink: 0,
  height: 44,
  ml: 2.25,
  borderRadius: 2.5,
  '&::before': cabo,
  '&:first-of-type::before': { ...cabo, width: 20 },
};

/** Uma sessão na tabela, ligada na anterior pelo cabo */
export function AparelhoNaLinha({
  sessao,
  numero,
}: {
  sessao: Sessao;
  numero: number;
}) {
  const dica = [
    `Sessão ${numero} · ${nomeDoAparelho(sessao)} · ${sessao.lastIp ?? '—'}${sessao.minha ? ' · esta sessão' : ''}`,
    `Login ${tempoRelativo(sessao.createdAt)}`,
    ...(!sessao.online
      ? [`Inativa · último uso ${tempoRelativo(sessao.lastSeenAt)}`]
      : sessao.abas.length
        ? sessao.abas.map((aba) => `• ${aba.pagina ?? 'tela não informada'}`)
        : ['Usando o app agora']),
  ].join('\n');

  return (
    <Tooltip title={dica} componentsProps={emLinhas}>
      <Box
        sx={[
          doCabo(estadoDaSessao(sessao)),
          naLinha,
          {
            flexBasis: 'min(290px, calc((100% - 110px) / 2))',
            display: 'grid',
            gridTemplateColumns: '32px minmax(0, 1fr)',
            gap: 1,
            alignItems: 'center',
            px: 1,
            border:
              '1px solid color-mix(in srgb, var(--cabo) 45%, transparent)',
            backgroundColor: 'color-mix(in srgb, var(--cabo) 8%, transparent)',
          },
        ]}
      >
        <Box
          component="span"
          sx={({ palette }) => ({
            position: 'absolute',
            left: -8,
            top: -7,
            minWidth: 16,
            borderRadius: 2,
            fontSize: 12,
            lineHeight: '16px',
            fontWeight: 700,
            textAlign: 'center',
            color: 'background.paper',
            backgroundColor: corDaSessao(sessao),
            boxShadow: `0 0 0 2px ${palette.background.paper}`,
          })}
        >
          {numero}
        </Box>
        <Aparelho tipo={sessao.dispositivo.tipo} width={32} />
        <TextoDoAparelho sessao={sessao} />
      </Box>
    </Tooltip>
  );
}

/** As sessões que não couberam na linha */
export const MaisSessoes = ({
  ocultas,
}: {
  ocultas: { sessao: Sessao; numero: number }[];
}) => (
  <Tooltip
    componentsProps={emLinhas}
    title={ocultas
      .map(
        ({ sessao, numero }) =>
          `Sessão ${numero} · ${nomeDoAparelho(sessao)} · ${sessao.lastIp ?? '?'} · ${
            sessao.online ? 'online' : `uso ${tempoRelativo(sessao.lastSeenAt)}`
          }`
      )
      .join('\n')}
  >
    <Box
      sx={[
        doCabo('solto'),
        naLinha,
        {
          flexBasis: 56,
          display: 'grid',
          placeContent: 'center',
          justifyItems: 'center',
          border: '1px dashed',
          borderColor: 'border',
          fontSize: 12,
          lineHeight: 1.25,
          color: 'text.secondary',
          '& b': { color: 'text.primary' },
        },
      ]}
    >
      <b>+{ocultas.length}</b>
      {ocultas.length === 1 ? 'sessão' : 'sessões'}
    </Box>
  </Tooltip>
);

/** O IP de agora; avisa se mudou desde o login e quantos a sessão já usou */
export function IpDaSessao({
  sessao,
  numero,
}: {
  sessao: Sessao;
  numero?: number;
}) {
  const mudou = !!sessao.ip && !!sessao.lastIp && sessao.ip !== sessao.lastIp;
  const dica = [
    ...(numero ? [`Sessão ${numero}`] : []),
    nomeDoAparelho(sessao),
    ...(sessao.minha ? ['esta sessão'] : []),
    ...(sessao.ips.length > 1 ? [`IPs usados: ${sessao.ips.join(', ')}`] : []),
    ...(mudou ? [`login foi de ${sessao.ip}`] : []),
  ].join(' · ');

  return (
    <Tooltip title={dica}>
      <Stack
        direction="row"
        alignItems="center"
        gap={0.75}
        sx={{
          width: 'max-content',
          maxWidth: '100%',
          fontFamily: MONO,
          fontSize: 12,
          lineHeight: '20px',
          color: sessao.minha ? roxo : 'inherit',
        }}
      >
        {numero && (
          <Box
            component="span"
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 18,
              height: 18,
              borderRadius: '50%',
              fontFamily: 'fontFamily',
              fontWeight: 700,
              color: corDaSessao(sessao),
              backgroundColor:
                'color-mix(in srgb, currentColor 15%, transparent)',
            }}
          >
            {numero}
          </Box>
        )}
        {sessao.lastIp ?? '—'}
        {mudou && (
          <WarningAmberRounded sx={{ fontSize: 14, color: 'warning.main' }} />
        )}
        {numero && sessao.ips.length > 1 && (
          <Box
            component="span"
            sx={{
              px: 0.625,
              border: '1px solid',
              borderColor: 'border',
              borderRadius: '6px',
              fontFamily: 'fontFamily',
              lineHeight: '16px',
              whiteSpace: 'nowrap',
              color: 'text.secondary',
            }}
          >
            +{sessao.ips.length - 1} IP
          </Box>
        )}
      </Stack>
    </Tooltip>
  );
}

/** Normal, ou quantos alertas, na cor do mais grave */
export function Seguranca({ alertas }: { alertas: AlertaResumido[] }) {
  const cor = useCorDoNivel();
  const nivel = pior(alertas);

  return (
    <Tooltip
      title={alertas.map((alerta) => `• ${alerta.titulo}`).join('\n')}
      componentsProps={emLinhas}
    >
      <Box
        component={CustomChip}
        size="small"
        icon={nivel ? <GppMaybeOutlined /> : <GppGoodOutlined />}
        label={
          !nivel
            ? 'Normal'
            : alertas.length === 1
              ? '1 alerta'
              : `${alertas.length} alertas`
        }
        customColor={nivel ? cor[nivel] : '#1B8468'}
        sx={{
          fontSize: 12,
          ...(!nivel && { color: 'success.main' }),
          '& .MuiChip-icon': { fontSize: 16, color: 'inherit' },
        }}
      />
    </Tooltip>
  );
}
