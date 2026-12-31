/** 5544999999999 → +55 44 99999-9999, e o que já deu para montar do digitado */
export function formataNumero(numero?: string | null) {
  if (!numero) return '';

  const resto = numero.slice(4);
  const meio = resto.slice(0, resto.length > 8 ? 5 : 4);
  const fim = resto.slice(meio.length);

  return `+${[numero.slice(0, 2), numero.slice(2, 4), meio]
    .filter(Boolean)
    .join(' ')}${fim && `-${fim}`}`;
}
