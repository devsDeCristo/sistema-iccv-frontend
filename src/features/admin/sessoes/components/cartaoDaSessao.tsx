import { ReactNode, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Collapse,
  Stack,
  Theme,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AccessTime,
  ExpandMore,
  GppMaybeOutlined,
  HourglassEmpty,
  Login,
  PowerOffOutlined,
  WarningAmberRounded,
} from '@mui/icons-material';
import { formatDateTime, tempoRelativo } from '../../../../utils';
import { DadosDoAparelho } from '../../logs/components/dadosDoAparelho';
import { Alerta, Sessao } from '../api';
import { contarAbas, MONO, nomeDoAparelho } from '../utils';
import { Aparelho, doCabo, estadoDaSessao, naCor } from './cabos';
import { Seguranca, Voce } from './celulas';
import { ROTULO_DO_NIVEL, useCorDoNivel } from './nivel';

export const METODO: Record<Sessao['method'], string> = {
  PASSWORD: 'CPF e senha',
  GOOGLE: 'Google',
  SIGNUP: 'Cadastro',
};

const risco = { borderTop: 1, borderColor: 'divider' } as const;
const margem = { pl: 2.25, pr: 1.5, py: 1 };

/** Os alertas de uma pessoa ou de uma sessão, com o nível à direita */
export function AlertasDaPessoa({ alertas }: { alertas: Alerta[] }) {
  const cor = useCorDoNivel();

  return (
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {alertas.map(({ tipo, titulo, detalhe, nivel }, i) => (
        <Box
          component="li"
          key={`${tipo}-${i}`}
          sx={{
            display: 'grid',
            gridTemplateColumns: '18px minmax(0, 1fr) auto',
            gap: 1.25,
            p: '10px 12px',
            fontSize: 12,
            lineHeight: 1.45,
            backgroundColor: `color-mix(in srgb, ${cor[nivel]} 6%, transparent)`,
            ...(i && risco),
            '& > svg': { fontSize: 18, color: cor[nivel] },
          }}
        >
          <GppMaybeOutlined />
          <div>
            <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>
              {titulo}
            </Typography>
            <Box
              component="span"
              sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}
            >
              {detalhe}
            </Box>
          </div>
          <Box component="b" sx={{ color: cor[nivel] }}>
            {ROTULO_DO_NIVEL[nivel]}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Uma lista em etiquetas: os IPs, os navegadores. As trocadas ganham cor */
export const Etiquetas = ({
  rotulo,
  itens,
}: {
  rotulo: string;
  itens: { texto: string; apoio?: string; cor?: string }[];
}) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { sm: '112px minmax(0, 1fr)' },
      columnGap: 1,
      fontSize: 12,
      lineHeight: '22px',
      ...margem,
      ...risco,
    }}
  >
    <Box component="span" sx={{ color: 'text.secondary' }}>
      {rotulo}
    </Box>
    <Stack direction="row" flexWrap="wrap" gap={0.75}>
      {itens.map(({ texto, apoio, cor }) => (
        <Box
          key={texto}
          sx={{
            px: 1,
            border: '1px solid',
            borderColor: 'border',
            borderRadius: 99,
            ...(cor && {
              color: cor,
              borderColor: 'color-mix(in srgb, currentColor 50%, transparent)',
            }),
          }}
        >
          {texto}
          {apoio && (
            <Box component="span" sx={{ ml: 0.75, color: 'text.secondary' }}>
              {apoio}
            </Box>
          )}
        </Box>
      ))}
    </Stack>
  </Box>
);

/** O nome do aparelho, que abre os dados dele */
export const NomeDoAparelho = ({
  nome,
  aberto,
  onAlternar,
}: {
  nome: string;
  aberto: boolean;
  onAlternar: () => void;
}) => (
  <ButtonBase
    aria-expanded={aberto}
    title="Ver os dados do aparelho"
    onClick={onAlternar}
    sx={{
      gap: 0.5,
      maxWidth: '100%',
      minHeight: { xs: 40, lg: 24 },
      borderRadius: 1,
      fontSize: 16,
      fontWeight: 600,
      '&:hover span': { textDecoration: 'underline', textUnderlineOffset: 3 },
      '& svg': {
        fontSize: 18,
        color: 'text.secondary',
        transition: 'rotate .2s',
        rotate: aberto ? '180deg' : '0deg',
      },
    }}
  >
    <Typography component="span" noWrap sx={{ font: 'inherit' }}>
      {nome}
    </Typography>
    <ExpandMore />
  </ButtonBase>
);

const LinhaDaTela = ({
  cor,
  fundo,
  lado,
  children,
}: {
  cor: string;
  fundo?: (theme: Theme) => string;
  lado?: ReactNode;
  children: ReactNode;
}) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: {
        xs: '8px minmax(0, 1fr)',
        sm: '8px minmax(0, 1fr) auto',
      },
      columnGap: 1.5,
      alignItems: 'center',
      fontSize: 12,
      lineHeight: 1.4,
      backgroundColor: fundo,
      ...margem,
      ...risco,
    }}
  >
    <Box
      sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cor }}
    />
    <div>{children}</div>
    {lado}
  </Box>
);

/** Onde a aba está, há quanto tempo, e se veio de outro IP */
function AbaAberta({
  aba,
  sessao,
}: {
  aba: Sessao['abas'][number];
  sessao: Sessao;
}) {
  const outroIp = !!sessao.lastIp && !!aba.ip && aba.ip !== sessao.lastIp;

  return (
    <LinhaDaTela
      cor="success.main"
      fundo={
        outroIp
          ? ({ palette }) =>
              `color-mix(in srgb, ${palette.warning.main} 8%, transparent)`
          : undefined
      }
      lado={
        <Tooltip
          title={`Nesta tela desde ${formatDateTime(aba.paginaDesde)} · aba aberta desde ${formatDateTime(aba.conectadoEm)}`}
        >
          <Box
            sx={{
              gridColumn: { xs: 2, sm: 'auto' },
              display: 'flex',
              flexDirection: { sm: 'column' },
              alignItems: { sm: 'flex-end' },
              columnGap: 1,
              color: 'text.secondary',
              '& b': { fontWeight: 600, color: 'text.primary' },
            }}
          >
            <b>nesta tela {tempoRelativo(aba.paginaDesde)}</b>
            <span>aberta {tempoRelativo(aba.conectadoEm)}</span>
          </Box>
        </Tooltip>
      }
    >
      <Box
        component="code"
        sx={{ fontFamily: MONO, fontWeight: 500, overflowWrap: 'anywhere' }}
      >
        {aba.pagina ?? 'Tela não informada'}
      </Box>
      {outroIp && (
        <Stack
          direction="row"
          alignItems="center"
          gap={0.5}
          sx={{ fontWeight: 600, color: 'warning.main' }}
        >
          <WarningAmberRounded sx={{ fontSize: 14 }} />
          IP {aba.ip} diferente da sessão
        </Stack>
      )}
    </LinhaDaTela>
  );
}

/**
 * Uma sessão da pessoa: o aparelho com o cabo da cor dela, onde está, os
 * alertas, os IPs e navegadores quando variaram, e o Encerrar.
 */
export function CartaoDaSessao({
  sessao,
  numero,
  cor,
  alertas,
  saindo,
  onEncerrar,
}: {
  sessao: Sessao;
  numero: number;
  cor: string;
  alertas: Alerta[];
  saindo: boolean;
  onEncerrar: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const mudou = !!sessao.ip && !!sessao.lastIp && sessao.ip !== sessao.lastIp;
  const viva = sessao.online || sessao.minha;

  const tempos = [
    {
      icone: <Login />,
      rotulo: `login ${tempoRelativo(sessao.createdAt)} · ${METODO[sessao.method]}`,
      dica: formatDateTime(sessao.createdAt),
    },
    {
      icone: <AccessTime />,
      rotulo: `uso ${tempoRelativo(sessao.lastSeenAt)}`,
      dica: `Último uso: ${formatDateTime(sessao.lastSeenAt)}`,
    },
    {
      icone: <HourglassEmpty />,
      rotulo: `expira ${formatDateTime(sessao.expiresAt)}`,
      dica: 'O token desta sessão vence nesse horário',
    },
  ];

  return (
    <Box
      component="article"
      sx={[
        doCabo(estadoDaSessao(sessao)),
        naCor(cor),
        ({ palette }) => ({
          ...(viva && {
            '--tela': `color-mix(in srgb, ${cor} 26%, #fff)`,
            '--tinta': cor,
          }),
          position: 'relative',
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3.5,
          backgroundColor: `color-mix(in srgb, ${palette.secondary.main} 5%, ${palette.background.paper})`,
          transition: 'opacity .5s, translate .5s',
          ...(saindo && { opacity: 0, translate: '30px 0' }),
          // a entrada do cabo
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: 16,
            width: 5,
            height: 52,
            borderRadius: '0 5px 5px 0',
            backgroundColor: sessao.online
              ? 'var(--cabo)'
              : `color-mix(in srgb, var(--cabo) 40%, ${palette.text.secondary})`,
          },
        }),
      ]}
    >
      <Box
        component="header"
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'auto minmax(0, 1fr)',
            sm: 'auto minmax(0, 1fr) auto',
          },
          gap: 1.5,
          alignItems: 'center',
          p: '12px 12px 12px 18px',
        }}
      >
        <Box
          sx={({ palette }) => ({
            position: 'absolute',
            left: 12,
            top: 8,
            minWidth: 20,
            borderRadius: 99,
            fontSize: 12,
            fontWeight: 700,
            lineHeight: '20px',
            textAlign: 'center',
            color: '#fff',
            backgroundColor: 'color-mix(in srgb, var(--cabo) 56%, #120d1c)',
            boxShadow: `0 0 0 2px ${palette.background.paper}`,
          })}
        >
          {numero}
        </Box>
        <Aparelho tipo={sessao.dispositivo.tipo} width={56} />
        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            flexWrap="wrap"
            alignItems="center"
            columnGap={0.75}
            sx={{ fontSize: 12, lineHeight: 1.5, fontWeight: 600 }}
          >
            Sessão {numero}
            <Box
              component="span"
              sx={
                sessao.online
                  ? { color: 'success.main' }
                  : { fontWeight: 400, color: 'text.secondary' }
              }
            >
              {sessao.online
                ? `Online agora · ${
                    sessao.abas.length ? contarAbas(sessao.abas.length) : 'app'
                  }`
                : `Inativa · último uso ${tempoRelativo(sessao.lastSeenAt)}`}
            </Box>
            {sessao.minha && <Voce>Esta sessão</Voce>}
          </Stack>
          <NomeDoAparelho
            nome={nomeDoAparelho(sessao)}
            aberto={aberto}
            onAlternar={() => setAberto(!aberto)}
          />
          <Stack
            direction="row"
            flexWrap="wrap"
            alignItems="center"
            columnGap={1}
            sx={{ fontFamily: MONO, fontSize: 12, lineHeight: '20px' }}
          >
            {sessao.lastIp ?? '—'}
            {mudou && (
              <Tooltip
                title={`Mudou durante a sessão. Login foi do IP ${sessao.ip}.`}
              >
                <WarningAmberRounded
                  tabIndex={0}
                  sx={{ fontSize: 16, color: 'warning.main' }}
                />
              </Tooltip>
            )}
            {sessao.ipNovo && (
              <Box
                component="span"
                sx={{
                  px: 0.75,
                  border: '1px solid',
                  borderColor: 'border',
                  borderRadius: '6px',
                  fontFamily: 'fontFamily',
                  lineHeight: '18px',
                }}
              >
                Rede nova
              </Box>
            )}
          </Stack>
        </Box>
        <Box
          sx={{
            gridColumn: { xs: '1 / -1', sm: 'auto' },
            display: 'flex',
            flexDirection: { sm: 'column' },
            alignItems: { xs: 'center', sm: 'flex-end' },
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Seguranca alertas={alertas} />
          <Tooltip
            title={
              sessao.minha
                ? 'Para sair desta sessão, use Sair'
                : 'Encerrar só este aparelho'
            }
          >
            <span>
              <Button
                size="small"
                color="error"
                variant="contained"
                startIcon={<PowerOffOutlined />}
                disabled={sessao.minha}
                onClick={onEncerrar}
              >
                Encerrar
              </Button>
            </span>
          </Tooltip>
        </Box>
      </Box>

      <Collapse in={aberto} unmountOnExit>
        <Box sx={{ ...margem, ...risco, backgroundColor: 'background.paper' }}>
          <DadosDoAparelho {...sessao} emColunas />
        </Box>
      </Collapse>

      {alertas.length > 0 && (
        <Box sx={risco}>
          <AlertasDaPessoa alertas={alertas} />
        </Box>
      )}
      {sessao.ips.length > 1 && (
        <Etiquetas
          rotulo={`IPs (${sessao.ips.length})`}
          itens={sessao.ips.map((ip) => ({
            texto: ip,
            apoio: [
              ip === sessao.ip && 'login',
              ip === sessao.lastIp && 'atual',
            ]
              .filter(Boolean)
              .join(' · '),
            cor: sessao.ip && ip !== sessao.ip ? 'warning.main' : undefined,
          }))}
        />
      )}
      {sessao.navegadores.length > 1 && (
        <Etiquetas
          rotulo={`Navegadores (${sessao.navegadores.length})`}
          itens={sessao.navegadores.map((texto, i) => ({
            texto,
            cor: i ? 'error.main' : undefined,
          }))}
        />
      )}

      {sessao.abas.map((aba) => (
        <AbaAberta key={aba.id} aba={aba} sessao={sessao} />
      ))}
      {!sessao.abas.length && sessao.lastPath && (
        <LinhaDaTela cor="text.secondary">
          <Box component="span" sx={{ color: 'text.secondary' }}>
            Última tela
          </Box>
          <Box
            component="code"
            sx={{
              display: 'block',
              fontFamily: MONO,
              overflowWrap: 'anywhere',
            }}
          >
            {sessao.lastPath}
          </Box>
        </LinhaDaTela>
      )}

      <Stack
        component="footer"
        direction="row"
        flexWrap="wrap"
        sx={{
          columnGap: 2,
          rowGap: 0.5,
          fontSize: 12,
          lineHeight: 1.5,
          color: 'text.secondary',
          backgroundColor: 'background.hover',
          ...margem,
          ...risco,
        }}
      >
        {tempos.map(({ icone, rotulo, dica }) => (
          <Tooltip key={rotulo} title={dica}>
            <Stack
              component="span"
              direction="row"
              alignItems="center"
              gap={0.5}
              sx={{ '& svg': { fontSize: 14 } }}
            >
              {icone}
              {rotulo}
            </Stack>
          </Tooltip>
        ))}
      </Stack>
    </Box>
  );
}
