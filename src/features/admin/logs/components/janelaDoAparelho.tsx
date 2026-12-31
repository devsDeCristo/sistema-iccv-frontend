import {
  Box,
  Dialog,
  IconButton,
  keyframes,
  Typography,
  useTheme,
} from '@mui/material';
import { Check, Close, WarningAmberRounded } from '@mui/icons-material';
import { UserAvatar } from '../../../../components/userAvatar';
import { Cabo, doCabo, Faisca, Plugue } from '../../sessoes/components/cabos';
import { hora } from '../../sessoes/components/linhaDoTempo';
import { MONO } from '../../sessoes/utils';
import { LoginAttempt } from '../api/getLogs';
import { quemTentou, resultadoDoLogin } from '../utils';
import { SemRosto } from './celulas';
import { DadosDoAparelho } from './dadosDoAparelho';

const NOME_DO_TIPO = {
  celular: 'Celular',
  tablet: 'Tablet',
  computador: 'Computador',
  desconhecido: 'Não identificado',
};

const sobe = keyframes`
  from { translate: 0 40px; opacity: 0 }
`;

/** A moldura de cada aparelho: largura, borda, raio dela e raio da tela */
const MOLDURA = {
  computador: {
    largura: 760,
    borda: 1.75,
    raio: '22px 22px 6px 6px',
    tela: 10,
  },
  celular: { largura: 388, borda: 1.25, raio: '44px', tela: 34 },
  tablet: { largura: 580, borda: 2.25, raio: '32px', tela: 16 },
  desconhecido: { largura: 560, borda: 1.5, raio: '26px', tela: 16 },
};

/** O papel de parede: o sol e as colinas, mais escuros à noite */
function PapelDeParede() {
  const [ceu, sol, ...colinas] =
    useTheme().palette.mode === 'dark'
      ? ['#3A2C74', '#F2B071', '#7E3560', '#A34F3C', '#1B1338']
      : ['#7650D8', '#FFD9A0', '#E0668F', '#F28A5C', '#3E2C78'];

  return (
    <Box
      component="svg"
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <path d="M0 0h400v240H0z" fill={ceu} />
      <circle cx="262" cy="92" r="30" fill={sol} />
      <path
        d="M0 120c70-46 128-30 190 2s130 34 210-22v140H0z"
        fill={colinas[0]}
      />
      <path
        d="M0 168c60-38 116-22 176 4s142 22 224-34v102H0z"
        fill={colinas[1]}
      />
      <path d="M0 206c84-34 150-8 220 2s128-6 180-30v62H0z" fill={colinas[2]} />
    </Box>
  );
}

/**
 * O aparelho de quem tentou entrar: a janela é ele mesmo, com a tela bloqueada
 * mostrando a hora e a pessoa, e o cabo chegando na lateral.
 */
export function JanelaDoAparelho({
  tentativa,
  onFechar,
}: {
  tentativa: LoginAttempt | null;
  onFechar: () => void;
}) {
  const dispositivo = tentativa?.dispositivo;
  const tipo = dispositivo?.tipo ?? 'desconhecido';
  const { largura, borda, raio, tela } = MOLDURA[tipo];
  const deitado = tipo === 'computador';

  return (
    <Dialog
      open={!!tentativa}
      onClose={onFechar}
      transitionDuration={{ enter: 300, exit: 0 }}
      maxWidth={false}
      aria-label="Dados do aparelho"
      PaperProps={{
        sx: {
          overflow: 'visible',
          width: `min(${largura}px, ${deitado ? '82vw' : '90vw'})`,
          background: 'none',
          boxShadow: 'none',
          animation: `${sobe} .5s cubic-bezier(.22, 1, .36, 1)`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
      }}
    >
      {tentativa && (
        <>
          <Box
            aria-hidden
            sx={[
              doCabo(tentativa.success ? 'ligado' : 'falha'),
              {
                display: { xs: 'none', lg: 'block' },
                position: 'absolute',
                height: 24,
                width: 'calc(50vw - 200px)',
                // na falha o plugue não encosta: a faísca fica no vão
                right: `calc(100% + ${(deitado ? 38 : -4) + (tentativa.success ? 0 : 32)}px)`,
                ...(deitado ? { bottom: -3 } : { top: '50%' }),
              },
            ]}
          >
            <Cabo
              d="M-4 96C50 96 40 50 101 50"
              parado={!tentativa.success}
              sx={{
                position: 'absolute',
                inset: 0,
                width: 'calc(100% - 40px)',
                height: '100%',
              }}
            />
            <Plugue
              width={52}
              height={24}
              style={{ position: 'absolute', right: -2, top: 0 }}
            />
            {!tentativa.success && (
              <Faisca
                style={{ position: 'absolute', left: 'calc(100% + 4px)' }}
              />
            )}
          </Box>

          <Box
            sx={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              p: { xs: 1.25, sm: borda },
              borderRadius: raio,
              background:
                tipo === 'desconhecido'
                  ? 'repeating-linear-gradient(135deg, #4b5270 0 10px, #363c55 10px 20px)'
                  : 'linear-gradient(160deg, #3B4159, #1C2033 60%)',
              boxShadow:
                '0 0 0 1px #5d6480 inset, 0 30px 70px rgba(0, 0, 0, .45)',
              // a câmera
              ...(tipo !== 'desconhecido' && {
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  zIndex: 2,
                  left: '50%',
                  translate: '-50% 0',
                  ...(tipo === 'celular'
                    ? {
                        top: 20,
                        width: 84,
                        height: 22,
                        borderRadius: 99,
                        backgroundColor: '#0d1020',
                      }
                    : {
                        top: 4,
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        backgroundColor: '#7d86a8',
                      }),
                },
              }),
            }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden',
                borderRadius: `${tela}px`,
                backgroundColor: 'background.paper',
                ...(deitado && {
                  '@media (min-width: 1200px)': {
                    display: 'grid',
                    gridTemplateColumns: '300px minmax(0, 1fr)',
                  },
                }),
              }}
            >
              <Box
                component="header"
                sx={{
                  position: 'relative',
                  flexShrink: 0,
                  display: 'grid',
                  justifyItems: 'center',
                  alignContent: deitado
                    ? { xs: 'end', lg: 'space-between' }
                    : 'end',
                  gap: 1.5,
                  minHeight: 212,
                  p: deitado
                    ? { xs: '20px 16px 16px', lg: '32px 16px 20px' }
                    : '44px 16px 16px',
                  overflow: 'hidden',
                }}
              >
                <PapelDeParede />
                <IconButton
                  onClick={onFechar}
                  aria-label="Fechar"
                  sx={{
                    position: 'absolute',
                    zIndex: 2,
                    top: tipo === 'celular' ? 12 : 8,
                    ...(deitado
                      ? { right: { xs: 8, lg: 'auto' }, left: { lg: 8 } }
                      : { right: tipo === 'celular' ? 14 : 8 }),
                    width: { xs: 44, lg: 40 },
                    height: { xs: 44, lg: 40 },
                    color: '#fff',
                    backgroundColor: 'rgba(24, 14, 48, .42)',
                    '&:hover': { backgroundColor: 'rgba(24, 14, 48, .66)' },
                  }}
                >
                  <Close sx={{ fontSize: 20 }} />
                </IconButton>
                <Box
                  sx={{
                    position: 'relative',
                    textAlign: 'center',
                    color: '#fff',
                    fontSize: 13,
                    lineHeight: 1.25,
                    textShadow: '0 1px 10px rgba(30, 10, 50, .55)',
                    '& b': { display: 'block', fontSize: 30, fontWeight: 600 },
                  }}
                >
                  <b>{hora(tentativa.createdAt)}</b>
                  {new Date(tentativa.createdAt).toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </Box>
                <Box
                  sx={{
                    position: 'relative',
                    display: 'grid',
                    gridTemplateColumns: '36px minmax(0, 1fr)',
                    columnGap: 1.25,
                    alignItems: 'center',
                    width: 'min(328px, 100%)',
                    p: '10px 12px',
                    borderRadius: 3.5,
                    backgroundColor: 'background.paper',
                    boxShadow: '0 10px 24px -10px rgba(20, 8, 40, .6)',
                  }}
                >
                  {tentativa.user ? (
                    <UserAvatar
                      name={tentativa.user.name}
                      photoUrl={tentativa.user.photoUrl}
                      disablePreview
                      sx={{ width: 36, height: 36, fontSize: 13 }}
                    />
                  ) : (
                    <SemRosto tamanho={36} />
                  )}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
                      {quemTentou(tentativa)}
                    </Typography>
                    <Typography
                      noWrap
                      sx={{
                        fontFamily: MONO,
                        fontSize: 12,
                        color: 'text.secondary',
                      }}
                    >
                      {tentativa.document}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      gridColumn: '1 / -1',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.75,
                      mt: 1,
                      pt: 1,
                      borderTop: 1,
                      borderTopColor: 'divider',
                      fontSize: 13,
                      fontWeight: 600,
                      color: tentativa.success ? 'success.main' : 'error.main',
                      '& svg': { fontSize: 16 },
                    }}
                  >
                    {tentativa.success ? <Check /> : <WarningAmberRounded />}
                    {tentativa.success
                      ? 'Entrou'
                      : `Não entrou · ${resultadoDoLogin(tentativa)}`}
                  </Box>
                </Box>
              </Box>
              <Box
                sx={{
                  minHeight: 0,
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  p: deitado
                    ? { xs: '16px 20px 20px', lg: '20px 20px 20px 24px' }
                    : '16px 20px 24px',
                }}
              >
                <Typography
                  component="h2"
                  sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3 }}
                >
                  {dispositivo?.resumo ?? 'Aparelho não identificado'}
                </Typography>
                <Typography
                  sx={{ mb: 1, fontSize: 13, color: 'text.secondary' }}
                >
                  {[
                    NOME_DO_TIPO[tipo],
                    [dispositivo?.navegador, dispositivo?.versaoDoNavegador]
                      .filter(Boolean)
                      .join(' '),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
                <DadosDoAparelho {...tentativa} />
              </Box>
            </Box>
          </Box>

          {/* o teclado do notebook */}
          {deitado && (
            <Box
              aria-hidden
              sx={{
                position: 'relative',
                zIndex: 1,
                flexShrink: 0,
                height: 18,
                mx: { xs: '-10px', sm: '-20px', lg: '-42px' },
                borderRadius: '3px 3px 16px 16px',
                background: 'linear-gradient(#aab1c8, #737b98 45%, #4c5370)',
                boxShadow: '0 24px 40px -14px rgba(0, 0, 0, .55)',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  left: 'calc(50% - 55px)',
                  width: 110,
                  height: 7,
                  borderRadius: '0 0 8px 8px',
                  backgroundColor: '#59617f',
                },
              }}
            />
          )}
        </>
      )}
    </Dialog>
  );
}
