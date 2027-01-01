import { API_URL } from '../config/env';

export async function imageUrlToDataUrl(
  url?: string | null
): Promise<string | null> {
  if (!url) return null;

  if (url.startsWith('data:')) {
    return url;
  }

  const normalizedUrl = url.startsWith('http')
    ? url
    : new URL(url, API_URL).toString();

  try {
    const response = await fetch(normalizedUrl);

    if (!response.ok) {
      return null;
    }

    const blob = await response.blob();

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
/**
 * Reduz a foto no navegador e devolve a data URL que vai para o banco.
 *
 * A foto do produto é gravada em base64 na própria linha e volta inteira em
 * toda abertura do evento: uma foto de celular de 4 MB viraria 5,5 MB de texto
 * por produto, por visita. Com o lado maior em 800px ela fica na casa das
 * dezenas de KB e continua nítida no cartão.
 *
 * WebP quando o navegador codifica (o Safari antigo devolve PNG calado, bem
 * maior); JPEG no resto. O fundo branco entra antes do desenho porque o JPEG
 * não tem transparência, e PNG transparente viraria fundo preto.
 */
export async function reduzirFotoParaDataUrl(
  arquivo: File,
  ladoMaximo = 800,
  qualidade = 0.82
): Promise<string> {
  const url = URL.createObjectURL(arquivo);

  try {
    const imagem = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Não foi possível ler a imagem'));
      img.src = url;
    });

    const escala = Math.min(
      1,
      ladoMaximo / Math.max(imagem.naturalWidth, imagem.naturalHeight)
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(imagem.naturalWidth * escala);
    canvas.height = Math.round(imagem.naturalHeight * escala);

    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('Não foi possível processar a imagem');

    contexto.fillStyle = '#FFFFFF';
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);

    const webp = canvas.toDataURL('image/webp', qualidade);

    return webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/jpeg', qualidade);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function carregarImagem(fonte: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const imagem = new Image();
    // só vale para URL de fora: sem isto o canvas fica contaminado e a
    // exportação do recorte é recusada
    if (!/^(data|blob):/.test(fonte)) imagem.crossOrigin = 'anonymous';
    imagem.onload = () => resolve(imagem);
    imagem.onerror = () => reject(new Error('Não foi possível ler a imagem'));
    imagem.src = fonte;
  });
}

/**
 * O pedaço da imagem que a janela de recorte escolheu, com o lado maior em até
 * `ladoMaximo` pixels. A área vem em pixels da imagem original.
 */
export async function recortarImagem(
  fonte: string,
  area: { x: number; y: number; width: number; height: number },
  ladoMaximo: number,
  tipo: 'image/png' | 'image/jpeg'
): Promise<Blob> {
  const original = await carregarImagem(fonte);
  const escala = Math.min(1, ladoMaximo / Math.max(area.width, area.height));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(area.width * escala));
  canvas.height = Math.max(1, Math.round(area.height * escala));

  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível processar a imagem');

  // JPEG não tem transparência: sem o fundo, ela viraria preto
  if (tipo === 'image/jpeg') {
    contexto.fillStyle = '#FFFFFF';
    contexto.fillRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * O recorte pode passar da borda da imagem — é assim que se ganha um
   * respiro transparente em volta de uma marca colada no canto. Só que
   * `drawImage` com origem fora da imagem é terreno movediço entre
   * navegadores, então o pedaço que existe de verdade é recortado aqui e
   * desenhado na posição certa do quadro; o resto fica transparente.
   */
  const origemX = Math.max(0, area.x);
  const origemY = Math.max(0, area.y);
  const largura =
    Math.min(original.naturalWidth, area.x + area.width) - origemX;
  const altura =
    Math.min(original.naturalHeight, area.y + area.height) - origemY;

  if (largura <= 0 || altura <= 0) {
    throw new Error('O recorte ficou fora da imagem');
  }

  contexto.drawImage(
    original,
    origemX,
    origemY,
    largura,
    altura,
    (origemX - area.x) * escala,
    (origemY - area.y) * escala,
    largura * escala,
    altura * escala
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, tipo, 0.9)
  );
  if (!blob) throw new Error('Não foi possível gerar a imagem');

  return blob;
}
