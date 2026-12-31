import { FolhasDeParede } from '../pdfPurim/folhasDeParede';
import type { PdfRoomsProps } from './types';

function PdfBedRooms({ data, event }: PdfRoomsProps) {
  return (
    <FolhasDeParede
      event={event}
      folhas={data.map(({ name, note, users }) => ({
        nome: name,
        nota: note,
        pessoas: users ?? [],
      }))}
      titulo="Participantes"
      vazia="Ninguém neste quarto ainda."
      letra={16}
      alturaDaLinha="12.5mm"
      cabeEmUma={14}
    />
  );
}

export default PdfBedRooms;
