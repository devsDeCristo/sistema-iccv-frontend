import { FolhasDeParede } from '../pdfPurim/folhasDeParede';
import type { PdfTeamsProps } from './types';

function PdfTeams({ data, event }: PdfTeamsProps) {
  return (
    <FolhasDeParede
      event={event}
      folhas={data.map(({ name, note, usersLeaders, usersMembers }) => ({
        nome: name,
        nota: note,
        lideres: usersLeaders,
        pessoas: usersMembers,
      }))}
      titulo="Membros"
      vazia="Ninguém nesta equipe ainda."
      letra={14}
      alturaDaLinha="11mm"
      cabeEmUma={16}
    />
  );
}

export default PdfTeams;
