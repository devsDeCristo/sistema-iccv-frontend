import { CSSProperties, FocusEvent, useEffect, useRef } from 'react';
import { alpha, Box, Theme, Typography, useTheme } from '@mui/material';
import { Event } from '../../admin/events/types';
import { PilulasDosAnos } from '../../events/components/pilulasDosAnos';
import { tonsDoEvento } from '../../events/identidadeDoEvento';
import { useSecaoAtual } from '../../events/useSecaoAtual';
import { corDoModulo } from '../../../constants/identidadeDosModulos';
import { jeitoDeRolar } from '../../../utils/rolagem';
import { InscricaoNoEvento } from '../types';
import { EventCard } from './eventCard';
import type { Ramo } from './ramo';

export type ItemDoHistorico = { payment: InscricaoNoEvento; event?: Event };
export type GrupoDoHistorico = {
  titulo: string;
  /** Os que ainda vêm (ou não têm data) ficam antes da marca de hoje */
  passado: boolean;
  itens: ItemDoHistorico[];
};

/** Daqui para cima há largura para ingressos dos dois lados da linha */
const DOIS_LADOS = '@media (min-width: 1316px)';
const CELULAR = '@media (max-width: 599.95px)';

const PEDACOS_DO_ALGARISMO = Array.from({ length: 20 }, (_, i) => i % 10);

/** O ano, com os algarismos dando uma volta quando a linha chega nele */
function AnoQueGira({ ano }: { ano: string }) {
  return (
    <>
      <span className="so-leitor">{ano}</span>
      <span className="algarismos" aria-hidden>
        {[...ano].map((algarismo, casa) => (
          <span key={casa}>
            <span style={{ '--n': algarismo } as CSSProperties}>
              {PEDACOS_DO_ALGARISMO.map((n, i) => (
                <span key={i}>{n}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

const estilos = (theme: Theme) => {
  const { background, text, divider, primary } = theme.palette;
  const cor = corDoModulo(theme, 'eventos');
  const apagado = theme.palette.mode === 'dark' ? 0.26 : 0.2;
  // o que ainda não chegou fica em marca-d'água, e não invisível
  const aparece = (piso: number) =>
    `calc(${piso} + var(--p) * ${(1 - piso).toFixed(2)})`;

  return {
    caixa: { position: 'relative', maxWidth: 1160, mx: 'auto' },
    ramo: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      overflow: 'visible',
      pointerEvents: 'none',
      '& path': { fill: 'none', strokeLinecap: 'round' },
      '& .rastro': {
        stroke: text.secondary,
        strokeWidth: 3,
        strokeDasharray: '.1 11',
        opacity: 0.38,
      },
      '& .linha': { stroke: cor, strokeWidth: 4 },
      '& .ponta': { fill: cor },
      '& .galho': {
        stroke: 'var(--e)',
        strokeWidth: 3,
        strokeDasharray: '.1 6',
      },
      '& .miolo': {
        fill: 'var(--e)',
        stroke: background.paper,
        strokeWidth: 4,
      },
      '& .anel': {
        fill: 'none',
        stroke: 'var(--et)',
        strokeWidth: 1.5,
        opacity: 0.6,
      },
      '& .tom0': { color: 'var(--e)' },
      '& .tom1': { color: cor },
      '& .tom2': {
        color: `color-mix(in srgb, ${cor} 45%, ${background.paper})`,
      },
      '& path.papel': { fill: 'currentColor' },
      '& path.estrela': { fill: '#fff', opacity: 0.9 },
      '& .picote': {
        stroke: '#fff',
        strokeWidth: 1.3,
        strokeDasharray: '.1 3.200',
        opacity: 0.9,
      },
      '& .cabo': { stroke: cor, strokeWidth: 2.4 },
    },
    lista: {
      position: 'relative',
      m: 0,
      p: 0,
      pb: 6,
      listStyle: 'none',
      '--canto': '116px',
      [CELULAR]: { '--canto': '58px' },
      [DOIS_LADOS]: { '--canto': '0px' },
      '& > li': { position: 'relative', '--p': 0 },
      // os dois lados se intercalam: o próximo começa ao lado do anterior
      '& > [data-tipo=ingresso] + [data-tipo=ingresso]': {
        [DOIS_LADOS]: { mt: '-74px' },
      },
      '& .so-leitor': {
        position: 'absolute',
        width: 1,
        height: 1,
        overflow: 'hidden',
        clipPath: 'inset(50%)',
      },
    },
    ingresso: {
      pl: 'var(--canto)',
      pb: { xs: 2, sm: 2.5 },
      '& > div': {
        transform:
          'translateY(calc((1 - var(--p)) * 18px)) scale(calc(.965 + var(--p) * .035))',
        opacity: aparece(apagado),
        filter: 'grayscale(calc(1 - var(--p)))',
      },
      // aceso, sai do caminho: sem isto cada ingresso ficaria numa camada própria
      '&.chegou > div': { transform: 'none', opacity: 1, filter: 'none' },
      [DOIS_LADOS]: {
        width: 'calc(50% - 88px)',
        minHeight: 172,
        pb: 0,
        '& > div': { minHeight: 172, display: 'grid' },
      },
    },
    direita: { [DOIS_LADOS]: { ml: 'calc(50% + 88px)' } },
    titulo: {
      display: 'flex',
      alignItems: 'center',
      ml: 'var(--canto)',
      pt: 2.5,
      pb: 2,
      '&:first-of-type': { pt: 0 },
      scrollMarginTop: 56,
      '& h2': {
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        px: { xs: 0, sm: 1.75 },
        py: 0.5,
        fontSize: 18,
        lineHeight: 1.2,
        fontWeight: 700,
      },
      '& h2 > *': { opacity: aparece(0.3) },
      '& small': { fontSize: 14, fontWeight: 400, color: text.secondary },
      [DOIS_LADOS]: { justifyContent: 'center' },
    },
    ano: {
      '& h2': {
        fontSize: { xs: 24, sm: 30 },
        lineHeight: 1,
        color: primary.main,
      },
      '& .algarismos': { display: 'flex' },
      '& .algarismos > span': {
        height: '1em',
        overflow: 'hidden',
        fontVariantNumeric: 'tabular-nums',
        '& > span': {
          display: 'block',
          // gira no tempo, e não na rolagem: parar no meio mostrava outro ano
          transform: 'translateY(calc(var(--n) * -1em))',
          transition: 'transform .9s cubic-bezier(.2, .8, .2, 1)',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          '& > span': { display: 'block', height: '1em' },
        },
      },
      '&.chegou .algarismos > span > span': {
        transform: 'translateY(calc((var(--n) + 10) * -1em))',
      },
    },
    hoje: {
      display: 'flex',
      ml: 'var(--canto)',
      pt: 2,
      pb: 0.5,
      [DOIS_LADOS]: { justifyContent: 'center' },
      '& p': {
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        pl: 0.75,
        pr: 1.75,
        py: 0.75,
        borderRadius: 99,
        fontSize: 14,
        color: text.secondary,
        backgroundColor: background.paper,
        boxShadow: `0 0 0 1px ${divider}, 0 5px 14px ${alpha('#281832', 0.12)}`,
      },
      '& p > *': { opacity: aparece(0.3) },
      '& b': {
        px: 1.25,
        py: '2px',
        borderRadius: 99,
        fontWeight: 600,
        color: primary.contrastText,
        backgroundColor: primary.main,
      },
    },
    fim: {
      position: 'absolute !important',
      bottom: 0,
      left: 'var(--canto)',
      fontSize: 14,
      color: text.secondary,
      opacity: aparece(0.3),
      [DOIS_LADOS]: { left: '50%', transform: 'translateX(-50%)' },
    },
  };
};

/**
 * As inscrições penduradas numa linha que cresce conforme a pessoa rola: o que
 * vem, a marca de hoje e o histórico, ano a ano. Os ingressos se alternam dos
 * dois lados; em tela estreita a linha corre pela esquerda.
 */
function TrilhaDeInscricoes({ grupos }: { grupos: GrupoDoHistorico[] }) {
  const theme = useTheme();
  const styles = estilos(theme);
  const lista = useRef<HTMLOListElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { atual, registra, vai } = useSecaoAtual(grupos.length);

  useEffect(() => {
    let saiu = false;
    let ramo: Ramo | undefined;
    // sem o desenho, os ingressos têm de aparecer do mesmo jeito
    const acendeTudo = () =>
      lista.current?.querySelectorAll('li').forEach((item) => {
        item.style.setProperty('--p', '1');
      });
    import('./ramo')
      .then(({ Ramo }) => {
        if (saiu || !lista.current || !svg.current) return;
        ramo = new Ramo(lista.current, svg.current);
      })
      .catch(acendeTudo);
    return () => {
      saiu = true;
      ramo?.destroi();
    };
  }, [grupos]);

  // pelo teclado, o ingresso ainda apagado vem para o meio da tela
  const aoFocar = (foco: FocusEvent<HTMLElement>) => {
    const item = foco.target.closest('li');
    if (item?.classList.contains('chegou')) return;
    if (!foco.target.matches(':focus-visible')) return;
    item?.scrollIntoView({ block: 'center', behavior: jeitoDeRolar() });
  };

  const primeiroPassado = grupos.findIndex((grupo) => grupo.passado);
  let ingressos = 0;

  return (
    <>
      <PilulasDosAnos
        itens={grupos.map((grupo) =>
          grupo.passado ? grupo.titulo : 'Próximos'
        )}
        atual={atual}
        onIr={vai}
      />
      <Box sx={styles.caixa}>
        <Box component="svg" ref={svg} aria-hidden sx={styles.ramo} />
        <Box component="ol" ref={lista} onFocus={aoFocar} sx={styles.lista}>
          {grupos.map(({ titulo, passado, itens }, posicao) => [
            posicao === primeiroPassado && (
              <Box component="li" key="hoje" data-tipo="hoje" sx={styles.hoje}>
                <Typography>
                  <b>Hoje</b>
                  <span>abaixo, o seu histórico</span>
                </Typography>
              </Box>
            ),
            <Box
              component="li"
              key={titulo}
              ref={registra(posicao)}
              data-tipo="titulo"
              sx={[styles.titulo, passado && styles.ano]}
            >
              <Typography component="h2">
                {/^\d+$/.test(titulo) ? (
                  <AnoQueGira ano={titulo} />
                ) : (
                  <span>{titulo}</span>
                )}
                <small>
                  {itens.length === 1
                    ? '1 inscrição'
                    : `${itens.length} inscrições`}
                </small>
              </Typography>
            </Box>,
            ...itens.map(({ payment, event }) => {
              const { cor, texto } = tonsDoEvento(
                theme,
                payment.data?.colors?.primary
              );
              return (
                <Box
                  component="li"
                  key={payment.eventId}
                  data-tipo="ingresso"
                  style={{ '--e': cor, '--et': texto } as CSSProperties}
                  sx={[
                    styles.ingresso,
                    ingressos++ % 2 === 1 && styles.direita,
                  ]}
                >
                  <div>
                    <EventCard payment={payment} periodo={event} />
                  </div>
                </Box>
              );
            }),
          ])}
          {primeiroPassado >= 0 && (
            <Box component="li" data-tipo="fim" sx={styles.fim}>
              O começo da sua história
            </Box>
          )}
        </Box>
      </Box>
    </>
  );
}

export { TrilhaDeInscricoes };
