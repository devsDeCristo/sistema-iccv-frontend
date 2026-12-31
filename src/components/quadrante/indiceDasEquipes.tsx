import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Box, ButtonBase, IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { tom } from '../../features/events/coresDaPagina';
import { areaQueRola, jeitoDeRolar } from '../../utils/rolagem';
import { EquipeNaTela } from './pessoas';

const PASSO = 320;

/** As equipes numa linha só: leva até cada uma e acende a que está na tela */
function IndiceDasEquipes({ equipes }: { equipes: EquipeNaTela[] }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState('');
  /** Se há equipes escondidas de cada lado */
  const [sobra, setSobra] = useState({ antes: false, depois: false });

  // no alto da página, ou se a busca tirou a acesa, vale a primeira
  const acesa = equipes.some(({ equipe }) => `equipe-${equipe.id}` === atual)
    ? atual
    : `equipe-${equipes[0]?.equipe.id}`;

  const medir = () => {
    const { scrollLeft, clientWidth, scrollWidth } = trilho.current!;
    setSobra({
      antes: scrollLeft > 6,
      depois: scrollLeft + clientWidth < scrollWidth - 6,
    });
  };

  useEffect(() => {
    const observador = new ResizeObserver(medir);
    observador.observe(trilho.current!);
    return () => observador.disconnect();
  }, [equipes]);

  useEffect(() => {
    const pastas = equipes.flatMap(
      ({ equipe }) => document.getElementById(`equipe-${equipe.id}`) ?? []
    );
    if (!pastas.length) return undefined;
    // a que cruza uma linha pouco abaixo da busca
    const observador = new IntersectionObserver(
      (vistas) => {
        const naLinha = vistas.find(({ isIntersecting }) => isIntersecting);
        if (naLinha) setAtual(naLinha.target.id);
      },
      { root: areaQueRola(pastas[0]), rootMargin: '-200px 0px -75% 0px' }
    );
    pastas.forEach((pasta) => observador.observe(pasta));
    return () => observador.disconnect();
  }, [equipes]);

  // a acesa fica à vista também na linha
  useEffect(() => {
    const botao = trilho.current?.querySelector<HTMLElement>(
      '[aria-current="true"]'
    );
    if (!botao) return;
    trilho.current!.scrollTo({
      left:
        botao.offsetLeft -
        (trilho.current!.clientWidth - botao.offsetWidth) / 2,
      behavior: jeitoDeRolar(),
    });
  }, [acesa]);

  const seta = (lado: 'antes' | 'depois') =>
    sobra[lado] && (
      <IconButton
        aria-label={
          lado === 'antes' ? 'Equipes anteriores' : 'Próximas equipes'
        }
        onClick={() =>
          trilho.current!.scrollBy({
            left: lado === 'antes' ? -PASSO : PASSO,
            behavior: jeitoDeRolar(),
          })
        }
        sx={{
          // no celular, a linha rola com o dedo
          display: { xs: 'none', lg: 'inline-flex' },
          position: 'absolute',
          zIndex: 1,
          top: 2,
          [lado === 'antes' ? 'left' : 'right']: 0,
          width: 32,
          height: 32,
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          boxShadow: '0 3px 9px rgba(40, 20, 60, .14)',
          '&:hover': { backgroundColor: 'action.hover' },
        }}
      >
        {lado === 'antes' ? <ChevronLeft /> : <ChevronRight />}
      </IconButton>
    );

  return (
    <Box
      component="nav"
      aria-label="Equipes"
      sx={{ position: 'relative', flex: 1, minWidth: 0 }}
    >
      {seta('antes')}
      <Box
        ref={trilho}
        onScroll={medir}
        sx={{
          position: 'relative',
          display: 'flex',
          gap: 0.75,
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          overflowX: 'auto',
          scrollbarWidth: 'none',
          maskImage: {
            lg: `linear-gradient(90deg, ${sobra.antes ? 'transparent 34px, #000 74px' : '#000 0'}, ${sobra.depois ? '#000 calc(100% - 74px), transparent calc(100% - 34px)' : '#000 100%'})`,
          },
        }}
      >
        {equipes.map(({ equipe: { id, name, users }, indice }) => {
          const secao = `equipe-${id}`;
          return (
            <ButtonBase
              key={id}
              aria-current={secao === acesa}
              onClick={() =>
                document
                  .getElementById(secao)
                  ?.scrollIntoView({ behavior: jeitoDeRolar(), block: 'start' })
              }
              style={tom(indice) as CSSProperties}
              sx={{
                flexShrink: 0,
                gap: 1,
                minHeight: { xs: 44, lg: 36 },
                px: 1.25,
                borderRadius: '10px',
                fontSize: 14,
                fontWeight: 500,
                color: 'text.secondary',
                transition: 'background-color .2s, color .2s',
                '&::before': {
                  content: '""',
                  width: 11,
                  height: 11,
                  borderRadius: '4px',
                  backgroundColor: 'var(--p)',
                  transition: 'width .25s',
                },
                '&:hover, &.Mui-focusVisible': {
                  backgroundColor:
                    'color-mix(in srgb, var(--p) 15%, transparent)',
                  color: 'text.primary',
                },
                '&[aria-current="true"]': {
                  backgroundColor:
                    'color-mix(in srgb, var(--p) 19%, transparent)',
                  color: 'text.primary',
                  fontWeight: 600,
                  '&::before': { width: 20 },
                },
              }}
            >
              {name}
              <Box component="small" sx={{ fontSize: 13 }}>
                {users.length}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
      {seta('depois')}
    </Box>
  );
}

export { IndiceDasEquipes };
