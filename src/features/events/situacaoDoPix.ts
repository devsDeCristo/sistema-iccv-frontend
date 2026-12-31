import { PixCheckout } from './api/pixCheckout';

export type SituacaoDoPix =
  | 'aguardando'
  | 'pago'
  | 'comprovanteRecebido'
  | 'analise'
  | 'expirado'
  | 'substituido'
  | 'faltaComprovante'
  | 'naoIncluido'
  | 'encerrado';

/** Em que pé está a cobrança, na ordem em que uma coisa ganha da outra */
export function situacaoDoPix(pix: PixCheckout, agora: number): SituacaoDoPix {
  const esperando = pix.status === 'WAITING';
  // Pix estático não vence: o código é fixo, e a baixa é de quem administra
  const venceu = !pix.manual && new Date(pix.expiresAt).getTime() <= agora;

  if (pix.notIncluded) return 'naoIncluido';
  if (pix.status === 'PAID' && pix.receiptSent) return 'comprovanteRecebido';
  if (esperando && pix.active && !venceu) return 'aguardando';
  // tentativa trocada por uma nova: quem já pagou este Pix ainda conclui
  if (pix.receiptRequired) return 'faltaComprovante';
  if (pix.status === 'PAID') return 'pago';
  if (pix.status === 'IN_ANALYSIS') return 'analise';
  if (!esperando) return 'encerrado';
  return pix.active ? 'expirado' : 'substituido';
}

/** Para onde vai o botão do aviso */
export type DestinoDoPix = 'evento' | 'minhasInscricoes';

interface AvisoDoPix {
  titulo: string;
  texto: string;
  destino: DestinoDoPix;
}

const NOVO =
  'Um pagamento mais novo foi gerado para esta inscrição. Use o mais recente, em Minhas inscrições.';

/** O que dizer quando não há mais o que esperar */
export function avisoDoPix(
  situacao: Exclude<SituacaoDoPix, 'aguardando'>,
  { status, manual }: PixCheckout
): AvisoDoPix {
  return {
    pago: {
      titulo: 'Pagamento confirmado',
      texto: 'Recebemos o seu Pix. Não é preciso fazer mais nada.',
      destino: 'evento' as const,
    },
    comprovanteRecebido: {
      titulo: 'Comprovante recebido',
      texto:
        'Sua inscrição está confirmada. A organização do evento ainda vai conferir o comprovante.',
      destino: 'evento' as const,
    },
    analise: {
      titulo: 'Pagamento em análise',
      texto:
        'O pagamento chegou e está sendo conferido pela organização do evento.',
      destino: 'minhasInscricoes' as const,
    },
    expirado: {
      titulo: 'Este código expirou',
      texto:
        'Se você já pagou, toque em “Já paguei”. Se não, gere um novo pagamento em Minhas inscrições.',
      destino: 'minhasInscricoes' as const,
    },
    substituido: {
      titulo: 'Este código foi substituído',
      texto: manual
        ? NOVO
        : `${NOVO} Se você já pagou este, toque em “Já paguei”.`,
      destino: 'minhasInscricoes' as const,
    },
    faltaComprovante: {
      titulo: 'Esta tentativa foi substituída',
      texto:
        'Se você já pagou este Pix, anexe o comprovante para concluir a inscrição. Se não, use o pagamento mais recente.',
      destino: 'evento' as const,
    },
    naoIncluido: {
      titulo: 'Inscrição não concluída',
      texto:
        status === 'REFUNDED'
          ? 'A vaga ou o estoque acabou enquanto você pagava. O valor foi estornado e enviamos os detalhes por e-mail.'
          : 'A vaga ou o estoque acabou enquanto você pagava. A organização do evento vai devolver o valor; enviamos os detalhes por e-mail.',
      destino: 'evento' as const,
    },
    encerrado: {
      titulo: 'Pagamento encerrado',
      texto:
        'Este pagamento não está mais disponível. Veja a situação em Minhas inscrições.',
      destino: 'minhasInscricoes' as const,
    },
  }[situacao];
}
