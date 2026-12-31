import { ReactNode, useRef } from 'react';
import { Box, Button, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  AttachFile,
  CheckCircleOutline,
  Download,
  FamilyRestroomOutlined,
  SwapHoriz,
} from '@mui/icons-material';
import { extensionFromDataUri, triggerDownload } from '../../../../utils';
import { MarcaDeEscolha } from '../../../events/components/marcaDeEscolha';

/** O âmbar do aviso, nos dois temas, e o texto que se lê em cima dele */
const AMBAR = '#F59A1B';
const SOBRE_AMBAR = '#24170A';
/** Um passo inteiro da zebra na horizontal: 24px a 45 graus */
const PASSO_DA_ZEBRA = 33.941;

interface MinorTermNoticeProps {
  /** Até que idade o evento exige o termo (16 ou 18) */
  idade: number;
  /** Termo em branco anexado ao evento, para download */
  minorTermUrl?: string | null;
  /** Termo assinado escolhido aqui; dá para enviar depois em Minhas Inscrições */
  signedTermFile: File | null;
  onSignedTermFileChange: (file: File | null) => void;
  /** O aviso foi lido; sem isso a inscrição não segue */
  lido: boolean;
  onLidoChange: (lido: boolean) => void;
}

function Passo({
  numero,
  titulo,
  children,
}: {
  numero: number;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        gap: 1.25,
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 27,
          height: 27,
          borderRadius: '50%',
          backgroundColor: AMBAR,
          color: SOBRE_AMBAR,
          fontSize: 14,
          fontWeight: 700,
        }}
      >
        {numero}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.6 }}>
          {titulo}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}

/**
 * O aviso do termo de autorização. Só aparece para quem terá menos da idade do
 * evento na data dele, e por isso fala direto com a pessoa. A moldura zebrada
 * para de correr quando o aviso é marcado como lido.
 *
 * O aceite não substitui o termo: garante que ninguém passe sem saber que ele
 * existe. A inscrição fica pendente até o termo assinado chegar.
 */
function MinorTermNotice({
  idade,
  minorTermUrl,
  signedTermFile,
  onSignedTermFileChange,
  lido,
  onLidoChange,
}: MinorTermNoticeProps) {
  const theme = useTheme();
  const escuro = theme.palette.mode === 'dark';
  const papel = theme.palette.background.paper;
  const arquivoRef = useRef<HTMLInputElement>(null);

  const escolherArquivo = () => {
    if (arquivoRef.current) arquivoRef.current.value = ''; // deixa reescolher o mesmo
    arquivoRef.current?.click();
  };

  const [listra, vao] = escuro ? ['#F5A83A', '#4A3417'] : [AMBAR, '#FFE3B3'];

  const styles = {
    aviso: {
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      mt: 3,
      p: { xs: '23px 16px 16px', sm: '29px 24px 20px' },
      borderRadius: '16px',
      backgroundColor: vao,
      boxShadow: escuro
        ? '0 14px 34px -16px rgba(0, 0, 0, .8)'
        : '0 14px 30px -16px rgba(190, 100, 0, .6)',
      '&::before': {
        content: '""',
        position: 'absolute',
        zIndex: -1,
        inset: '0 0 0 -34px',
        backgroundImage: `repeating-linear-gradient(135deg, ${listra} 0 12px, ${vao} 12px 24px)`,
        '@media (prefers-reduced-motion: no-preference)': {
          animation: 'correrAZebra 1.8s linear infinite',
          animationPlayState: lido ? 'paused' : 'running',
        },
      },
      '&::after': {
        content: '""',
        position: 'absolute',
        zIndex: -1,
        inset: { xs: '7px', sm: '9px' },
        borderRadius: '9px',
        backgroundColor: `color-mix(in srgb, ${AMBAR} 9%, ${papel})`,
      },
      '@keyframes correrAZebra': {
        to: { transform: `translateX(${PASSO_DA_ZEBRA}px)` },
      },
    },
    selo: {
      position: 'relative',
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      width: { xs: 50, sm: 62 },
      height: { xs: 50, sm: 62 },
      borderRadius: '50%',
      backgroundColor: AMBAR,
      color: SOBRE_AMBAR,
      '& svg': { fontSize: { xs: 29, sm: 35 } },
      ...(!lido && {
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: `3px solid ${AMBAR}`,
          opacity: 0,
          '@media (prefers-reduced-motion: no-preference)': {
            animation: 'chamar 1.8s ease-out infinite',
          },
        },
      }),
      '@keyframes chamar': {
        from: { opacity: 0.9, transform: 'scale(1)' },
        '70%, to': { opacity: 0, transform: 'scale(1.42)' },
      },
    },
    botao: {
      mt: 1,
      minHeight: { xs: 44, lg: 40 },
      px: 1.5,
      border: `2px solid ${AMBAR}`,
      backgroundColor: papel,
      color: 'warning.main',
      '&:hover': {
        border: `2px solid ${AMBAR}`,
        backgroundColor: AMBAR,
        color: SOBRE_AMBAR,
      },
    },
    apoio: { mt: 0.75, fontSize: 14, lineHeight: 1.4 },
    aceite: {
      '--p': AMBAR,
      '--c': AMBAR,
      '--q': SOBRE_AMBAR,
      justifyContent: 'flex-start',
      gap: 1.5,
      width: '100%',
      minHeight: 56,
      px: { xs: 1.25, sm: 1.5 },
      py: 1,
      borderRadius: '10px',
      backgroundColor: `color-mix(in srgb, ${AMBAR} 20%, ${papel})`,
      textAlign: 'left',
      fontSize: 16,
      fontWeight: 600,
      lineHeight: 1.35,
      '&:hover, &.Mui-focusVisible': {
        backgroundColor: `color-mix(in srgb, ${AMBAR} 30%, ${papel})`,
      },
      '& .marca': {
        borderColor: lido ? AMBAR : 'warning.main',
        ...(!lido && { backgroundColor: papel }),
      },
    },
  };

  return (
    <Box
      component="section"
      aria-label="Autorização de menor de idade"
      sx={styles.aviso}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        <Box aria-hidden sx={styles.selo}>
          <FamilyRestroomOutlined />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{
              fontSize: { xs: 18, sm: 20 },
              fontWeight: 700,
              lineHeight: 1.2,
              textWrap: 'balance',
            }}
          >
            Você precisa de uma autorização assinada
          </Typography>
          <Typography sx={{ mt: 0.5 }}>
            Na data do evento você terá menos de {idade} anos, então seus pais
            ou responsáveis precisam autorizar sua participação e dizer quem vai
            acompanhar você.
          </Typography>
        </Box>
      </Box>

      <Box
        component="ol"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1fr 1fr' },
          gap: 2,
          my: 2,
          p: 0,
          listStyle: 'none',
        }}
      >
        <Passo numero={1} titulo="Baixe o termo e leve para assinar">
          {minorTermUrl ? (
            <Button
              variant="outlined"
              startIcon={<Download />}
              sx={styles.botao}
              onClick={() =>
                triggerDownload(
                  minorTermUrl,
                  `termo-de-autorizacao.${extensionFromDataUri(minorTermUrl)}`
                )
              }
            >
              Baixar termo
            </Button>
          ) : (
            <Typography sx={styles.apoio} color="text.secondary">
              Este evento ainda não anexou o modelo. Peça o termo à organização.
            </Typography>
          )}
        </Passo>

        <Passo numero={2} titulo="Envie o termo assinado">
          <input
            ref={arquivoRef}
            hidden
            type="file"
            accept="application/pdf,image/*"
            onChange={(e) =>
              onSignedTermFileChange(e.target.files?.[0] ?? null)
            }
          />

          {signedTermFile ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mt: 1,
                color: 'success.main',
              }}
            >
              <CheckCircleOutline sx={{ fontSize: 20 }} />
              <Typography
                sx={{
                  flex: 1,
                  minWidth: 0,
                  overflowWrap: 'anywhere',
                  fontWeight: 600,
                  color: 'inherit',
                }}
              >
                {signedTermFile.name}
              </Typography>
              <Button
                startIcon={<SwapHoriz />}
                onClick={escolherArquivo}
                sx={{
                  flexShrink: 0,
                  minHeight: { xs: 44, lg: 36 },
                  color: 'warning.main',
                }}
              >
                Trocar
              </Button>
            </Box>
          ) : (
            <>
              <Button
                variant="outlined"
                startIcon={<AttachFile />}
                sx={styles.botao}
                onClick={escolherArquivo}
              >
                Anexar agora
              </Button>
              <Typography
                sx={{ ...styles.apoio, fontSize: 13 }}
                color="text.secondary"
              >
                Se ainda não tem em mãos, envie depois em Minhas Inscrições ou
                entregue à organização: sua vaga fica guardada.
              </Typography>
            </>
          )}
        </Passo>
      </Box>

      <ButtonBase
        disableRipple
        role="checkbox"
        aria-checked={lido}
        onClick={() => onLidoChange(!lido)}
        sx={styles.aceite}
      >
        <MarcaDeEscolha marcada={lido} />
        Li o aviso e vou entregar o termo assinado
      </ButtonBase>
    </Box>
  );
}

export { MinorTermNotice };
