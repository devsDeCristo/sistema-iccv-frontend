import { RefObject, useEffect, useRef, useState } from 'react';
import {
  Box,
  ButtonBase,
  IconButton,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Pause, PlayArrow } from '@mui/icons-material';
import { Marca } from '../../../../components/marca';
import {
  IconeEventos,
  IconeIgreja,
  IconeIngresso,
  IconeMembros,
  IconeTesouraria,
} from '../../../../components/iconeDoModulo';
import { COR_DA_MARCA, CORES } from '../../../../themes/cores';
import {
  Figura,
  FiguraDoRodizio,
  RODIZIO,
} from '../../../../components/coroa/figuras';
import type { Frase } from './frases';
import { MotorDaCena, TEMPO_DA_FIGURA } from './motor';

/** O que há no Purim: cada nome mostra a sua figura */
const ABAS = [
  { figura: 'igreja', nome: 'Igreja', Icone: IconeIgreja },
  { figura: 'eventos', nome: 'Eventos', Icone: IconeEventos },
  { figura: 'ingresso', nome: 'Ingressos', Icone: IconeIngresso },
  { figura: 'financeiro', nome: 'Financeiro', Icone: IconeTesouraria },
  { figura: 'comunidade', nome: 'Comunidade', Icone: IconeMembros },
] as const;

export interface CenaDaCoroaProps {
  /** Sem figura, as do sistema passam em rodízio */
  figura?: Figura;
  /** No lugar da frase da figura; definida fora do componente que a passa */
  frase?: Frase;
  /** Os nomes do que há no Purim, para escolher a figura do rodízio */
  comNomes?: boolean;
  nomeNoCracha?: string;
  /** A pessoa entrou: a marca toma a tela até a próxima página chegar */
  entrou?: boolean;
  /** Quantas vezes o envio foi recusado: a cada uma, a figura balança */
  recusas?: number;
}

/**
 * A cena das telas de entrada: as peças da coroa viram as partes do sistema ou
 * o que a pessoa está preenchendo.
 *
 * Aqui ficam os controles e o texto; quem desenha é o `MotorDaCena`. O arquivo
 * é carregado à parte, depois do formulário: quem só quer entrar não espera
 * por ela.
 */
function CenaDaCoroa({
  figura: pedida,
  frase: fraseDaPagina,
  comNomes = false,
  nomeNoCracha = '',
  entrou = false,
  recusas = 0,
  painel,
}: CenaDaCoroaProps & { painel: RefObject<HTMLElement> }) {
  const escuro = useTheme().palette.mode === 'dark';
  const [doRodizio, setDoRodizio] = useState<FiguraDoRodizio>('purim');
  const [parado, setParado] = useState(false);
  const figura = entrou ? 'purim' : (pedida ?? doRodizio);
  const contando = !parado && !pedida && !entrou;

  const cena = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const frase = useRef<HTMLParagraphElement>(null);
  const motor = useRef<MotorDaCena | null>(null);

  useEffect(() => {
    if (!tela.current || !frase.current || !painel.current) return;
    // o traço do nome sai da marca que já está na página: são 20 KB que não
    // precisam vir duas vezes
    const tracoDoNome =
      cena.current
        ?.querySelector('.marca path[fill="currentColor"]')
        ?.getAttribute('d') ?? '';
    // pedida já: a primeira palavra em itálico só apareceria com a letra trocada
    document.fonts
      ?.load("italic 600 40px 'Playfair Display'", 'tempo')
      .catch(() => undefined);

    const novo = new MotorDaCena(
      tela.current,
      frase.current,
      painel.current,
      tracoDoNome,
      () =>
        setDoRodizio(
          (atual) => RODIZIO[(RODIZIO.indexOf(atual) + 1) % RODIZIO.length]
        )
    );
    motor.current = novo;

    const aoMover = (event: PointerEvent) =>
      novo.aponta(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1
      );
    window.addEventListener('pointermove', aoMover, { passive: true });
    return () => {
      window.removeEventListener('pointermove', aoMover);
      novo.destroi();
      motor.current = null;
    };
  }, [painel]);

  useEffect(() => {
    motor.current?.atualiza({
      figura,
      frase: fraseDaPagina,
      contando,
      entrou,
      comNomes,
      nomeNoCracha,
      parado,
      escuro,
    });
  }, [
    figura,
    fraseDaPagina,
    contando,
    entrou,
    comNomes,
    nomeNoCracha,
    parado,
    escuro,
  ]);

  useEffect(() => {
    if (recusas) motor.current?.treme();
  }, [recusas]);

  // a marca do canto só aparece quando não é ela no meio da cena
  const naMarca = figura === 'purim';

  const tom = escuro ? CORES.escuro : CORES.claro;
  // as cores da palavra em destaque: no claro, tons fundos o bastante para ler
  const destaques = escuro
    ? { dourado: COR_DA_MARCA.dourado, coral: '#F58062', lilas: '#C4ADF0' }
    : { dourado: '#A56200', coral: '#C43F1C', lilas: CORES.claro.destaque };
  const italica = {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontStyle: 'italic',
    fontWeight: 600,
    letterSpacing: '-.005em',
  };

  const styles = {
    tela: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      display: 'block',
    },
    cena: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: { xs: 0, md: 'var(--painel)' },
      height: { xs: 312, md: '100%' },
      p: { xs: '20px 16px', md: '24px 20px', lg: '24px 36px' },
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      alignItems: { xs: 'center', md: 'stretch' },
      pointerEvents: 'none',
      transition: 'opacity .5s',
      opacity: entrou ? 0 : 1,
      ...(entrou && { visibility: 'hidden', transition: 'all .5s' }),
    },
    marca: {
      display: 'flex',
      transition: `opacity .5s ${naMarca ? 0 : 0.55}s`,
      opacity: naMarca ? 0 : 1,
    },
    frase: {
      position: 'absolute',
      left: 0,
      right: 0,
      m: 0,
      px: { xs: 1.5, md: 3 },
      textAlign: 'center',
      // título de vitrine, fora da régua das telas: acompanha a largura
      fontSize: {
        xs: 'clamp(15px, 4.87vw, 19px)',
        md: 'clamp(28px, 2.9vw, 44px)',
      },
      lineHeight: { xs: 1.4, md: 1.25 },
      fontWeight: 500,
      letterSpacing: '-.02em',
      whiteSpace: { xs: 'nowrap', md: 'normal' },
      textWrap: 'balance',
      visibility: 'hidden',
      '&.pronta': { visibility: 'visible' },
      '& .palavra': { display: 'inline-block' },
      '& b': { ...italica, lineHeight: 1.25 },
      '& .dourado': { color: destaques.dourado },
      '& .coral': { color: destaques.coral },
      '& .lilas': { color: destaques.lilas },
      '& .lida': {
        position: 'absolute',
        width: '1px',
        height: '1px',
        overflow: 'hidden',
        clipPath: 'inset(50%)',
      },
      '& .cursor': {
        position: 'absolute',
        width: '2px',
        backgroundColor: COR_DA_MARCA.laranja,
        animation: 'cursorDaFrase .9s steps(1) infinite',
      },
      '@keyframes cursorDaFrase': { '55%': { opacity: 0 } },
    },
    abas: {
      display: 'flex',
      justifyContent: comNomes ? 'center' : 'flex-end',
      alignItems: 'flex-start',
      gap: { md: '2px', lg: '6px' },
      // compensa o botão de pausa: os nomes ficam no meio, e não o conjunto
      pl: { md: comNomes ? '42px' : 0 },
      pointerEvents: 'auto',
      position: { xs: 'absolute', md: 'static' },
      top: 10,
      right: 6,
    },
    aba: {
      display: { xs: 'none', md: 'flex' },
      flexDirection: 'column',
      gap: '6px',
      position: 'relative',
      width: { md: 74, lg: 86 },
      minHeight: 70,
      p: '8px 4px 10px',
      borderRadius: 1.5,
      fontFamily: 'inherit',
      fontSize: 13,
      lineHeight: '18px',
      fontWeight: 500,
      color: 'text.secondary',
      transition: 'color .3s',
      '& svg': {
        fontSize: 30,
        overflow: 'visible',
        filter: 'grayscale(1)',
        opacity: 0.55,
        transition:
          'filter .5s, opacity .5s, translate .5s cubic-bezier(.2,.8,.2,1)',
      },
      '&:hover, &[aria-pressed="true"]': { color: 'text.primary' },
      '&:hover svg': { opacity: 0.85 },
      // o traço embaixo enche no tempo que a figura fica na tela
      '&::before, &::after': {
        content: '""',
        position: 'absolute',
        bottom: 2,
        left: '50%',
        width: 30,
        ml: '-15px',
        height: 3,
        borderRadius: '3px',
      },
      '&::before': {
        opacity: 0,
        transition: 'opacity .4s',
        backgroundColor: alpha(CORES.claro.destaqueVivo, 0.2),
      },
      '&::after': {
        backgroundColor: COR_DA_MARCA.laranja,
        transform: 'scaleX(0)',
        transformOrigin: '0 50%',
      },
      '&[aria-pressed="true"]': {
        fontWeight: 600,
        '& svg': { filter: 'none', opacity: 1, translate: '0 -2px' },
        '&::before': { opacity: 1 },
        '&::after': {
          transform: 'none',
          animation: contando ? `encheAba ${TEMPO_DA_FIGURA}s linear` : 'none',
        },
      },
      '&.Mui-focusVisible': {
        outline: `2px solid ${COR_DA_MARCA.dourado}`,
        outlineOffset: 2,
      },
      '@keyframes encheAba': { from: { transform: 'scaleX(0)' } },
      '@media (prefers-reduced-motion: reduce)': {
        '&, & svg': { transition: 'none' },
        '&[aria-pressed="true"]::after': { animation: 'none' },
      },
    },
    pausa: {
      width: { xs: 44, lg: 36 },
      height: { xs: 44, lg: 36 },
      mt: { md: 0.5 },
      color: 'text.secondary',
      '& svg': { fontSize: 20 },
    },
    chegada: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: { xs: 'calc(38% + 146px)', md: 'calc(38% + 214px)' },
      px: 3,
      textAlign: 'center',
      pointerEvents: 'none',
      opacity: entrou ? 1 : 0,
      transform: entrou ? 'none' : 'translateY(16px)',
      transition: 'opacity .6s, transform .8s cubic-bezier(.2,.8,.2,1)',
      transitionDelay: entrou ? '.7s' : '0s',
      '& b': { ...italica, color: destaques.dourado },
    },
  };

  const mostra = (qual: FiguraDoRodizio) => {
    motor.current?.recomecaTempo();
    setDoRodizio(qual);
  };

  return (
    <>
      <Box
        component="canvas"
        ref={tela}
        role="img"
        aria-label={
          comNomes
            ? 'As peças da coroa do Purim se rearranjam e formam a logo do Purim, uma igreja, um calendário, um ingresso, colunas com uma pilha de moedas e pessoas reunidas, e voltam à logo'
            : 'As peças da coroa do Purim se rearranjam e acompanham cada passo'
        }
        sx={styles.tela}
      />

      <Box ref={cena} sx={styles.cena}>
        <Box className="marca" sx={styles.marca}>
          <Marca altura={32} />
        </Box>

        <Box component="p" ref={frase} sx={styles.frase} />

        <Box
          role="group"
          aria-label={comNomes ? 'O que há no Purim' : 'Animação'}
          sx={styles.abas}
        >
          {comNomes &&
            ABAS.map(({ figura: qual, nome, Icone }) => (
              <ButtonBase
                key={qual}
                disableRipple
                aria-pressed={doRodizio === qual}
                onClick={() => mostra(qual)}
                sx={styles.aba}
              >
                <Icone />
                {nome}
              </ButtonBase>
            ))}
          <IconButton
            aria-label={parado ? 'Continuar a animação' : 'Pausar a animação'}
            onClick={() => {
              motor.current?.recomecaTempo();
              setParado(!parado);
            }}
            sx={styles.pausa}
          >
            {parado ? <PlayArrow /> : <Pause />}
          </IconButton>
        </Box>
      </Box>

      <Box aria-hidden={!entrou} role="status" sx={styles.chegada}>
        <Typography
          sx={{
            // o mesmo tamanho de vitrine da frase
            fontSize: { xs: 24, md: 34 },
            fontWeight: 500,
            letterSpacing: '-.02em',
            textWrap: 'balance',
          }}
        >
          Para um <b>tempo</b> como este.
        </Typography>
        <Typography sx={{ mt: 0.75, fontSize: 16, color: tom.textoSuave }}>
          Abrindo o seu painel…
        </Typography>
      </Box>
    </>
  );
}

export default CenaDaCoroa;
