/**
 * O texto que chega nos grupos, com as mesmas trocas do servidor
 * (`htmlParaTexto` e `montaMensagem`, em `news.service.ts`): negrito vira
 * *asterisco*, itálico vira _sublinhado_ e o link leva o endereço junto.
 */
export function mensagemDoWhatsapp(
  titulo: string,
  chamada: string,
  html: string
) {
  const corpo = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|h[1-6])\s*>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/\s*(ul|ol)\s*>/gi, '\n')
    .replace(/<\s*(strong|b)\s*>([\s\S]*?)<\/\s*(strong|b)\s*>/gi, '*$2*')
    .replace(/<\s*(em|i)\s*>([\s\S]*?)<\/\s*(em|i)\s*>/gi, '_$2_')
    .replace(
      /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_, endereco: string, texto: string) => {
        const rotulo = texto.replace(/<[^>]+>/g, '').trim();
        return !rotulo || rotulo === endereco
          ? endereco
          : `${rotulo} (${endereco})`;
      }
    )
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return [
    `*${titulo}*`,
    chamada,
    // corpo igual à chamada não se repete
    ...(corpo && corpo !== chamada ? ['', corpo] : []),
  ]
    .filter((linha, indice) => indice !== 1 || linha)
    .join('\n');
}
