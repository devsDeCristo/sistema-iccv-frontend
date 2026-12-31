import { ReactNode } from 'react';
import { Box, Dialog, IconButton, keyframes, Typography } from '@mui/material';
import { Close } from '@mui/icons-material';
import { Cabo, naCor, Plugue } from './cabos';

const chega = keyframes`
  from { translate: -110px 0; opacity: 0 }
`;
const entra = keyframes`
  from { translate: 60px 0; opacity: 0 }
`;
const semMovimento = {
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
    transition: 'none',
  },
};

export interface CaboDaJanela {
  id: string;
  cor: string;
  /** Sem ninguém usando: apagado, sem a luz correndo */
  parado: boolean;
  /** Está sendo encerrada: o plugue vai embora */
  saindo?: boolean;
}

/** De que altura cada cabo sai, na beirada da tela */
const SAIDAS = [-8, 22, 44, 66, 88, 108];

/**
 * A janela alta do Controle de acesso, encostada à direita: cada sessão é um
 * cabo que atravessa a tela e entra nela. Abaixo do `lg` fica no centro.
 */
export function JanelaLateral({
  aberta,
  onFechar,
  titulo,
  subtitulo,
  rosto,
  selos,
  cabos,
  solta,
  abas,
  rodape,
  children,
}: {
  aberta: boolean;
  onFechar: () => void;
  titulo: string;
  subtitulo?: string;
  rosto: ReactNode;
  selos: ReactNode;
  cabos: CaboDaJanela[];
  /** O cabo não encosta na janela: a sessão já acabou */
  solta?: boolean;
  abas?: ReactNode;
  rodape?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={aberta}
      onClose={onFechar}
      // o conteúdo some junto com a pessoa: sem saída animada, não fica vazia
      transitionDuration={{ enter: 300, exit: 0 }}
      aria-labelledby="titulo-janela-lateral"
      maxWidth={false}
      BackdropProps={{
        children: (
          <Box
            aria-hidden
            sx={{
              display: { xs: 'none', lg: 'block' },
              position: 'absolute',
              inset: 0,
              right: 'calc(24px + min(680px, 100% - 48px) - 4px)',
            }}
          >
            {cabos.slice(0, SAIDAS.length).map((cabo, i) => {
              const y = solta ? 32 : 14 + i * 11;
              return (
                <Box
                  key={cabo.id}
                  sx={{
                    ...naCor(cabo.cor),
                    position: 'absolute',
                    inset: 0,
                    right: solta ? 30 : 0,
                    animation: `${chega} .7s ${0.12 + i * 0.07}s cubic-bezier(.22, 1, .36, 1) backwards`,
                    transition:
                      'translate .6s cubic-bezier(.5, 0, .75, 0), opacity .6s',
                    ...(cabo.parado && {
                      filter: 'saturate(.25) brightness(.8)',
                    }),
                    ...(cabo.saindo && { translate: '-120px 0', opacity: 0 }),
                    ...semMovimento,
                  }}
                >
                  <Cabo
                    d={
                      solta
                        ? `M-4 88C46 88 44 ${y} 101 ${y}`
                        : `M-4 ${SAIDAS[i]}C52 ${SAIDAS[i]} 40 ${y} 101 ${y}`
                    }
                    parado={cabo.parado}
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      width: 'calc(100% - 44px)',
                      height: '100%',
                    }}
                  />
                  <Plugue
                    width={48}
                    height={22}
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: `${y}%`,
                      marginTop: -11,
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        ),
      }}
      PaperProps={{
        sx: {
          width: { xs: '90vw', sm: 'min(680px, 90vw)' },
          height: '90dvh',
          animation: `${entra} .45s cubic-bezier(.22, 1, .36, 1)`,
          ...semMovimento,
        },
      }}
      sx={{
        '& .MuiDialog-container': {
          justifyContent: { lg: 'flex-end' },
          pr: { lg: 3 },
        },
      }}
    >
      <Box
        component="header"
        sx={({ palette }) => ({
          flexShrink: 0,
          display: 'flex',
          alignItems: 'flex-start',
          gap: { xs: 1.5, sm: 2 },
          p: { xs: '16px 12px 12px 16px', sm: '20px 16px 12px 20px' },
          background: `linear-gradient(color-mix(in srgb, ${palette.secondary.main} 20%, transparent), transparent)`,
        })}
      >
        {rosto}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id="titulo-janela-lateral"
            component="h2"
            noWrap
            sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}
          >
            {titulo}
          </Typography>
          <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
            {subtitulo}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
            {selos}
          </Box>
        </Box>
        <IconButton
          onClick={onFechar}
          aria-label="Fechar"
          sx={{ width: { xs: 44, lg: 40 }, height: { xs: 44, lg: 40 } }}
        >
          <Close sx={{ fontSize: 20 }} />
        </IconButton>
      </Box>
      {abas && (
        <Box sx={{ flexShrink: 0, px: { xs: 1.5, sm: 2.5 }, pt: 1, pb: 0.5 }}>
          {abas}
        </Box>
      )}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          alignContent: 'start',
          gap: 2,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          p: { xs: '12px 12px 16px', sm: '12px 20px 20px' },
        }}
      >
        {children}
      </Box>
      {rodape && (
        <Box
          sx={{
            flexShrink: 0,
            p: { xs: 1.5, sm: '12px 20px 16px' },
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          {rodape}
        </Box>
      )}
    </Dialog>
  );
}
