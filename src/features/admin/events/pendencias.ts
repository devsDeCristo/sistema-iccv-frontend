import type { ZodTypeAny } from 'zod';

/** Cada campo dos schemas do evento, como entra em "Falta ..." */
const CAMPOS: Record<string, string> = {
  eventType: 'escolher a categoria',
  name: 'o nome',
  status: 'o status',
  shortDescription: 'a descrição curta',
  startDate: 'o primeiro dia',
  endDate: 'o último dia',
  capacity: 'as vagas',
  price: 'o preço',
  description: 'dizer para quem é',
  link: 'o link',
  variants: 'uma variante',
  stock: 'o estoque',
  workload: 'a carga horária',
  role: 'o cargo',
};

/** Item de uma lista do schema que ainda não tem nome: "grupo 2" */
const ITENS: Record<string, string> = {
  groupRoles: 'grupo',
  roles: 'valor',
  products: 'produto',
  variants: 'variante',
  signers: 'quem assina',
};

// sem texto próprio, o zod responde em inglês: é campo que não foi preenchido
const vazio = (mensagem: string) =>
  /^(Required|Expected|Invalid|Campo obrigatório)/.test(mensagem);

function descrever(
  caminho: (string | number)[],
  mensagem: string,
  valores: any
) {
  const itens: string[] = [];
  let atual = valores;
  caminho.forEach((parte, i) => {
    atual = atual?.[parte];
    if (typeof parte !== 'number') return;
    itens.push(
      (atual?.name || atual?.description)?.trim() ||
        `${ITENS[String(caminho[i - 1])] ?? 'item'} ${parte + 1}`
    );
  });
  const onde = itens.length ? ` em "${itens.join(', ')}"` : '';
  const ultimo = caminho[caminho.length - 1];
  const campo = CAMPOS[String(ultimo)] ?? String(ultimo);

  if (vazio(mensagem)) {
    return `${campo.startsWith('as ') ? 'Faltam' : 'Falta'} ${campo}${onde || (campo === 'o nome' ? ' do evento' : '')}`;
  }
  return `${mensagem}${/^Máximo/.test(mensagem) ? ` n${campo}` : ''}${onde}`;
}

/**
 * O que ainda impede o passo de seguir, pelo mesmo schema que o resolver usa
 * no clique — com isso o botão pode travar antes, e não só falhar calado.
 */
export function pendenciasDoFormulario(
  schema: ZodTypeAny,
  valores: unknown
): string[] {
  const resultado = schema.safeParse(valores);
  if (resultado.success) return [];
  return [
    ...new Set(
      resultado.error.issues.map(({ path, message }) =>
        descrever(path, message, valores)
      )
    ),
  ];
}
