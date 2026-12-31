import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';

import ReactQuillViewer from '../../../components/reactQuill';
import { PaletaDoCracha, textoDoQuill } from '../paletaDoCracha';

/** Onde o texto cortado começa a esmaecer, dizendo que continua */
const ESMAECE = 'linear-gradient(#000 calc(100% - 44px), transparent)';

/** A descrição na frente: o que couber entre o título e a ficha */
export function DescricaoCortada({
  html,
  paleta,
  cortada,
  onCortou,
}: {
  html: string;
  paleta: PaletaDoCracha;
  cortada: boolean;
  onCortou: (cortou: boolean) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { current } = caixa;
    if (!current) return;
    const observador = new ResizeObserver(() =>
      onCortou(current.scrollHeight > current.clientHeight + 2)
    );
    observador.observe(current);
    // o Quill monta o texto depois do primeiro desenho
    if (current.firstElementChild)
      observador.observe(current.firstElementChild);
    return () => observador.disconnect();
  }, [html, onCortou]);

  return (
    <Box
      ref={caixa}
      sx={{
        flex: '0 1 auto',
        width: '100%',
        minHeight: 40,
        overflow: 'hidden',
        fontSize: 13,
        lineHeight: '20px',
        color: 'text.secondary',
        ...(cortada && { maskImage: ESMAECE, WebkitMaskImage: ESMAECE }),
        ...textoDoQuill(paleta),
        '& .ql-editor': {
          ...textoDoQuill(paleta)['& .ql-editor'],
          // centrado como o resto do crachá, sem mexer no que foi alinhado
          textAlign: 'center',
        },
      }}
    >
      <ReactQuillViewer value={html} />
    </Box>
  );
}
