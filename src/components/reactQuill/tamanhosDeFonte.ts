import Quill from 'quill';

/**
 * Tamanhos de fonte do editor, em px.
 *
 * O Quill vem com tamanhos por nome (small, large, huge) gravados como classe
 * (`ql-size-large`). Aqui o tamanho vira estilo inline (`font-size: 18px`):
 * quem escreve escolhe o número, e o texto salvo carrega o tamanho sozinho,
 * sem depender do CSS do Quill para aparecer.
 *
 * Fica num arquivo só porque editor e visualizador precisam do mesmo
 * registro: o visualizador também passa o HTML pelo Quill, e um tamanho fora
 * desta lista seria descartado na leitura.
 */
// de 5 a 100, de 1 em 1
export const TAMANHOS_DE_FONTE = Array.from(
  { length: 96 },
  (_, i) => `${i + 5}px`
);

try {
  const Size = Quill.import('attributors/style/size');
  Size.whitelist = TAMANHOS_DE_FONTE;
  Quill.register(Size, true);
} catch (e) {
  // ignore if Quill not available during SSR
}
