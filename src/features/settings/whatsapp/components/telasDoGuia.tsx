import { ReactNode } from 'react';
import { Box, keyframes, SxProps } from '@mui/material';
import { ArrowBack, WhatsApp } from '@mui/icons-material';
import { QRCodeSVG } from 'qrcode.react';
import { cantos } from './cantos';

const VERDE = '#1c6b55';
const APPS = [
  '#c9b8e8',
  '#f0c9a8',
  '#a9c7e6',
  '#e6b3ad',
  '#b9d6b0',
  'whatsapp',
  '#e8d79a',
  '#b7b3c6',
  '#9fcfca',
  '#f0c9a8',
  '#a9c7e6',
  '#e6b3ad',
];
const QUIETO = '@media (prefers-reduced-motion: reduce)';

const entra = keyframes`
  from { opacity: 0; transform: translateX(24px) }
`;
const toque = keyframes`
  0% { transform: scale(.5); opacity: 0 }
  30% { opacity: 1 }
  100% { transform: scale(1.35); opacity: 0 }
`;
const leitura = keyframes`
  to { transform: translateY(112px) }
`;

/** Onde a pessoa toca */
const Toque = () => (
  <Box
    component="em"
    sx={{
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: 34,
      height: 34,
      m: '-17px',
      borderRadius: '50%',
      border: '2px solid #f26b4a',
      background: 'rgb(242 107 74 / .22)',
      animation: `${toque} 1.5s ease-out infinite`,
      [QUIETO]: { animation: 'none' },
    }}
  />
);

const Tela = ({ children, sx }: { children: ReactNode; sx?: SxProps }) => (
  <Box
    sx={{
      height: '100%',
      p: '22px 12px 12px',
      textAlign: 'center',
      fontSize: 12,
      lineHeight: 1.35,
      color: '#2b2630',
      background: '#fbf8f3',
      animation: `${entra} .5s cubic-bezier(.3,.8,.3,1)`,
      [QUIETO]: { animation: 'none' },
      ...sx,
    }}
  >
    {children}
  </Box>
);

const Cabecalho = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 0.25,
      ml: -0.5,
      mb: 1.25,
      fontSize: 13,
      fontWeight: 600,
      whiteSpace: 'nowrap',
      '& svg': { fontSize: 16 },
    }}
  >
    <ArrowBack />
    {children}
  </Box>
);

/** As conversas de enfeite no pé da tela */
const Linhas = ({ quantas }: { quantas: number }) => (
  <Box sx={{ display: 'grid', gap: 1.25, mt: 2.25 }}>
    {Array.from({ length: quantas }, (_, i) => (
      <Box
        key={i}
        sx={{
          height: 30,
          background:
            'linear-gradient(#ddd3c6, #ddd3c6) 38px 8px / 60% 5px no-repeat, linear-gradient(#e6ddd1, #e6ddd1) 38px 18px / 42% 5px no-repeat, radial-gradient(circle at 15px 15px, #d5c9ba 11px, transparent 11.5px)',
        }}
      />
    ))}
  </Box>
);

/** Abrir o WhatsApp */
export const TelaInicial = () => (
  <Tela
    sx={{
      px: 1.75,
      background: 'linear-gradient(160deg, #4c3b63, #8a5a50 60%, #c98d5d)',
    }}
  >
    <Box sx={{ mb: 1.75, fontSize: 24, fontWeight: 600, color: '#fff' }}>
      9:41
    </Box>
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '12px 10px',
        '& > i': {
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          aspectRatio: '1',
          borderRadius: '28%',
          color: '#fff',
        },
      }}
    >
      {APPS.map((cor, i) =>
        cor === 'whatsapp' ? (
          <i
            key={i}
            style={{
              background: '#23a35f',
              boxShadow: '0 0 0 2px rgb(255 255 255 / .8)',
            }}
          >
            <WhatsApp sx={{ fontSize: 22 }} />
            <Toque />
          </i>
        ) : (
          <i
            key={i}
            style={{
              background: `linear-gradient(rgb(255 255 255 / .28), transparent), ${cor}`,
            }}
          />
        )
      )}
    </Box>
  </Tela>
);

/** Aparelhos conectados → Conectar um aparelho (ou com o número) */
export const TelaDeAparelhos = ({ peloNumero }: { peloNumero: boolean }) => (
  <Tela>
    <Box sx={{ textAlign: 'left', color: VERDE }}>Configurações</Box>
    <Cabecalho>Aparelhos conectados</Cabecalho>
    <Box
      component="svg"
      viewBox="0 0 96 48"
      sx={{
        width: 96,
        height: 48,
        fill: 'none',
        stroke: VERDE,
        strokeWidth: 2.4,
        strokeLinecap: 'round',
        // no celular o aparelho aparece cortado: o botão tem de caber
        display: { xs: 'none', sm: 'inline' },
      }}
    >
      <rect x="16" y="5" width="50" height="32" rx="4" />
      <path d="M8 41h66M72 39h5" />
      <rect x="66" y="14" width="17" height="29" rx="4" fill="#d9f5cb" />
    </Box>
    <Box
      sx={{
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        mt: 1.25,
        minHeight: 32,
        borderRadius: 4,
        fontWeight: 600,
        color: peloNumero ? VERDE : '#fff',
        background: peloNumero ? '#d5e6dd' : VERDE,
      }}
    >
      Conectar um aparelho
      {!peloNumero && <Toque />}
    </Box>
    {peloNumero && (
      <Box
        sx={{
          position: 'relative',
          mt: 1,
          p: '6px 4px',
          fontWeight: 600,
          color: VERDE,
        }}
      >
        Conectar com número de telefone
        <Toque />
      </Box>
    )}
    <Linhas quantas={2} />
  </Tela>
);

/** A câmera lendo o código desta página */
export const TelaDaCamera = ({ qr }: { qr?: string | null }) => (
  <Tela
    sx={{
      display: 'grid',
      justifyItems: 'center',
      alignContent: 'start',
      pt: { xs: 4.25, sm: 6.5 },
      fontSize: 13,
      color: '#fff',
      background: 'radial-gradient(circle at 50% 36%, #4a4553, #17151d 72%)',
    }}
  >
    <Box
      sx={{
        position: 'relative',
        width: 132,
        height: 132,
        p: 1.75,
        mb: 2.25,
        ...cantos('#fff'),
        '& > svg': {
          display: 'block',
          width: '100%',
          height: '100%',
          p: 0.75,
          borderRadius: 0.5,
          background: '#fff',
          opacity: qr ? 1 : 0.42,
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          left: 6,
          right: 6,
          top: 8,
          height: 3,
          borderRadius: '2px',
          background: '#58e0a4',
          boxShadow: '0 0 10px #58e0a4',
          animation: `${leitura} 2.4s ease-in-out infinite alternate`,
          [QUIETO]: { animation: 'none' },
        },
      }}
    >
      <QRCodeSVG value={qr ?? 'Purim'} />
    </Box>
    Aponte a câmera
  </Tela>
);

/** O número que está sendo conectado, enquanto a pessoa digita ao lado */
export const TelaDoNumero = ({ numero }: { numero: string }) => (
  <Tela>
    <Box
      sx={{
        display: 'grid',
        placeItems: 'center',
        width: 64,
        height: 64,
        m: '6px auto 10px',
        borderRadius: '50%',
        color: VERDE,
        background: '#d9f5cb',
      }}
    >
      <WhatsApp sx={{ fontSize: 30 }} />
    </Box>
    Seu número
    <Box sx={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>
      {numero || '+55 44 …'}
    </Box>
    <Linhas quantas={3} />
  </Tela>
);

/** Os oito quadros onde entra o código desta página */
export const TelaDoCodigo = ({ codigo }: { codigo: string }) => (
  <Tela>
    <Cabecalho>Digite o código</Cabecalho>
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 1,
        '& > span': {
          display: 'grid',
          placeItems: 'center',
          height: 38,
          borderRadius: 2,
          border: `1.5px solid ${codigo ? VERDE : '#cbbfb0'}`,
          fontSize: 16,
          fontWeight: 600,
          color: VERDE,
          background: '#fff',
        },
      }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i}>{codigo[i]}</span>
      ))}
    </Box>
    <Linhas quantas={2} />
  </Tela>
);
