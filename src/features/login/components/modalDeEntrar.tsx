import { ReactNode, useMemo } from 'react';
import {
  Box,
  createTheme,
  Dialog,
  IconButton,
  ThemeProvider,
  Typography,
  useTheme,
} from '@mui/material';
import { Close } from '@mui/icons-material';
import { CARVAO } from '../../../themes/cores';
import { EventDetails } from '../../admin/events/types';
import { CapaDoEvento } from '../../events/components/capaDoEvento';
import {
  LETRA_DE_CARTAZ,
  RASGO_EM_PE,
} from '../../events/components/paginaDoEvento/estilos';
import { coresDaPagina } from '../../events/coresDaPagina';
import { formatarPeriodo } from '../../events/utils';
import { Entrar } from './entrar';

type Props = {
  open: boolean;
  onClose: () => void;
  /** O evento da página: dá a capa e as cores da janela */
  event?: EventDetails;
  titulo: string;
  subtitulo: ReactNode;
  /** O que o botão diz, quando não é só "Entrar" */
  rotulo?: string;
};

/** O lado com a capa do evento, para a pessoa saber onde está entrando */
function LadoDoEvento({ event }: { event: EventDetails }) {
  const { name, startDate, endDate, data } = event;
  return (
    <Box
      sx={{
        position: 'relative',
        isolation: 'isolate',
        overflow: 'hidden',
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        justifyContent: 'flex-end',
        p: 3.25,
        pr: 4,
        color: '#fff',
        backgroundColor: CARVAO,
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          inset: 0,
          backgroundImage: `linear-gradient(rgba(21, 18, 30, .24), rgba(21, 18, 30, .52) 45%, ${CARVAO})`,
        },
        // a emenda com o formulário é um papel rasgado
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: '0 -1px 0 auto',
          width: 12,
          backgroundColor: 'background.paper',
          clipPath: RASGO_EM_PE,
        },
      }}
    >
      <CapaDoEvento
        url={data?.coverUrl}
        cor="var(--fundo)"
        sx={{ zIndex: -2, objectPosition: '62% 50%' }}
      />
      {data?.logoUrl && (
        <Box
          component="img"
          src={data.logoUrl}
          alt=""
          sx={{
            alignSelf: 'flex-start',
            maxWidth: 190,
            maxHeight: 92,
            mb: 1.5,
          }}
        />
      )}
      <Typography
        sx={{
          fontFamily: LETRA_DE_CARTAZ,
          fontSize: 24,
          fontWeight: 800,
          lineHeight: 1.02,
          textTransform: 'uppercase',
          color: 'inherit',
        }}
      >
        {name}
      </Typography>
      <Typography
        sx={{ mt: 1, fontSize: 14, lineHeight: 1.45, color: 'inherit' }}
      >
        {formatarPeriodo(startDate, endDate)}
        {data?.localName && (
          <>
            <br />
            {data.localName}
          </>
        )}
      </Typography>
    </Box>
  );
}

/**
 * O login numa janela, por cima da página pública do evento. Para onde a
 * pessoa vai depois de entrar é a rota guardada (`rememberRoute`) por quem
 * abriu. Veste as cores do evento: é ele que a pessoa veio ver.
 */
export function ModalDeEntrar({
  open,
  onClose,
  event,
  titulo,
  subtitulo,
  rotulo,
}: Props) {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';
  const paleta = event?.data?.colors;
  const cores = useMemo(() => coresDaPagina(paleta, escuro), [paleta, escuro]);
  // os links e o foco dos campos seguem a cor do evento, já ajustada para ler
  const temaDoEvento = useMemo(
    () =>
      createTheme(theme, { palette: { primary: { main: cores['--titulo'] } } }),
    [theme, cores]
  );

  return (
    <ThemeProvider theme={temaDoEvento}>
      <Dialog
        open={open}
        onClose={onClose}
        aria-labelledby="titulo-de-entrar"
        PaperProps={{
          sx: {
            ...cores,
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: event ? 'minmax(0, .86fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
            },
            gridTemplateRows: 'minmax(0, 1fr)',
            width: '90vw',
            maxWidth: { xs: 480, md: event ? 920 : 480 },
            overflow: 'hidden',
          },
        }}
      >
        {event && <LadoDoEvento event={event} />}

        <Box
          sx={{
            position: 'relative',
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            px: { xs: 2.25, sm: 4 },
            py: { xs: 3, sm: 3.5 },
            // o botão de entrar é o da página do evento
            '& form .MuiButton-contained[type="submit"]': {
              borderRadius: 99,
              backgroundColor: 'var(--primaria)',
              color: 'var(--sobrePrimaria)',
              boxShadow: 'none',
            },
          }}
        >
          <IconButton
            aria-label="Fechar"
            onClick={onClose}
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 44,
              height: 44,
              color: 'text.primary',
              transition: 'rotate .3s, background-color .2s',
              '&:hover': { rotate: '90deg' },
            }}
          >
            <Close sx={{ fontSize: 24 }} />
          </IconButton>

          <Typography
            id="titulo-de-entrar"
            component="h2"
            sx={{
              pr: 6,
              fontFamily: LETRA_DE_CARTAZ,
              fontSize: 30,
              fontWeight: 800,
              lineHeight: 1,
              textTransform: 'uppercase',
              color: 'var(--titulo)',
            }}
          >
            {titulo}
          </Typography>
          <Typography
            sx={{
              mt: 1,
              mb: 3,
              fontSize: 14,
              lineHeight: 1.5,
              color: 'text.secondary',
            }}
          >
            {subtitulo}
          </Typography>
          <Entrar rotulo={rotulo} />
        </Box>
      </Dialog>
    </ThemeProvider>
  );
}
