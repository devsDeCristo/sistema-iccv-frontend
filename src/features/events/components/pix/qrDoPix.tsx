import { ComponentType } from 'react';
import { Box, SvgIconProps, Typography } from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';

/** Daqui para baixo o prazo muda de cor */
const ACABANDO = 60;
/** O anel conta a última meia hora: a validade inteira o servidor não manda */
const VOLTA_DO_ANEL = 30 * 60;

const doisDigitos = (n: number) => String(n).padStart(2, '0');
const relogio = (segundos: number) =>
  `${doisDigitos(Math.floor(segundos / 60))}:${doisDigitos(segundos % 60)}`;

interface PapelDoQrProps {
  codigo: string;
  /** O código não vale mais: o desenho apaga e o ícone diz por quê */
  Apagado?: ComponentType<SvgIconProps>;
  pequeno?: boolean;
}

/**
 * O QR sempre em papel branco: no tema escuro o leitor do banco não engata num
 * QR desenhado sobre cinza.
 */
function PapelDoQr({ codigo, Apagado, pequeno = false }: PapelDoQrProps) {
  return (
    <Box
      role="img"
      aria-label={Apagado ? 'QR Code que não vale mais' : 'QR Code do Pix'}
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: '1',
        p: pequeno ? 1.5 : { xs: 1.5, sm: 2 },
        borderRadius: '19px',
        backgroundColor: Apagado ? '#F3EEF4' : '#fff',
        boxShadow: (theme) =>
          `0 0 0 1px color-mix(in srgb, ${theme.palette.text.primary} 9%, transparent), 0 16px 28px -18px rgba(30, 18, 40, .4)`,
        '& > svg': {
          display: 'block',
          width: '100%',
          height: '100%',
          opacity: Apagado ? 0.13 : 1,
        },
      }}
    >
      <QRCodeSVG
        value={codigo}
        level="M"
        bgColor="transparent"
        fgColor="#000"
        aria-hidden
      />
      {Apagado && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            '& svg': {
              boxSizing: 'border-box',
              width: pequeno ? 64 : 78,
              height: pequeno ? 64 : 78,
              p: pequeno ? 1.5 : 2,
              borderRadius: '50%',
              backgroundColor: '#fff',
              color: '#4A3D57',
              boxShadow: '0 8px 22px -8px rgba(20, 8, 34, .5)',
            },
          }}
        >
          <Apagado />
        </Box>
      )}
    </Box>
  );
}

interface QrComPrazoProps {
  codigo: string;
  /** Segundos até vencer; sem ele, o código é fixo e não vence */
  restante?: number;
}

/** O QR valendo, com o prazo correndo em volta */
function QrComPrazo({ codigo, restante }: QrComPrazoProps) {
  const comPrazo = restante !== undefined;
  const acabando = comPrazo && restante <= ACABANDO;
  const cor = acabando ? 'warning.main' : 'var(--moduloForte)';
  const anel = {
    fill: 'none',
    strokeWidth: 5,
    x: 4,
    y: 4,
    width: 292,
    height: 292,
    rx: 31,
  };

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          width: { xs: 'min(246px, 100%)', sm: 'min(292px, 100%)' },
          p: 1.5,
          '& > svg': {
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          },
        }}
      >
        {comPrazo && (
          <svg viewBox="0 0 300 300" aria-hidden>
            <Box
              component="rect"
              {...anel}
              sx={{
                stroke: 'color-mix(in srgb, var(--modulo) 20%, transparent)',
              }}
            />
            <Box
              component="rect"
              {...anel}
              pathLength={100}
              strokeLinecap="round"
              strokeDasharray={`${Math.min(100, (restante / VOLTA_DO_ANEL) * 100)} 100`}
              sx={{
                color: cor,
                stroke: 'currentColor',
                '@media (prefers-reduced-motion: no-preference)': {
                  transition: 'stroke-dasharray 1s linear',
                },
              }}
            />
          </svg>
        )}
        <PapelDoQr codigo={codigo} />
      </Box>
      {comPrazo ? (
        <Box
          role="timer"
          aria-label={`Expira em ${relogio(restante)}`}
          sx={{ textAlign: 'center' }}
        >
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Expira em
          </Typography>
          <Typography
            sx={{
              fontSize: { xs: 24, sm: 30 },
              fontWeight: 700,
              lineHeight: 1.1,
              fontVariantNumeric: 'tabular-nums',
              color: acabando ? 'warning.main' : 'text.primary',
              '@keyframes piscar': { '50%': { opacity: 0.62 } },
              '@media (prefers-reduced-motion: no-preference)': {
                animation: acabando ? 'piscar 1s infinite' : 'none',
              },
            }}
          >
            {relogio(restante)}
          </Typography>
        </Box>
      ) : (
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Aponte a câmera do app do seu banco
        </Typography>
      )}
    </>
  );
}

export { PapelDoQr, QrComPrazo };
