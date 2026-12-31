import DOMPurify from 'dompurify';

/** O que o editor sabe escrever: fora disso, nada entra na página */
const TAGS =
  'p br h1 h2 h3 h4 h5 h6 strong b em i u s sub sup span a ul ol li blockquote pre img iframe'.split(
    ' '
  );
const ATRIBUTOS =
  'href src alt width height style class target rel frameborder allowfullscreen data-value'.split(
    ' '
  );
const ESTILOS = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'text-align',
];

/** O texto do editor pronto para mostrar, sem carregar o editor */
export function limparTexto(html: string) {
  const doc = new DOMParser().parseFromString(
    DOMPurify.sanitize(html ?? '', {
      ALLOWED_TAGS: TAGS,
      ALLOWED_ATTR: ATRIBUTOS,
    }),
    'text/html'
  );

  doc
    .querySelectorAll<HTMLElement>('[style]')
    .forEach(({ style }) =>
      [...style]
        .filter((nome) => !ESTILOS.includes(nome))
        .forEach((nome) => style.removeProperty(nome))
    );
  doc.querySelectorAll('iframe').forEach((video) => {
    if (!/^(https:)?\/\//.test(video.getAttribute('src') ?? '')) video.remove();
    else video.loading = 'lazy';
  });
  doc.querySelectorAll('img').forEach((imagem) => (imagem.loading = 'lazy'));
  doc.querySelectorAll('a[href]').forEach((link) => {
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  });

  // o `.ql-editor` é `pre-wrap`: quebra entre blocos viraria linha em branco
  return doc.body.innerHTML.replace(/>\s*\n\s*</g, '><');
}
