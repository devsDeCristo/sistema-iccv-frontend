import { useState } from 'react';
import {
  Box,
  Collapse,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import CustomChip from '../../../../components/customChip';
import { SimboloCarregando } from '../../../../components/loading';
import { formatDateTime } from '../../../../utils';
import { DadosDoAparelho } from '../../logs/components/dadosDoAparelho';
import { FIM_DA_SESSAO } from '../../logs/constants';
import {
  HistoricoDaSessao as Historico,
  useGetHistoricoDaSessao,
} from '../api';
import { Aparelho, naCor, Plugue, Tomada } from './cabos';
import { Etiquetas, METODO, NomeDoAparelho } from './cartaoDaSessao';
import { Rosto } from './celulas';
import { JanelaLateral } from './janelaLateral';
import { COR_DO_EVENTO, EventosPorDia, hora } from './linhaDoTempo';

const VERDE = '#0FA58A';

const duracao = (de: string, ate: string) => {
  const minutos = Math.max(
    0,
    Math.round((new Date(ate).getTime() - new Date(de).getTime()) / 60000)
  );
  const horas = Math.floor(minutos / 60);
  if (horas >= 24) return `${Math.floor(horas / 24)} d ${horas % 24} h`;
  return [
    horas && `${horas} h`,
    (minutos % 60 || !horas) && `${minutos % 60} min`,
  ]
    .filter(Boolean)
    .join(' ');
};

const Ponta = ({ rotulo, em }: { rotulo: string; em: string }) => (
  <Box
    sx={{
      fontSize: 12,
      lineHeight: 1.4,
      '&:last-of-type': { textAlign: 'right' },
    }}
  >
    <Box component="span" sx={{ color: 'text.secondary' }}>
      {rotulo}
    </Box>
    <Typography
      sx={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
    >
      {formatDateTime(em)}
    </Typography>
  </Box>
);

/** O cabo da sessão, de quando ligou até quando soltou, com um nó por acontecimento */
function CaboDaSessao({ sessao }: { sessao: Historico }) {
  const inicio = new Date(sessao.createdAt).getTime();
  const fim = sessao.endedAt ?? sessao.expiresAt;
  // na que ainda vale, o cabo vai só até agora
  const ate = sessao.estado === 'ativa' ? new Date().toISOString() : fim;
  const total = Math.max(1, new Date(ate).getTime() - inicio);

  const irPara = (id: string) => {
    const alvo = document.getElementById(`evento-${id}`);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    alvo?.scrollIntoView({
      block: 'center',
      behavior: calmo ? 'auto' : 'smooth',
    });
    alvo?.animate(
      [{ backgroundColor: `${VERDE}44` }, { backgroundColor: 'transparent' }],
      1500
    );
  };

  return (
    <Box
      sx={({ palette }) => ({
        ...naCor(VERDE),
        p: { xs: 1.5, sm: '12px 16px 16px' },
        border: 1,
        borderColor: 'divider',
        borderRadius: 3.5,
        background: `linear-gradient(100deg, color-mix(in srgb, ${VERDE} 20%, ${palette.background.paper}), color-mix(in srgb, ${VERDE} 5%, ${palette.background.paper}) 70%)`,
      })}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Ponta rotulo="Entrou" em={sessao.createdAt} />
        <Box
          sx={{
            px: 1.25,
            borderRadius: 99,
            fontSize: 13,
            fontWeight: 600,
            lineHeight: '24px',
            backgroundColor: `color-mix(in srgb, ${VERDE} 20%, transparent)`,
          }}
        >
          {duracao(sessao.createdAt, ate)}
        </Box>
        <Ponta
          rotulo={
            sessao.endedAt
              ? 'Terminou'
              : sessao.estado === 'expirada'
                ? 'Venceu'
                : 'Vence'
          }
          em={fim}
        />
      </Box>
      <Stack direction="row" alignItems="center" sx={{ mt: 1.5 }}>
        <Tomada style={{ flexShrink: 0 }} />
        <Box
          sx={{ position: 'relative', flex: 1, height: 40, ml: 0.75, mr: 2.75 }}
        >
          <Box
            sx={{
              position: 'absolute',
              left: -14,
              right: -24,
              top: 17,
              height: 6,
              backgroundColor: 'var(--cabo)',
            }}
          />
          {sessao.eventos.map((evento) => {
            const parte = (new Date(evento.em).getTime() - inicio) / total;
            const dica = `${hora(evento.em)} · ${evento.titulo}`;
            return (
              <Tooltip key={evento.id} title={dica}>
                <Box
                  component="button"
                  type="button"
                  aria-label={dica}
                  onClick={() => irPara(evento.id)}
                  color={COR_DO_EVENTO[evento.tipo]}
                  sx={({ palette }) => ({
                    position: 'absolute',
                    left: `${Math.min(1, Math.max(0, parte)) * 100}%`,
                    top: 4,
                    width: 24,
                    height: 32,
                    ml: '-12px',
                    p: 0,
                    border: 0,
                    background: 'none',
                    cursor: 'pointer',
                    // no celular os nós ficam perto demais para o dedo: só mostram
                    pointerEvents: { xs: 'none', sm: 'auto' },
                    '&::before': {
                      content: '""',
                      display: 'block',
                      width: 14,
                      height: 14,
                      mx: 'auto',
                      border: `3px solid ${palette.background.paper}`,
                      borderRadius: '50%',
                      backgroundColor: 'currentColor',
                      boxShadow: '0 0 0 2px currentColor',
                      transition: 'scale .2s',
                    },
                    '&:is(:hover, :focus-visible)': { zIndex: 1 },
                    '&:is(:hover, :focus-visible)::before': { scale: '1.35' },
                  })}
                />
              </Tooltip>
            );
          })}
        </Box>
        <Plugue
          width={44}
          height={20}
          style={{
            flexShrink: 0,
            // acabou: o plugue para antes da tomada
            marginRight: sessao.estado === 'ativa' ? -6 : 16,
          }}
        />
        <Tomada style={{ flexShrink: 0 }} />
      </Stack>
    </Box>
  );
}

/**
 * O histórico de uma sessão, aberto pela coluna Sessão de Logins e Atividades:
 * o aparelho, como entrou e como terminou, e o que aconteceu nela (telas
 * abertas e ações), do fim para o começo.
 */
function HistoricoDaSessao({
  sessaoId,
  onClose,
  onAbrirAtividade,
}: {
  sessaoId: string | null;
  onClose: () => void;
  onAbrirAtividade: (chave: string) => void;
}) {
  const { palette } = useTheme();
  const [aberto, setAberto] = useState(false);
  const { data } = useGetHistoricoDaSessao(sessaoId);
  const sessao = data?.id === sessaoId ? data : undefined;

  const dados = sessao && [
    ['IP do login', sessao.ip ?? '—'],
    ['Último IP', sessao.lastIp ?? '—'],
    ['Último uso', formatDateTime(sessao.lastSeenAt)],
    ...(sessao.endedBy ? [['Encerrada por', sessao.endedBy]] : []),
  ];

  return (
    <JanelaLateral
      aberta={!!sessaoId}
      onFechar={onClose}
      titulo="Histórico da sessão"
      subtitulo={sessao?.user.name}
      rosto={sessao && <Rosto pessoa={sessao.user} tamanho={56} />}
      selos={
        sessao && (
          <>
            <CustomChip
              size="small"
              label={
                sessao.estado === 'ativa'
                  ? 'Ativa'
                  : sessao.estado === 'expirada'
                    ? 'Expirada'
                    : sessao.endReason === 'ADMIN'
                      ? FIM_DA_SESSAO.ADMIN
                      : [
                          'Encerrada',
                          sessao.endReason && FIM_DA_SESSAO[sessao.endReason],
                        ]
                          .filter(Boolean)
                          .join(' · ')
              }
              customColor={
                sessao.estado === 'ativa'
                  ? palette.success.main
                  : palette.text.secondary
              }
            />
            <CustomChip
              size="small"
              label={METODO[sessao.method]}
              customColor={palette.info.main}
            />
          </>
        )
      }
      solta
      cabos={[{ id: 'sessao', cor: VERDE, parado: sessao?.estado !== 'ativa' }]}
    >
      {!sessao && (
        <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '50dvh' }}>
          <SimboloCarregando />
        </Box>
      )}
      {sessao && dados && (
        <>
          <CaboDaSessao sessao={sessao} />
          <Box
            component="article"
            sx={({ palette: { secondary, background } }) => ({
              '--tela': `color-mix(in srgb, ${VERDE} 26%, #fff)`,
              '--tinta': VERDE,
              overflow: 'hidden',
              border: 1,
              borderColor: 'divider',
              borderRadius: 3.5,
              '& > header': {
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                p: '12px 16px',
                backgroundColor: `color-mix(in srgb, ${secondary.main} 5%, ${background.paper})`,
              },
            })}
          >
            <header>
              <Aparelho tipo={sessao.dispositivo.tipo} width={56} />
              <Box sx={{ minWidth: 0 }}>
                <NomeDoAparelho
                  nome={
                    sessao.dispositivo.resumo ?? 'Aparelho não identificado'
                  }
                  aberto={aberto}
                  onAlternar={() => setAberto(!aberto)}
                />
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {[
                    sessao.dispositivo.navegador,
                    sessao.dispositivo.versaoDoNavegador,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                </Typography>
              </Box>
            </header>
            <Collapse in={aberto} unmountOnExit>
              <Box
                sx={{ p: '12px 16px', borderTop: 1, borderColor: 'divider' }}
              >
                <DadosDoAparelho {...sessao} emColunas />
              </Box>
            </Collapse>
            <Box
              component="dl"
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr 1fr',
                  sm: `repeat(${dados.length}, auto)`,
                },
                justifyContent: 'space-between',
                gap: '8px 16px',
                m: 0,
                p: '12px 16px',
                borderTop: 1,
                borderColor: 'divider',
                fontSize: 12,
                '& dt': { color: 'text.secondary' },
                '& dd': {
                  m: 0,
                  fontSize: 13,
                  fontWeight: 600,
                  overflowWrap: 'anywhere',
                },
              }}
            >
              {dados.map(([rotulo, valor]) => (
                <div key={rotulo}>
                  <dt>{rotulo}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </Box>
            {sessao.ips.length > 1 && (
              <Etiquetas
                rotulo="IPs usados"
                itens={sessao.ips.map((texto) => ({
                  texto,
                  cor: texto !== sessao.ip ? 'warning.main' : undefined,
                }))}
              />
            )}
            {sessao.navegadores.length > 1 && (
              <Etiquetas
                rotulo="Navegadores"
                itens={sessao.navegadores.map((texto, i) => ({
                  texto,
                  cor: i ? 'error.main' : undefined,
                }))}
              />
            )}
          </Box>
          <Typography
            component="h3"
            sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
          >
            O que aconteceu na sessão
          </Typography>
          <EventosPorDia
            eventos={sessao.eventos}
            onAbrirAtividade={onAbrirAtividade}
          />
        </>
      )}
    </JanelaLateral>
  );
}

export { HistoricoDaSessao };
