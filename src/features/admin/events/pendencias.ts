import type { ZodTypeAny } from 'zod';

/** Nome de cada campo nos schemas do evento, como aparece na tela */
const ROTULOS: Record<string, string> = {
  eventType: 'Categoria do evento',
  name: 'Nome',
  status: 'Situação',
  churchId: 'Igreja',
  shortDescription: 'Descrição curta',
  groupLink: 'Link do grupo',
  startDate: 'Início do evento',
  endDate: 'Fim do evento',
  linkMaps: 'Link do Google Maps',
  capacity: 'Vagas',
  price: 'Preço',
  description: 'Descrição',
  link: 'Link',
  closesAt: 'Encerramento',
  images: 'Fotos',
  variants: 'Variantes',
  stock: 'Estoque',
  workload: 'Carga horária',
  role: 'Cargo',
  certificate: 'Certificado',
  signature: 'Assinatura',
};

/** Item de uma lista do schema: vira "Produto 2 (Camiseta)" */
const ITENS: Record<string, string> = {
  groupRoles: 'Grupo',
  roles: 'Ingresso',
  products: 'Produto',
  variants: 'Variante',
  signers: 'Assinante',
};

// as mensagens padrão do zod saem em inglês ("Required", "Expected date…")
const traduzir = (mensagem: string) =>
  /^(Required|Expected)/.test(mensagem)
    ? 'Campo obrigatório'
    : /^Invalid/.test(mensagem)
      ? 'Valor inválido'
      : mensagem;

function descrever(
  caminho: (string | number)[],
  mensagem: string,
  valores: any,
  prefixo?: string
) {
  const partes: string[] = [];
  let atual = valores;
  caminho.forEach((parte, i) => {
    if (typeof parte === 'number') {
      atual = atual?.[parte];
      const nome = atual?.name || atual?.description;
      const item = ITENS[String(caminho[i - 1])] ?? 'Item';
      partes.push(`${item} ${parte + 1}${nome ? ` (${nome})` : ''}`);
      return;
    }
    atual = atual?.[parte];
    // o nome da lista vem junto do número do item, no passo seguinte
    if (typeof caminho[i + 1] === 'number') return;
    partes.push(ROTULOS[parte] ?? parte);
  });
  const onde = [prefixo, ...partes].filter(Boolean).join(' › ');
  return `${onde}: ${traduzir(mensagem)}`;
}

/**
 * O que ainda impede o passo de seguir, pelo mesmo schema que o resolver usa
 * no clique — com isso o botão pode travar antes, e não só falhar calado.
 */
export function pendenciasDoFormulario(
  schema: ZodTypeAny,
  valores: unknown,
  prefixo?: string
): string[] {
  const resultado = schema.safeParse(valores);
  if (resultado.success) return [];
  const lista = resultado.error.issues.map((issue) =>
    descrever(issue.path, issue.message, valores, prefixo)
  );
  return [...new Set(lista)];
}

