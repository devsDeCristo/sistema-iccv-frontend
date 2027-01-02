/**
 * O texto do arquivo de extrato. O Cora exporta em UTF-8; o OFX antigo de
 * outros programas vem em Windows-1252, e lido como UTF-8 estragaria os
 * acentos — e o nome faz parte do que impede duplicar.
 */
export async function lerTexto(arquivo: File): Promise<string> {
  const bytes = await arquivo.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
