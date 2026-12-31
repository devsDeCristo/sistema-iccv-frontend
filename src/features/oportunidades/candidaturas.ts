import { EtapaDaCandidatura, Interessado, Resposta, Salario } from './types';

export const dataEHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
export const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });

export const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const respostaDoTipo = (c: Interessado, tipo: Resposta['tipo']) =>
  Object.values(c.respostas).find((r) => r.tipo === tipo);
export const temCurriculo = (c: Interessado) =>
  !!respostaDoTipo(c, 'CURRICULO');
export const pretensao = (c: Interessado) =>
  respostaDoTipo(c, 'PRETENSAO_SALARIAL')?.valor as Salario | undefined;

/** O que a barra da lista de candidatos filtra e ordena */
export interface FiltrosDeCandidatura {
  busca: string;
  etapa: EtapaDaCandidatura | '';
  ordem: 'recentes' | 'antigas' | 'nome';
  soComCurriculo: boolean;
  pretensaoAte: string;
  /** opção escolhida por id da pergunta */
  escolhas: Record<string, string>;
}

export const SEM_FILTRO: FiltrosDeCandidatura = {
  busca: '',
  etapa: '',
  ordem: 'recentes',
  soComCurriculo: false,
  pretensaoAte: '',
  escolhas: {},
};

/** Quantos filtros estão ligados fora da busca e da etapa, que ficam à vista */
export const filtrosExtras = (f: FiltrosDeCandidatura) =>
  Number(f.soComCurriculo) +
  Number(f.pretensaoAte !== '') +
  Object.values(f.escolhas).filter(Boolean).length;

export function filtrarCandidaturas(
  todas: Interessado[],
  {
    busca,
    etapa,
    ordem,
    soComCurriculo,
    pretensaoAte,
    escolhas,
  }: FiltrosDeCandidatura
) {
  const termo = semAcento(busca.trim());
  const teto = pretensaoAte === '' ? null : Number(pretensaoAte);
  const lista = todas.filter((c) => {
    if (
      termo &&
      !semAcento(`${c.user.fullName} ${c.user.email}`).includes(termo)
    ) {
      return false;
    }
    if (etapa && c.stage !== etapa) return false;
    if (soComCurriculo && !temCurriculo(c)) return false;
    if (teto !== null) {
      const p = pretensao(c);
      if (!p || p.min > teto) return false;
    }
    return Object.entries(escolhas).every(([campoId, opcao]) => {
      if (!opcao) return true;
      const valor = c.respostas[campoId]?.valor;
      return Array.isArray(valor) ? valor.includes(opcao) : valor === opcao;
    });
  });
  return lista.sort((a, b) =>
    ordem === 'nome'
      ? a.user.fullName.localeCompare(b.user.fullName, 'pt-BR')
      : (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) *
        (ordem === 'recentes' ? 1 : -1)
  );
}
