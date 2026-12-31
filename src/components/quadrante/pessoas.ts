import { QuadranteData } from '../../features/admin/events/types';
import { onlyNumber, semAcento } from '../../utils';

export type Equipe = QuadranteData['teams'][number];
export type Pessoa = Equipe['users'][number];

/** A equipe com a posição dela no evento, que dá a cor mesmo depois da busca */
export interface EquipeNaTela {
  equipe: Equipe;
  indice: number;
}

export const quantas = (total: number, uma: string, varias: string) =>
  `${total} ${total === 1 ? uma : varias}`;

/** Datas gravadas à meia-noite em UTC: sem fixar o fuso, o Brasil vê o dia
 * anterior. Só dia e mês: é o aniversário, não a idade. */
export function formatarAniversario(valor?: string) {
  if (!valor) return '';
  return new Date(valor).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

/** O aniversário cai num dos dias do evento? Vale também na virada do ano */
export function aniversarioNoEvento(
  { birthday }: Pessoa,
  { startDate, endDate }: QuadranteData['event']
) {
  if (!birthday) return false;
  const mesEDia = birthday.slice(4, 10);
  const [inicio, fim] = [startDate, endDate].map((data) => data.slice(0, 10));
  return [inicio, fim].some((dia) => {
    const neste = dia.slice(0, 4) + mesEDia;
    return neste >= inicio && neste <= fim;
  });
}

export function formatarCelular(valor = '') {
  const d = onlyNumber(valor);
  if (d.length === 11)
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor;
}

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return (
    (partes[0]?.[0] ?? '') +
    (partes.length > 1 ? partes[partes.length - 1][0] : '')
  ).toUpperCase();
}

/** Filtra as pessoas; a equipe sem ninguém que bata sai da lista */
export function buscarNasEquipes(
  equipes: Equipe[],
  busca: string
): EquipeNaTela[] {
  const naTela = equipes.map((equipe, indice) => ({ equipe, indice }));
  const termo = semAcento(busca.trim());
  if (!termo) return naTela;

  const digitos = onlyNumber(termo);
  const bate = ({ fullName, email, cellphone }: Pessoa) =>
    semAcento(fullName).includes(termo) ||
    semAcento(email).includes(termo) ||
    (digitos.length >= 3 && onlyNumber(cellphone ?? '').includes(digitos));

  return naTela
    .map(({ equipe, indice }) => ({
      indice,
      equipe: { ...equipe, users: equipe.users.filter(bate) },
    }))
    .filter(({ equipe }) => equipe.users.length);
}
