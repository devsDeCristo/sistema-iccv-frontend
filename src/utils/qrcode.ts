/**
 * Lê o que veio do QR e devolve o id do inscrito na forma canônica, para casar
 * com o `id` que a API entrega.
 *
 * Aceita três formatos: o compacto atual, um uuid com hífen (QR gerado à mão) e
 * o antigo `eventId:userId` — crachá já impresso continua funcionando.
 */
export function parseBadgeCode(raw: string): string | null {
  const bruto = (raw || '').trim();
  if (!bruto) return null;

  // no formato antigo o id do inscrito era a última parte
  const ultima = bruto.split(':').pop() || '';
  const hex = ultima.replace(/-/g, '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) return null;

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
