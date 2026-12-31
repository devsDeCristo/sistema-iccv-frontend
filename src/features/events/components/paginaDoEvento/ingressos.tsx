import { forwardRef, ReactNode } from 'react';
import { Box, ButtonBase, Typography, useTheme } from '@mui/material';
import {
  ArrowForward,
  Check,
  ConfirmationNumberOutlined,
  Lock,
} from '@mui/icons-material';
import { CARVAO } from '../../../../themes/cores';
import {
  IngressoDoEvento,
  SituacaoDosIngressos,
} from '../../useIngressosDoEvento';
import { furos } from '../ingresso';
import { AvisoDeFechado } from './avisoDeFechado';
import { BotaoDoEvento } from './botao';
import {
  anima,
  cartao,
  comARolagem,
  LETRA_DE_CARTAZ,
  tituloDaParte,
} from './estilos';

const RAIO_DO_FURO = 7;
/** Nome comprido vai na linha de cima, com a situação embaixo */
const NOME_COMPRIDO = 22;

/** O código de barras de enfeite do canhoto, em pé: listras de 26 em 26px */
const CODIGO_DE_BARRAS = `linear-gradient(${[
  [0, 2],
  [3, 4],
  [6, 9],
  [10, 11],
  [13, 15],
  [16, 17],
  [20, 21],
  [22, 24],
]
  .map(
    ([de, ate], i, listras) =>
      `currentColor ${de}px ${ate}px, transparent ${ate}px ${listras[i + 1]?.[0] ?? 26}px`
  )
  .join(', ')})`;

/** Os ingressos se revezam nas cores do evento, com um neutro no meio */
const useCoresDosIngressos = () => {
  const escuro = useTheme().palette.mode === 'dark';
  return {
    rodizio: [
      { fundo: 'var(--terciaria)', texto: 'var(--sobreTerciaria)' },
      { fundo: 'var(--secundaria)', texto: 'var(--sobreSecundaria)' },
      { fundo: 'var(--primaria)', texto: 'var(--sobrePrimaria)' },
      escuro
        ? { fundo: '#fff', texto: CARVAO }
        : { fundo: '#2B2636', texto: '#fff' },
    ],
    fechado: escuro
      ? { fundo: '#47444E', texto: '#fff' }
      : { fundo: '#E9E3EC', texto: '#3F3949' },
  };
};

interface IngressoProps {
  ingresso: IngressoDoEvento;
  cores: { fundo: string; texto: string };
  /** A pessoa já está neste */
  meu: boolean;
  onClick: () => void;
}

/** Um tipo de ingresso; aberto, o ingresso inteiro é o botão */
function Ingresso({ ingresso, cores, meu, onClick }: IngressoProps) {
  const { nome, estado, situacao, vagas, tomado } = ingresso;
  const aberto = estado === 'aberto';
  const comprido = nome.length > NOME_COMPRIDO || estado === 'agendado';

  const styles = {
    ingresso: {
      display: 'flex',
      alignItems: 'stretch',
      width: '100%',
      minHeight: comprido ? 70 : 56,
      color: cores.texto,
      textAlign: 'left',
      ...comARolagem('chegarDoLado', 'entry 0% entry 80%'),
      // o canhoto se solta pelo picote, preso no pé
      '&:hover .canhoto, &.Mui-focusVisible .canhoto': aberto
        ? { transform: 'rotate(-7deg)' }
        : {},
      '&.Mui-focusVisible': {
        outline: '2px solid var(--titulo)',
        outlineOffset: 3,
        borderRadius: '10px',
      },
    },
    canhoto: {
      position: 'relative',
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      width: 38,
      borderRadius: '9px 0 0 9px',
      borderRight: `2px dashed color-mix(in srgb, ${cores.texto} 32%, transparent)`,
      backgroundColor: cores.fundo,
      transformOrigin: '100% 100%',
      transition: 'transform .25s',
      ...furos('direita', RAIO_DO_FURO),
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: '9px 8px',
        backgroundImage: CODIGO_DE_BARRAS,
        backgroundSize: '100% 26px',
        opacity: aberto && !meu ? 1 : 0.3,
      },
    },
    selo: {
      position: 'relative',
      boxSizing: 'border-box',
      width: 28,
      height: 28,
      p: 0.5,
      borderRadius: '50%',
      backgroundColor: meu ? '#25D366' : CARVAO,
      color: meu ? '#07130C' : '#fff',
      boxShadow: '0 0 0 1.5px rgba(255, 255, 255, .5)',
    },
    corpo: {
      flex: 1,
      minWidth: 0,
      display: 'grid',
      gridTemplateColumns: comprido ? '1fr' : 'minmax(0, 1fr) auto',
      alignItems: 'center',
      alignContent: 'center',
      gap: '6px 10px',
      px: 1.5,
      py: 1,
      borderRadius: '0 9px 9px 0',
      backgroundColor: cores.fundo,
      ...furos('esquerda', RAIO_DO_FURO),
    },
    nome: {
      fontFamily: LETRA_DE_CARTAZ,
      fontSize: { xs: 18, md: 20 },
      fontWeight: 800,
      lineHeight: 1,
      textTransform: 'uppercase',
      overflowWrap: 'anywhere',
    },
    situacao: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 0.5,
      fontSize: { xs: 13, md: 14 },
      fontWeight: 600,
      lineHeight: 1.2,
      whiteSpace: 'nowrap',
      '& i': {
        fontFamily: LETRA_DE_CARTAZ,
        fontSize: 24,
        fontStyle: 'normal',
        fontWeight: 900,
        lineHeight: 0.8,
      },
    },
    barra: {
      gridColumn: '1 / -1',
      height: 4,
      borderRadius: 99,
      overflow: 'hidden',
      backgroundColor: `color-mix(in srgb, ${cores.texto} 16%, transparent)`,
      '& i': {
        display: 'block',
        width: `${tomado ?? 0}%`,
        height: '100%',
        borderRadius: 99,
        backgroundColor: cores.texto,
        ...anima('encher 1s .3s cubic-bezier(.2, .8, .2, 1) backwards'),
      },
    },
  };

  const quanto = vagas ? `${vagas} ${situacao}` : situacao;
  const dentro = (
    <>
      <Box aria-hidden className="canhoto" sx={styles.canhoto}>
        {/* ainda vai abrir, ou já fechou: o cadeado tranca o código */}
        {meu ? (
          <Check sx={styles.selo} />
        ) : (
          !aberto && <Lock sx={styles.selo} />
        )}
      </Box>
      <Box sx={styles.corpo}>
        <Box component="strong" sx={styles.nome}>
          {nome}
        </Box>
        <Box component="span" sx={styles.situacao}>
          {vagas && <i>{vagas}</i>}
          {situacao}
        </Box>
        {/* número sozinho não diz se 20 vagas é muito ou pouco */}
        {tomado !== undefined && (
          <Box component="span" sx={styles.barra}>
            <i />
          </Box>
        )}
      </Box>
    </>
  );

  // fechado não leva à inscrição: lá ele também não abre
  if (!aberto) return <Box sx={styles.ingresso}>{dentro}</Box>;
  return (
    <ButtonBase
      disableRipple
      aria-label={`Inscrever-se em ${nome}, ${quanto}`}
      onClick={onClick}
      sx={styles.ingresso}
    >
      {dentro}
    </ButtonBase>
  );
}

/** Três ingressos em branco, no lugar dos que ainda não existem */
function IngressosEmBranco() {
  const linha = 'color-mix(in srgb, currentColor 24%, transparent)';
  return (
    <Box>
      <Box aria-hidden sx={{ display: 'grid', gap: 1.25 }}>
        {[1, 0.7, 0.42].map((opacity) => (
          <Box
            key={opacity}
            sx={{
              height: 50,
              opacity,
              borderRadius: '10px',
              border: `2px dashed ${linha}`,
              backgroundImage: `linear-gradient(90deg, transparent 46px, ${linha} 46px 48px, transparent 48px)`,
            }}
          />
        ))}
      </Box>
      <Typography sx={{ mt: 2, fontSize: 16, lineHeight: 1.5 }}>
        As inscrições deste evento ainda não foram abertas.
      </Typography>
    </Box>
  );
}

/** Quem já entrou vê isso antes da lista, para não se inscrever duas vezes */
function AvisoDeInscrito({
  naEspera,
  onde,
  onVerIngresso,
}: {
  naEspera: boolean;
  onde: string;
  /** Sem ele, o ingresso ainda não chegou do servidor */
  onVerIngresso?: () => void;
}) {
  const escuro = useTheme().palette.mode === 'dark';
  const cor = naEspera ? '#4C9BE8' : '#25D366';
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        alignItems: 'center',
        columnGap: 1.5,
        mb: 2,
        px: 2,
        pt: 1.5,
        pb: onVerIngresso ? 0.5 : 1.5,
        borderRadius: '14px',
        backgroundColor: `color-mix(in srgb, ${cor} 13%, ${escuro ? '#272232' : '#fff'})`,
        boxShadow: `inset 0 0 0 1.5px ${cor}`,
      }}
    >
      <Check
        sx={{
          boxSizing: 'border-box',
          width: 38,
          height: 38,
          p: 1,
          borderRadius: '50%',
          backgroundColor: cor,
          color: '#07130C',
        }}
      />
      <Box sx={{ fontSize: 14, lineHeight: 1.3, color: 'text.secondary' }}>
        <Box
          component="strong"
          sx={{ display: 'block', fontSize: 16, color: 'text.primary' }}
        >
          {naEspera ? 'Você está na lista de espera' : 'Você está inscrito'}
        </Box>
        {onde}
      </Box>
      {onVerIngresso && (
        <ButtonBase
          disableRipple
          onClick={onVerIngresso}
          sx={{
            gridColumn: 2,
            justifySelf: 'start',
            gap: 0.75,
            minHeight: { xs: 44, lg: 40 },
            color: 'text.primary',
            fontSize: 14,
            fontWeight: 700,
            textDecoration: 'underline',
            textDecorationThickness: 2,
            textUnderlineOffset: '5px',
            '& svg': { fontSize: 18, transition: 'translate .2s' },
            '&:hover svg': { translate: '4px 0' },
          }}
        >
          Ver meu ingresso
          <ArrowForward />
        </ButtonBase>
      )}
    </Box>
  );
}

interface IngressosProps {
  situacao: SituacaoDosIngressos;
  /** Os grupos em que a pessoa está, e se é só na lista de espera */
  meus: { id?: string; name: string }[];
  naEspera: boolean;
  onVerIngresso?: () => void;
  /** Com o id, a inscrição abre com o ingresso já escolhido */
  onInscrever: (idDoIngresso?: string) => void;
  /** Os botões de WhatsApp de quem está inscrito e o de próximos eventos */
  children?: ReactNode;
}

/** A coluna dos ingressos: o que existe, quanto ainda cabe e por onde entrar */
const Ingressos = forwardRef<HTMLElement, IngressosProps>(function Ingressos(
  { situacao, meus, naEspera, onVerIngresso, onInscrever, children },
  ref
) {
  const theme = useTheme();
  const cores = useCoresDosIngressos();
  const { ingressos, podeSeInscrever, motivo, abertura, acabou } = situacao;
  const idsMeus = new Set(meus.map(({ id }) => id));

  return (
    <Box
      component="section"
      ref={ref}
      sx={{
        ...cartao(theme),
        gridArea: 'ingressos',
        position: { md: 'sticky' },
        top: 'calc(var(--barra) + 16px)',
        scrollMarginTop: 'calc(var(--barra) + 16px)',
        px: { xs: 2, md: 2.25 },
        py: 2.5,
      }}
    >
      <Typography component="h2" sx={{ ...tituloDaParte, mb: 2 }}>
        {podeSeInscrever ? 'Escolha seu ingresso' : 'Ingressos'}
      </Typography>

      {meus.length > 0 && (
        <AvisoDeInscrito
          naEspera={naEspera}
          onde={meus.map(({ name }) => name).join(', ')}
          onVerIngresso={onVerIngresso}
        />
      )}

      {ingressos.length ? (
        <Box sx={{ display: 'grid', gap: 1.25 }}>
          {ingressos.map((ingresso, i) => (
            <Ingresso
              key={ingresso.id}
              ingresso={ingresso}
              cores={
                ingresso.estado === 'aberto'
                  ? cores.rodizio[i % cores.rodizio.length]
                  : cores.fechado
              }
              meu={!naEspera && idsMeus.has(ingresso.id)}
              onClick={() => onInscrever(ingresso.id)}
            />
          ))}
        </Box>
      ) : (
        <IngressosEmBranco />
      )}

      <Box sx={{ display: 'grid', gap: 1.25, mt: 2 }}>
        {podeSeInscrever ? (
          <BotaoDoEvento
            largo
            Icone={ConfirmationNumberOutlined}
            onClick={() => onInscrever()}
          >
            Inscreva-se
          </BotaoDoEvento>
        ) : (
          !acabou && <AvisoDeFechado noPapel>{motivo}</AvisoDeFechado>
        )}
        {abertura && (
          <Typography
            sx={{
              px: 0.5,
              fontSize: 14,
              lineHeight: 1.45,
              color: 'text.secondary',
            }}
          >
            Deixe esta página aberta: os ingressos liberam sozinhos na hora.
          </Typography>
        )}
        {children}
      </Box>
    </Box>
  );
});

export { Ingressos };
