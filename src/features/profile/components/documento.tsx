import { MouseEvent, ReactNode } from 'react';
import { Avatar, Box, keyframes, Skeleton, Typography } from '@mui/material';
import { PhotoCameraOutlined } from '@mui/icons-material';
import { SimboloCarregando } from '../../../components/loading';
import { Marca } from '../../../components/marca';
import { iniciais } from '../../../components/quadrante/pessoas';
import { formatCPF, semAcento } from '../../../utils';
import { ChavePendurada } from './chaves';
import { Argola, Couro } from './couro';
import { LinhasDeSeguranca } from './linhasDeSeguranca';

const balanca = keyframes({
  '0%': { transform: 'rotate(16deg)' },
  '30%': { transform: 'rotate(-10deg)' },
  '55%': { transform: 'rotate(6deg)' },
  '78%': { transform: 'rotate(-2.5deg)' },
});
const revela = keyframes({
  from: { filter: 'brightness(2.4) saturate(0) blur(3px)' },
});

const umaLinha = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

interface DocumentoProps {
  /** Vazios enquanto o cadastro não chega */
  nome?: string;
  email?: string;
  cpf?: string;
  /** Já em dd/mm/aaaa */
  nascimento?: string;
  foto?: string;
  enviandoFoto: boolean;
  onTrocarFoto: (evento: MouseEvent<HTMLElement>) => void;
  /** O lado das chaves, na aba de segurança */
  noVerso: boolean;
  /** Tem conta Google vinculada; `undefined` quando o sistema não usa Google */
  google?: boolean;
}

/**
 * O cadastro em forma de documento, que acompanha o que se digita. A frente
 * são os dados e o verso, as chaves da conta: a aba escolhe o lado. As cores
 * são as mesmas no claro e no escuro.
 */
function Documento({
  nome,
  email,
  cpf,
  nascimento,
  foto,
  enviandoFoto,
  onTrocarFoto,
  noVerso,
  google,
}: DocumentoProps) {
  const lado = (escondido: boolean) => ({
    position: 'absolute' as const,
    inset: 0,
    overflow: 'hidden',
    borderRadius: '14px',
    backfaceVisibility: 'hidden' as const,
    boxShadow: '0 14px 30px -14px rgba(50, 14, 26, .55)',
    // depois de virar, o lado de trás sai do Tab e do leitor de tela
    visibility: escondido ? ('hidden' as const) : ('visible' as const),
    transition: `visibility 0s ${escondido ? '.4s' : '0s'}`,
  });

  const osso = (largura: number) => (
    <Skeleton
      width={largura}
      sx={{ backgroundColor: 'rgba(138, 51, 72, .22)' }}
    />
  );

  const chave = (rotulo: string, desenho: ReactNode) => (
    <Box
      sx={{
        display: 'grid',
        justifyItems: 'center',
        alignContent: 'start',
        gap: 0.5,
        fontSize: 12,
        lineHeight: 1.3,
        textAlign: 'center',
        '& svg': {
          width: 53,
          height: 125,
          ...(noVerso && {
            animation: `${balanca} 1.4s .35s cubic-bezier(.3,.6,.4,1) backwards`,
          }),
        },
      }}
    >
      {desenho}
      {rotulo}
    </Box>
  );

  return (
    <Box
      component="section"
      aria-label="O seu documento"
      sx={{
        width: '100%',
        maxWidth: 358,
        justifySelf: 'center',
        perspective: '1200px',
        '@media (prefers-reduced-motion: reduce)': {
          '& *': {
            animation: 'none !important',
            transition: 'none !important',
          },
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          aspectRatio: '320 / 202',
          transformStyle: 'preserve-3d',
          transition: 'transform .8s cubic-bezier(.35,.1,.2,1)',
          transform: noVerso ? 'rotateY(180deg)' : 'none',
        }}
      >
        <Box
          sx={{
            ...lado(noVerso),
            color: '#2B1219',
            background:
              'linear-gradient(140deg, #FBF1EA, #F4E1DD 55%, #F2DFC6) #F2DFC6',
          }}
        >
          <LinhasDeSeguranca
            de="documento"
            cores={['#8A3348', '#B97A14']}
            sx={{ opacity: 0.3 }}
          />
          <Box
            component="header"
            sx={{
              position: 'absolute',
              inset: '0 0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: 32,
              px: 2,
              fontSize: 12,
              color: '#FBF1EA',
              background: 'linear-gradient(90deg, #6E2437, #8A3348)',
            }}
          >
            <Marca altura={18} sx={{ color: 'inherit' }} />
            Cadastro
          </Box>

          <Box
            component="button"
            type="button"
            title="Trocar foto"
            aria-label="Trocar foto"
            aria-haspopup="menu"
            disabled={!nome || enviandoFoto}
            onClick={onTrocarFoto}
            sx={{
              position: 'absolute',
              left: 16,
              top: 44,
              width: 84,
              height: 112,
              p: '3px',
              border: 0,
              borderRadius: '6px',
              cursor: 'pointer',
              backgroundColor: '#fff',
              boxShadow: '0 2px 8px rgba(50, 14, 26, .34)',
              '&:focus-visible': {
                outline: '2px solid #8A3348',
                outlineOffset: 2,
              },
              '&:hover .camera': { scale: '1.1' },
            }}
          >
            {nome ? (
              <Avatar
                variant="rounded"
                // '/' faz a foto que falta cair nas iniciais
                src={foto || '/'}
                alt="Sua foto"
                sx={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '4px',
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#6E2437',
                  background: 'linear-gradient(160deg, #EBC9CC, #D9A3AB)',
                  '& img': {
                    objectPosition: '50% 20%',
                    ...(enviandoFoto && {
                      animation: `${revela} 1.7s ease-out`,
                    }),
                  },
                }}
              >
                {iniciais(nome)}
              </Avatar>
            ) : (
              <Skeleton
                variant="rounded"
                height="100%"
                sx={{ backgroundColor: 'rgba(138, 51, 72, .22)' }}
              />
            )}
            {enviandoFoto && (
              <Box
                role="status"
                aria-label="Enviando a foto"
                sx={{
                  position: 'absolute',
                  inset: 3,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(40, 10, 20, .55)',
                }}
              >
                <SimboloCarregando tamanho={32} />
              </Box>
            )}
            <Box
              className="camera"
              sx={{
                position: 'absolute',
                right: -8,
                bottom: -8,
                display: 'grid',
                placeItems: 'center',
                width: 32,
                height: 32,
                border: '2px solid #fff',
                borderRadius: '50%',
                color: '#fff',
                backgroundColor: '#8A3348',
                transition: 'scale .25s',
                '& svg': { fontSize: 16 },
              }}
            >
              <PhotoCameraOutlined />
            </Box>
          </Box>

          <Box
            sx={{
              position: 'absolute',
              left: 120,
              right: 16,
              top: 44,
              height: 112,
              display: 'grid',
              // com o nome em duas linhas, cabe justo
              alignContent: 'space-between',
              fontSize: 12,
              '& dt': { lineHeight: 1, color: '#6B4650' },
              '& dd': {
                m: 0,
                fontSize: 13,
                lineHeight: 1.3,
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              },
            }}
          >
            <Box
              component="strong"
              sx={{
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: 2,
                overflow: 'hidden',
                fontSize: 16,
                lineHeight: 1.15,
                overflowWrap: 'anywhere',
              }}
            >
              {nome ?? osso(120)}
            </Box>
            <Box
              component="span"
              title={email}
              sx={{ ...umaLinha, lineHeight: '16px', color: '#5B3640' }}
            >
              {email ?? osso(152)}
            </Box>
            <Box component="dl" sx={{ m: 0 }}>
              <div>
                <dt>CPF</dt>
                <dd>{cpf ? formatCPF(cpf) : osso(96)}</dd>
              </div>
              <div>
                <dt>Nascimento</dt>
                <dd>{nome ? nascimento || '—' : osso(72)}</dd>
              </div>
            </Box>
          </Box>

          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              right: 16,
              bottom: 44,
              display: 'grid',
              placeItems: 'center',
              width: 44,
              height: 44,
              // o selo holográfico: a cor gira, a marca fica
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background:
                  'conic-gradient(from 20deg, #F7C9D2, #F6E3A8, #C9E7D3, #BFD8F2, #DCC6F2, #F7C9D2)',
                transition: 'rotate 1.2s cubic-bezier(.3,.7,.3,1), filter .6s',
              },
              'section:hover > * > * > &::before': {
                rotate: '150deg',
                filter: 'saturate(1.8)',
              },
            }}
          >
            <Marca soCoroa altura={22} sx={{ position: 'relative' }} />
          </Box>

          {/* a faixa de leitura, só pelo desenho */}
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: 'auto 0 0',
              height: 32,
              px: 2,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
              fontSize: 12,
              fontWeight: 500,
              lineHeight: '32px',
              letterSpacing: '.12em',
              color: '#4A1626',
              backgroundColor: 'rgba(255, 255, 255, .5)',
            }}
          >
            {semAcento(nome ?? '')
              .toUpperCase()
              .replace(/[^A-Z]+/g, '<')
              .padEnd(40, '<')}
          </Box>
        </Box>

        <Couro sx={{ ...lado(!noVerso), transform: 'rotateY(180deg)' }}>
          <Typography
            sx={{
              position: 'relative',
              px: 2,
              pt: 1.5,
              fontSize: 14,
              fontWeight: 600,
              lineHeight: '20px',
              color: 'inherit',
            }}
          >
            O que abre a sua conta
          </Typography>
          <Box
            sx={{
              position: 'absolute',
              inset: '40px 16px 12px',
              display: 'grid',
              gridAutoFlow: 'column',
              gridAutoColumns: '1fr',
              gap: 1.5,
            }}
          >
            <Argola />
            {chave('CPF e senha', <ChavePendurada de="purim" />)}
            {google !== undefined &&
              chave(
                google ? 'Google' : 'Google: não vinculada',
                <ChavePendurada de="google" vaga={!google} />
              )}
          </Box>
        </Couro>
      </Box>
    </Box>
  );
}

export { Documento };
