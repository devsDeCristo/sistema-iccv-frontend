import FileSaver from 'file-saver';

/**
 * Nome de arquivo seguro a partir do nome do evento. `sufixo` diz o que é o
 * arquivo: "inscritos" (o padrão), "pedidos-para-fornecedor"...
 */
export function buildFileName(
  eventName: string,
  extension: string,
  sufixo = 'inscritos'
) {
  const slug = (eventName || 'evento')
    // NFD separa o acento da letra; o filtro seguinte descarta só o acento
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

  return `${slug || 'evento'}-${sufixo}.${extension}`;
}

export async function exportXlsx(data: string[][], fileName: string) {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.aoa_to_sheet(data);

  // largura das colunas pelo maior conteúdo, senão tudo sai espremido
  worksheet['!cols'] = (data[0] ?? []).map((_, columnIndex) => {
    const widest = data.reduce(
      (max, row) => Math.max(max, String(row[columnIndex] ?? '').length),
      10
    );
    return { wch: Math.min(widest + 2, 45) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Inscritos');
  XLSX.writeFile(workbook, fileName);
}

/**
 * Célula que o Excel leria como fórmula ganha um apóstrofo na frente. O
 * conteúdo vem do que o inscrito digitou (nome, observações), e um
 * `=HYPERLINK(...)` no nome levaria o CPF de outra linha para fora no clique
 * de quem abre o arquivo. O XLSX não precisa: lá a célula já é texto.
 */
export const semFormula = (celula: string) =>
  /^[=+\-@\t\r]/.test(celula ?? '') ? `'${celula}` : celula;

export async function exportCsv(data: string[][], fileName: string) {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.aoa_to_sheet(
    data.map((linha) => linha.map(semFormula))
  );
  const csv = XLSX.utils.sheet_to_csv(worksheet, { FS: ';' });

  // BOM (﻿): sem ele o Excel abre os acentos errados
  const blob = new Blob(['﻿' + csv], {
    type: 'text/csv;charset=utf-8',
  });

  FileSaver.saveAs(blob, fileName);
}
