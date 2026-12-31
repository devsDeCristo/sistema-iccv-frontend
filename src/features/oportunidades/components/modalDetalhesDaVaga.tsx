import { ReactNode, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  Theme,
  Typography,
} from '@mui/material';
import { CheckCircle, Close } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { descricaoEmHtml, formatarData, formatarSalario } from '../formulario';
import { PaletaDoCracha, usePaletaDoCracha } from '../paletaDoCracha';
import { OportunidadeDoMembro } from '../types';
import { DescricaoCortada } from './descricaoCortada';
import { DescricaoPaginada } from './descricaoPaginada';
import { LogoDaVaga } from './logoDaVaga';

/** A fita, a argola e o mosquetão que seguram o crachá */
function Fita({ cor }: { cor: string }) {
  return (
    <>
      <Box
        aria-hidden
        sx={{
          flex: 'none',
          width: 30,
          height: 32,
          backgroundColor: cor,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0 5px, rgba(0,0,0,.12) 5px 6px)',
          boxShadow:
            'inset 3px 0 0 rgba(255,255,255,.18), inset -3px 0 0 rgba(0,0,0,.14)',
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          zIndex: 1,
          top: 26,
          width: 26,
          height: 14,
          border: '3px solid #b9bec7',
          borderRadius: 2,
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'relative',
          flex: 'none',
          zIndex: 3,
          width: 14,
          height: 30,
          mt: '-2px',
          borderRadius: '7px',
          background: 'linear-gradient(90deg, #8e949e, #e3e6ea 45%, #a2a8b1)',
          boxShadow: '0 1px 3px rgba(0,0,0,.4)',
        }}
      />
    </>
  );
}

/** "VAGA" (ou outro letreiro) entre dois traços */
function Letreiro({ children }: { children: string }) {
  return (
    <Typography
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        width: '100%',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '.2em',
        textTransform: 'uppercase',
        color: 'text.secondary',
        '&::before, &::after': {
          content: '""',
          flex: 1,
          borderTop: '1px solid',
          borderColor: 'border',
        },
      }}
    >
      {children}
    </Typography>
  );
}

/** Uma das faces do crachá; a escondida sai do teclado e do leitor de tela */
function Face({
  verso = false,
  escondida,
  rotulo,
  paleta,
  onClose,
  children,
}: {
  verso?: boolean;
  escondida: boolean;
  rotulo: string;
  paleta: PaletaDoCracha;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Box
      component="section"
      aria-label={rotulo}
      {...(escondida && { inert: '', 'aria-hidden': true })}
      sx={{
        position: verso ? 'absolute' : 'relative',
        ...(verso
          ? { inset: 0, transform: 'rotateY(180deg)' }
          : { flex: 1, minWidth: 0, minHeight: 0 }),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        px: 2.5,
        pt: 2,
        pb: 2.5,
        borderRadius: 4,
        textAlign: 'center',
        color: 'text.primary',
        backgroundColor: paleta.papel,
        boxShadow: paleta.escuro
          ? `0 0 0 1px ${paleta.linha}, 0 24px 50px rgba(0,0,0,.6)`
          : '0 24px 50px rgba(0,0,0,.4)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <Box
        aria-hidden
        sx={{
          flex: 'none',
          width: 64,
          height: 10,
          borderRadius: '5px',
          backgroundColor: paleta.rasgo,
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,.45)',
        }}
      />
      <IconButton
        onClick={onClose}
        aria-label="Fechar"
        sx={{
          position: 'absolute',
          top: { xs: 0, lg: 8 },
          right: { xs: 0, lg: 8 },
          color: 'text.secondary',
        }}
      >
        <Close />
      </IconButton>
      {children}
    </Box>
  );
}

const botaoSx = {
  display: 'flex',
  flex: 'none',
  gap: 1,
  width: '100%',
  minHeight: 44,
  mt: 0.5,
  borderRadius: 99,
  fontSize: 14,
  fontWeight: 700,
  transition: 'filter .2s, transform .2s',
  '& svg': { fontSize: 20 },
  '&:hover': { filter: 'brightness(1.08)', transform: 'translateY(-1px)' },
  '&.Mui-focusVisible': { outline: '2px solid', outlineOffset: 2 },
};
const botaoVazadoSx = {
  ...botaoSx,
  boxShadow: ({ palette }: Theme) => `inset 0 0 0 1px ${palette.border}`,
};

/**
 * O crachá de uma vaga, com frente e verso. Fica num componente à parte,
 * com `key` da vaga: abrir outra começa de novo, na frente e na página 1.
 */
function Cracha({
  vaga,
  onClose,
}: {
  vaga: OportunidadeDoMembro;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const paleta = usePaletaDoCracha(vaga.cor);
  const html = descricaoEmHtml(vaga.description);
  const [virado, setVirado] = useState(false);
  const [cortou, setCortou] = useState(false);

  const ficha = [
    ['Local', vaga.location],
    ['Salário', formatarSalario(vaga.salario)],
    [
      'Candidaturas até',
      vaga.closesAt ? formatarData(vaga.closesAt) : 'Sem data',
    ],
    ['Publicada em', formatarData(vaga.createdAt)],
  ].filter(([, valor]) => valor);

  return (
    // o par fica centrado: o da frente vai um pouco para a esquerda
    <Box
      sx={{
        position: 'relative',
        left: { sm: -28 },
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'min(620px, 90dvh)',
        perspective: '1400px',
      }}
    >
      {/* o segundo crachá, inclinado atrás e só com o nome; no celular não cabe */}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: '44px 0 0',
          display: { xs: 'none', sm: 'flex' },
          alignItems: 'center',
          justifyContent: 'flex-end',
          pr: 1,
          borderRadius: 4,
          overflow: 'hidden',
          backgroundColor: paleta.fundo,
          boxShadow: '0 24px 50px rgba(0,0,0,.45)',
          transformOrigin: '50% 0',
          transform: 'translateX(18%) rotate(6deg)',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 12,
            left: 'calc(50% - 32px)',
            width: 64,
            height: 10,
            borderRadius: '5px',
            backgroundColor: 'rgba(0,0,0,.35)',
          },
        }}
      >
        {/* 48px: é desenho, e não texto de leitura */}
        <Box
          component="b"
          sx={{
            writingMode: 'vertical-rl',
            fontSize: 48,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: '.02em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            color: alpha('#fff', 0.2),
          }}
        >
          Oportunidade
        </Box>
      </Box>

      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          flex: '0 1 auto',
          minHeight: 0,
          transformOrigin: '50% -40px',
          '@keyframes balancar-cracha': {
            '0%': {
              opacity: 0,
              transform: 'translateY(-32px) rotate(2.5deg)',
            },
            '30%': { opacity: 1, transform: 'rotate(-1.6deg)' },
            '65%': { transform: 'rotate(.8deg)' },
          },
          animation: 'balancar-cracha 1.1s cubic-bezier(.36, .07, .3, 1)',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <Fita cor={paleta.fita} />

        {/* frente e verso giram juntos; a fita fica parada em cima */}
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            flex: '0 1 auto',
            width: '100%',
            minHeight: 'min(440px, calc(90dvh - 48px))',
            mt: '-14px',
            transformStyle: 'preserve-3d',
            transition: 'transform .6s cubic-bezier(.45, .05, .3, 1)',
            transform: virado ? 'rotateY(180deg)' : 'none',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        >
          <Face
            escondida={virado}
            rotulo={`Vaga: ${vaga.title}`}
            paleta={paleta}
            onClose={onClose}
          >
            <Box
              sx={{
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                maxWidth: '100%',
                mt: 1,
              }}
            >
              <LogoDaVaga vaga={vaga} tamanho={36} />
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 800,
                  lineHeight: 1.25,
                  letterSpacing: '.04em',
                  textTransform: 'uppercase',
                  textAlign: 'left',
                  overflowWrap: 'anywhere',
                }}
              >
                {vaga.company}
              </Typography>
            </Box>
            <Typography
              sx={{
                fontSize: 20,
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: '-.01em',
                textTransform: 'uppercase',
                color: paleta.tinta,
              }}
            >
              {vaga.encerrada ? 'Vaga encerrada' : 'Estamos contratando!'}
            </Typography>
            <Letreiro>Vaga</Letreiro>
            <Typography
              component="h2"
              sx={{
                flex: 'none',
                display: '-webkit-box',
                overflow: 'hidden',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: '3',
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 700,
                lineHeight: 1.15,
                letterSpacing: '-.01em',
                overflowWrap: 'anywhere',
              }}
            >
              {vaga.title}
            </Typography>

            <DescricaoCortada
              html={html}
              paleta={paleta}
              cortada={cortou}
              onCortou={setCortou}
            />
            {cortou && (
              <Button
                size="small"
                onClick={() => setVirado(true)}
                sx={{ flex: 'none', color: paleta.tinta }}
              >
                Ver mais
              </Button>
            )}

            <Box
              component="dl"
              sx={{ flex: 'none', width: '100%', m: 0, mt: 'auto' }}
            >
              {ficha.map(([rotulo, valor]) => (
                <Box
                  key={rotulo}
                  sx={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    py: 0.5,
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    fontSize: 13,
                    lineHeight: '20px',
                    '& dt': { flex: 'none', color: 'text.secondary' },
                    '& dd': {
                      m: 0,
                      fontWeight: 700,
                      textAlign: 'right',
                      overflowWrap: 'anywhere',
                    },
                  }}
                >
                  <dt>{rotulo}</dt>
                  <dd>{valor}</dd>
                </Box>
              ))}
            </Box>

            {(vaga.interessei || !vaga.encerrada) && (
              <ButtonBase
                onClick={() =>
                  navigate(`/oportunidades/${vaga.id}/candidatura`)
                }
                sx={
                  vaga.interessei
                    ? botaoVazadoSx
                    : {
                        ...botaoSx,
                        color: paleta.sobreAFita,
                        backgroundColor: paleta.fita,
                        ...(paleta.escuro && {
                          boxShadow: '0 0 0 1px rgba(255,255,255,.16)',
                        }),
                      }
                }
              >
                {vaga.interessei && <CheckCircle />}
                {vaga.interessei ? 'Ver candidatura' : 'Candidatar-me'}
              </ButtonBase>
            )}
          </Face>

          <Face
            verso
            escondida={!virado}
            rotulo={`Descrição da vaga ${vaga.title}`}
            paleta={paleta}
            onClose={onClose}
          >
            <Letreiro>Sobre a vaga</Letreiro>
            <DescricaoPaginada html={html} paleta={paleta} />
            <ButtonBase onClick={() => setVirado(false)} sx={botaoVazadoSx}>
              Voltar ao crachá
            </ButtonBase>
          </Face>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Os detalhes de uma vaga como um crachá de "estamos contratando": só o
 * crachá sobre o fundo escurecido, com o botão dentro. Fecha no X, no Esc ou
 * clicando fora.
 *
 * Na frente, a descrição até onde couber; "Ver mais" vira o crachá, e o verso
 * mostra o texto inteiro em páginas do tamanho dele. A fita, os destaques e o
 * botão pegam a cor da logo (`vaga.cor`, tirada quando a imagem sobe).
 */
export function ModalDetalhesDaVaga({
  vaga,
  onClose,
}: {
  vaga: OportunidadeDoMembro | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!vaga}
      onClose={onClose}
      aria-label={vaga ? `Vaga: ${vaga.title}` : undefined}
      // o crachá de trás passa da caixa do Dialog
      sx={{ '& .MuiDialog-container': { overflow: 'hidden' } }}
      PaperProps={{
        sx: {
          '&&': { maxWidth: 'none', maxHeight: 'none' },
          width: 'min(380px, calc(100% - 32px))',
          m: 0,
          overflow: 'visible',
          background: 'none',
          boxShadow: 'none',
        },
      }}
    >
      {vaga && <Cracha key={vaga.id} vaga={vaga} onClose={onClose} />}
    </Dialog>
  );
}
