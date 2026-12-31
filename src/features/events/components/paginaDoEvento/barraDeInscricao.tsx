import { RefObject, useEffect, useState } from 'react';
import { Box, ButtonBase } from '@mui/material';
import { CARVAO } from '../../../../themes/cores';
import { EventDataJson } from '../../../admin/events/types';
import { coresNaCapa } from '../../coresDaPagina';
import { LETRA_DE_CARTAZ } from './estilos';

/** Nenhum dos lugares com o botão de inscrição está na tela */
function useLongeDosBotoes(lugares: RefObject<HTMLElement>[]) {
  const [longe, setLonge] = useState(false);

  useEffect(() => {
    const naTela = new Set<Element>();
    const vigia = new IntersectionObserver((entradas) => {
      entradas.forEach(({ target, isIntersecting }) =>
        isIntersecting ? naTela.add(target) : naTela.delete(target)
      );
      setLonge(!naTela.size);
    });
    lugares.forEach(({ current }) => current && vigia.observe(current));
    return () => vigia.disconnect();
    // as referências são as mesmas a vida toda da página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return longe;
}

interface BarraDeInscricaoProps {
  /** Onde a página já tem o botão: com um deles à vista, a barra some */
  lugares: RefObject<HTMLElement>[];
  paleta: EventDataJson['colors'];
  convite: string;
  detalhe: string;
  onInscrever: () => void;
}

/**
 * O "Inscreva-se" que acompanha a leitura, preso embaixo. Fica no fim da
 * página com `sticky`, e não `fixed`: assim centraliza no conteúdo, e não na
 * janela, com o menu lateral aberto ou recolhido.
 */
function BarraDeInscricao({
  lugares,
  paleta,
  convite,
  detalhe,
  onInscrever,
}: BarraDeInscricaoProps) {
  const longe = useLongeDosBotoes(lugares);

  const styles = {
    lugar: {
      ...coresNaCapa(paleta),
      position: 'sticky',
      zIndex: 5,
      bottom: { xs: 10, md: 16 },
      height: 0,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      px: { xs: 1.25, md: 0 },
      pointerEvents: 'none',
    },
    barra: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      width: { xs: '100%', md: 'auto' },
      py: 1,
      pr: 1,
      pl: { xs: 2, md: 2.5 },
      borderRadius: { xs: '16px', md: 99 },
      backgroundColor: CARVAO,
      color: '#fff',
      boxShadow:
        '0 0 0 1px rgba(255, 255, 255, .12), 0 16px 40px -12px rgba(20, 10, 30, .6)',
      pointerEvents: 'auto',
      transition: 'translate .35s cubic-bezier(.2, .8, .2, 1), visibility .35s',
      ...(longe
        ? { translate: '0 0', visibility: 'visible' }
        : { translate: '0 calc(100% + 20px)', visibility: 'hidden' }),
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    botao: {
      flexShrink: 0,
      minHeight: { xs: 44, lg: 40 },
      px: 2.5,
      borderRadius: { xs: '12px', md: 99 },
      backgroundColor: 'var(--primaria)',
      color: 'var(--sobrePrimaria)',
      fontSize: 14,
      fontWeight: 700,
    },
  };

  return (
    <Box sx={styles.lugar}>
      <Box sx={styles.barra}>
        <Box sx={{ minWidth: 0 }}>
          <Box
            component="strong"
            sx={{
              display: 'block',
              fontFamily: LETRA_DE_CARTAZ,
              fontSize: 18,
              fontWeight: 800,
              lineHeight: 1.05,
              textTransform: 'uppercase',
            }}
          >
            {convite}
          </Box>
          <Box
            component="span"
            sx={{
              display: { xs: 'none', md: 'block' },
              fontSize: 13,
              lineHeight: 1.3,
            }}
          >
            {detalhe}
          </Box>
        </Box>
        <ButtonBase onClick={onInscrever} sx={styles.botao}>
          Inscreva-se
        </ButtonBase>
      </Box>
    </Box>
  );
}

export { BarraDeInscricao };
