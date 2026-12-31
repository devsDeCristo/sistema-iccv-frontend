import './simbolo.css';

interface SimboloCarregandoProps {
  /** O lado do símbolo, em px */
  tamanho?: number;
  /** Uma cor só, a do texto em volta: dentro de botão */
  umaCor?: boolean;
}

/** A coroa que muda de forma: só o desenho, sem frase (ver `Loading`) */
function SimboloCarregando({
  tamanho = 44,
  umaCor = false,
}: SimboloCarregandoProps) {
  return (
    <span
      aria-hidden
      className={`purim-simbolo${umaCor ? ' uma-cor' : ''}`}
      style={{ '--lado': `${tamanho}px` } as React.CSSProperties}
    >
      <span className="volta" />
      <span className="coroa">
        {umaCor ? (
          <>
            <i className="e" />
            <i className="d" />
            <i className="m" />
          </>
        ) : (
          <>
            <i className="m" />
            <i className="e">
              <i className="m" />
            </i>
            <i className="d">
              <i className="m" />
            </i>
            <i className="e vazia">
              <i className="d">
                <i className="m" />
              </i>
            </i>
          </>
        )}
      </span>
    </span>
  );
}

export { SimboloCarregando };
