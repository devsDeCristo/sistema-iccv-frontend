import { memo, useMemo } from 'react';
import 'react-quill/dist/quill.snow.css';
import { limparTexto } from './limparTexto';

/**
 * Mostra o texto escrito no `ReactQuillEditor`. As classes são as do Quill, que
 * dão o visual, mas sem ele: abrir o editor inteiro só para ler custava 500 KB
 * na página do evento.
 *
 * O `memo` não é só otimização: refazer o texto a cada mudança na tela em volta
 * joga a leitura de volta para o topo no Safari do iPhone.
 */
const ReactQuillViewer = memo(function ReactQuillViewer({
  value,
}: {
  value: string;
}) {
  const html = useMemo(() => ({ __html: limparTexto(value) }), [value]);

  return (
    <div className="quill viewer-rquil" style={{ minHeight: 180 }}>
      <div className="ql-container ql-snow ql-disabled">
        <div className="ql-editor" dangerouslySetInnerHTML={html} />
      </div>
    </div>
  );
});

export default ReactQuillViewer;
