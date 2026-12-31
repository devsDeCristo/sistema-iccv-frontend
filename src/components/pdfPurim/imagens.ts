import capaPadrao from '../../assets/capaLogin2.jpg';
import svgDaMarca from '../../assets/purim.svg?raw';
import { carregarImagem } from '../../features/admin/events/eventColors';
import { CARVAO } from '../../themes/cores';

/**
 * As imagens dos relatórios, montadas uma vez no navegador no tamanho em que
 * saem no papel. A capa e a logo originais chegam a megabytes, e o PDF as
 * repetiria inteiras; assim cada uma entra uma vez só, com dezenas de KB.
 */

/** Em mm, pelo centro; `escala` leva a pixels */
type Caixa = { x: number; y: number; largura: number; altura: number };

function tela(largura: number, altura: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(largura);
  canvas.height = Math.round(altura);
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível processar a imagem');
  contexto.imageSmoothingQuality = 'high';
  return { canvas, contexto };
}

/** Cobre a largura e a altura pedidas, sobrando para os lados ou para baixo */
function cobrir(
  contexto: CanvasRenderingContext2D,
  imagem: HTMLImageElement,
  largura: number,
  altura: number,
  y = 0
) {
  const escala = Math.max(
    largura / imagem.naturalWidth,
    altura / imagem.naturalHeight
  );
  const [l, a] = [imagem.naturalWidth * escala, imagem.naturalHeight * escala];
  contexto.drawImage(imagem, (largura - l) / 2, y + (altura - a) / 2, l, a);
}

/** A logo centrada na caixa, sem a sobra transparente que a encolheria */
async function porLogo(
  contexto: CanvasRenderingContext2D,
  logo: string | undefined,
  caixa: Caixa,
  escala: number
) {
  if (!logo) return;
  // a que não abre fica de fora, e o resto da peça sai
  const imagem = await carregarImagem(logo).catch(() => null);
  if (!imagem) return;

  const reducao = Math.min(
    1,
    1000 / Math.max(imagem.naturalWidth, imagem.naturalHeight)
  );
  const { canvas, contexto: rascunho } = tela(
    imagem.naturalWidth * reducao,
    imagem.naturalHeight * reducao
  );
  const { width, height } = canvas;
  rascunho.drawImage(imagem, 0, 0, width, height);
  const { data } = rascunho.getImageData(0, 0, width, height);
  let [x1, y1, x2, y2] = [width, height, 0, 0];
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 10) continue;
    const x = ((i - 3) / 4) % width;
    const y = Math.floor(i / 4 / width);
    x1 = Math.min(x1, x);
    x2 = Math.max(x2, x + 1);
    y1 = Math.min(y1, y);
    y2 = Math.max(y2, y + 1);
  }
  if (x2 <= x1) return;

  const [l, a] = [x2 - x1, y2 - y1];
  const cabe = Math.min(caixa.largura / l, caixa.altura / a) * escala;
  contexto.drawImage(
    canvas,
    x1,
    y1,
    l,
    a,
    caixa.x * escala - (l * cabe) / 2,
    caixa.y * escala - (a * cabe) / 2,
    l * cabe,
    a * cabe
  );
}

/** Sem capa, ou com uma que não abre, a padrão do sistema */
const abrirCapa = (capa?: string) =>
  carregarImagem(capa || capaPadrao).catch(() => carregarImagem(capaPadrao));

/** 297 × 15 mm: em pé, a folha corta a sobra da direita */
export async function faixaDaCapa(capa?: string, logo?: string) {
  const escala = 2000 / 297;
  const { canvas, contexto } = tela(2000, 15 * escala);
  const altura = 2000 * 0.42;
  cobrir(contexto, await abrirCapa(capa), 2000, altura, -altura * 0.3);

  // o véu faz ler o nome por cima; com logo, ele começa depois dela
  const veu = contexto.createLinearGradient(0, 0, 2000, 0);
  veu.addColorStop(logo ? 0.13 : 0, `rgba(20, 10, 34, ${logo ? 0 : 0.7})`);
  veu.addColorStop(logo ? 0.2 : 0.01, 'rgba(20, 10, 34, .74)');
  contexto.fillStyle = veu;
  contexto.fillRect(0, 0, canvas.width, canvas.height);

  await porLogo(
    contexto,
    logo,
    { x: 29, y: 7.5, largura: 38, altura: 11.5 },
    escala
  );
  return canvas.toDataURL('image/jpeg', 0.8);
}

/** 210 × 40 mm: o alto das folhas de parede, que as fitas cobrem embaixo */
export async function topoDaCapa(capa?: string, logo?: string) {
  const escala = 1600 / 210;
  const { canvas, contexto } = tela(1600, 40 * escala);
  cobrir(contexto, await abrirCapa(capa), canvas.width, canvas.height);
  if (!capa) {
    contexto.fillStyle = 'rgba(0, 0, 0, .45)';
    contexto.fillRect(0, 0, canvas.width, canvas.height);
  }
  await porLogo(
    contexto,
    logo,
    { x: 105, y: 17.5, largura: 74, altura: 27 },
    escala
  );
  return canvas.toDataURL('image/jpeg', 0.8);
}

/**
 * A marca do Purim como imagem: em traços, os contornos das letras se
 * repetiriam em cada página do arquivo.
 */
export async function marcaPurim(claro = false) {
  // o tamanho no <svg> é para o Firefox, que sem ele não desenha no canvas
  const svg = svgDaMarca
    .replace('<svg ', '<svg width="640" height="152" ')
    .replace(/currentColor/g, claro ? '#f5f0e7' : CARVAO);
  const { canvas, contexto } = tela(640, 152);
  const imagem = await carregarImagem(
    `data:image/svg+xml,${encodeURIComponent(svg)}`
  );
  contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
