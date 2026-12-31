import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Box, IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';

import ReactQuillViewer from '../../../components/reactQuill';
import { PaletaDoCracha, textoDoQuill } from '../paletaDoCracha';

/** O vão entre as páginas do verso (as colunas do texto) */
const VAO_ENTRE_PAGINAS = 32;

/**
 * O verso: a descrição inteira, em páginas do tamanho do crachá. O texto
 * corre em colunas CSS da largura da área (`column-width`), e cada página é
 * uma coluna — o navegador quebra o HTML onde cabe, sem cortar linha no meio.
 * Trocar de página desliza as colunas de lado.
 */
export function DescricaoPaginada({
  html,
  paleta,
}: {
  html: string;
  paleta: PaletaDoCracha;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [tamanho, setTamanho] = useState({ largura: 0, altura: 0 });
  const [paginas, setPaginas] = useState(1);
  const [pagina, setPagina] = useState(0);

  // a área tem a altura que sobra no verso (que tem a da frente)
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const medir = () =>
      setTamanho({ largura: el.clientWidth, altura: el.clientHeight });
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  // quantas colunas o texto ocupou com esse tamanho
  const contar = useCallback(() => {
    const editor = area.current?.querySelector<HTMLElement>('.ql-editor');
    if (!editor || !tamanho.largura) return;
    const passo = tamanho.largura + VAO_ENTRE_PAGINAS;
    const total = Math.max(
      1,
      Math.round((editor.scrollWidth + VAO_ENTRE_PAGINAS) / passo)
    );
    setPaginas(total);
    setPagina((atual) => Math.min(atual, total - 1));
  }, [tamanho]);

  useLayoutEffect(() => {
    contar();
    // o Quill monta o texto logo depois do primeiro desenho
    const espera = window.setTimeout(contar, 60);
    return () => window.clearTimeout(espera);
  }, [contar, html]);

  const passo = tamanho.largura + VAO_ENTRE_PAGINAS;

  return (
    <>
      <Box
        ref={area}
        sx={{
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          width: '100%',
          fontSize: 14,
          lineHeight: 1.55,
          ...textoDoQuill(paleta),
          '& .ql-editor': {
            ...textoDoQuill(paleta)['& .ql-editor'],
            height: tamanho.altura ? `${tamanho.altura}px` : 'auto',
            columnWidth: tamanho.largura ? `${tamanho.largura}px` : 'auto',
            columnGap: `${VAO_ENTRE_PAGINAS}px`,
            columnFill: 'auto',
            transform: `translateX(${-pagina * passo}px)`,
            transition: 'transform .35s cubic-bezier(.4, .1, .2, 1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          },
        }}
      >
        <ReactQuillViewer value={html} />
      </Box>

      {/* com uma página só, o lugar fica: o texto não muda de altura */}
      <Box
        sx={{
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontSize: 13,
          color: 'text.secondary',
          fontVariantNumeric: 'tabular-nums',
          visibility: paginas > 1 ? 'visible' : 'hidden',
        }}
      >
        <IconButton
          aria-label="Página anterior"
          disabled={pagina === 0}
          onClick={() => setPagina((p) => p - 1)}
        >
          <ChevronLeft />
        </IconButton>
        <span aria-live="polite">
          {pagina + 1} / {paginas}
        </span>
        <IconButton
          aria-label="Próxima página"
          disabled={pagina >= paginas - 1}
          onClick={() => setPagina((p) => p + 1)}
        >
          <ChevronRight />
        </IconButton>
      </Box>
    </>
  );
}
