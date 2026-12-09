import Quill from 'quill';

/**
 * Fontes do editor de texto rico.
 *
 * O Quill grava a fonte como classe (`ql-font-arial`) e só traz CSS para
 * serif e monospace: as outras da lista antiga não mudavam nada no texto, e no
 * seletor apareciam todas como "Sans Serif". Aqui a fonte vira estilo inline
 * (`font-family: Georgia, serif`), como o tamanho em `tamanhosDeFonte.ts`: o
 * texto salvo carrega a fonte sozinho, no editor e em qualquer tela que o
 * mostre.
 *
 * `valor` vai sem aspas porque o Quill as tira antes de comparar com a lista,
 * e `Times New Roman, serif` sem aspas também é CSS válido. As do Google Fonts
 * são carregadas no `index.html`; as outras vêm do sistema, com a família
 * genérica de reserva para o celular que não as tiver.
 */
export const FONTES = [
  { nome: 'Roboto', valor: 'Roboto, sans-serif' },
  { nome: 'Nunito', valor: 'Nunito, sans-serif' },
  { nome: 'Montserrat', valor: 'Montserrat, sans-serif' },
  { nome: 'Poppins', valor: 'Poppins, sans-serif' },
  { nome: 'Open Sans', valor: 'Open Sans, sans-serif' },
  { nome: 'Lato', valor: 'Lato, sans-serif' },
  { nome: 'Raleway', valor: 'Raleway, sans-serif' },
  { nome: 'Oswald', valor: 'Oswald, sans-serif' },
  { nome: 'Playfair Display', valor: 'Playfair Display, serif' },
  { nome: 'Merriweather', valor: 'Merriweather, serif' },
  { nome: 'Lora', valor: 'Lora, serif' },
  { nome: 'Dancing Script', valor: 'Dancing Script, cursive' },
  { nome: 'Arial', valor: 'Arial, sans-serif' },
  { nome: 'Verdana', valor: 'Verdana, sans-serif' },
  { nome: 'Tahoma', valor: 'Tahoma, sans-serif' },
  { nome: 'Trebuchet MS', valor: 'Trebuchet MS, sans-serif' },
  { nome: 'Times New Roman', valor: 'Times New Roman, serif' },
  { nome: 'Georgia', valor: 'Georgia, serif' },
  { nome: 'Courier New', valor: 'Courier New, monospace' },
];

try {
  const Font = Quill.import('attributors/style/font');
  Font.whitelist = FONTES.map((fonte) => fonte.valor);
  Quill.register(Font, true);
} catch (e) {
  // ignore if Quill not available during SSR
}
