import { PessoaComSessao, Sessao } from './api';

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export const contarAbas = (n: number) => (n === 1 ? '1 aba' : `${n} abas`);

export const contarSessoes = (n: number) =>
  n === 1 ? '1 sessão' : `${n} sessões`;

export const nomeDoAparelho = ({ dispositivo }: Sessao) =>
  [dispositivo.navegador, dispositivo.sistema].filter(Boolean).join(' / ') ||
  dispositivo.resumo ||
  'Aparelho não identificado';

/** Na ordem em que a pessoa entrou em cada aparelho: a sessão 1, a 2… */
export const emOrdem = (sessoes: Sessao[]) =>
  [...sessoes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

const CARDS_NA_LINHA = 2;

/**
 * Cabem dois aparelhos na linha; o resto vira "+N". Entram primeiro a sua
 * sessão e as online, e na tela ficam em ordem de número.
 */
export function dividir(pessoa: PessoaComSessao) {
  const numeradas = emOrdem(pessoa.sessoes).map((sessao, i) => ({
    sessao,
    numero: i + 1,
  }));
  const naLinha = [...numeradas]
    .sort(
      ({ sessao: a }, { sessao: b }) =>
        Number(b.minha) - Number(a.minha) || Number(b.online) - Number(a.online)
    )
    .slice(0, CARDS_NA_LINHA);
  return {
    visiveis: numeradas.filter((item) => naLinha.includes(item)),
    ocultas: numeradas.filter((item) => !naLinha.includes(item)),
  };
}
