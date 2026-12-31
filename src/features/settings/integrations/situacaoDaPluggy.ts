import { useGetPluggy } from './api';
import { EstadoDaPluggy } from './caminhoDosBancos';

type RespostaDaPluggy = ReturnType<typeof useGetPluggy>['data'];

/** A situação em uma linha, para o cartão e para o topo da página */
export function situacaoDaPluggy(data: RespostaDaPluggy): {
  estado: EstadoDaPluggy;
  texto: string;
  cor: string;
  /** No topo da página, ao lado do nome da igreja */
  resumo: string;
} {
  const integracao = data?.integracao;

  if (data && !data.cofreDisponivel) {
    const texto = 'Indisponível no servidor';
    return { estado: 'indisponivel', texto, cor: 'error.main', resumo: texto };
  }
  if (!integracao)
    return {
      estado: 'vazia',
      texto: 'Não configurada',
      cor: 'text.secondary',
      resumo: 'Nenhuma integração ligada',
    };
  if (!integracao.enabled)
    return {
      estado: 'desligada',
      texto: 'Desligada',
      cor: 'text.secondary',
      resumo: 'Pluggy desligada',
    };
  if (integracao.statusMessage) {
    const texto = 'Reconectar no MeuPluggy';
    return { estado: 'reconectar', texto, cor: 'warning.main', resumo: texto };
  }

  const n = integracao.itemIds.length;
  const bancos = `${n} ${n === 1 ? 'banco' : 'bancos'}`;
  return {
    estado: 'ligada',
    texto: `Conectada · ${bancos}`,
    cor: 'success.main',
    resumo: `Lê ${bancos} pela Pluggy`,
  };
}
