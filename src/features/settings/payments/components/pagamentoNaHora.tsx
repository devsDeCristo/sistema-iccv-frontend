import { LockClock } from '@mui/icons-material';

import { useSetPaymentRequired } from '../api/paymentProviderActions';
import { LinhaDeAjuste } from './linhaDeAjuste';

interface Props {
  churchId: string;
  ligado: boolean;
  /** Sem gateway padrão ninguém consegue pagar: a chave fica sem efeito */
  temGateway: boolean;
}

/**
 * Inscrição só com pagamento (`Church.paymentRequired`), para a igreja toda.
 *
 * Ligada, quem se inscreve ou compra pela página do evento paga na hora: a
 * vaga só sai com o pagamento confirmado pelo gateway, e se ela acabar nesse
 * meio tempo o valor é estornado. O painel continua inscrevendo com "pagar
 * depois". Uma linha do painel de configurações, como a cobrança online.
 */
function PagamentoNaHora({ churchId, ligado, temGateway }: Props) {
  const { mutate: alternar, isLoading } = useSetPaymentRequired();

  return (
    <LinhaDeAjuste
      titulo="Inscrição só com pagamento"
      figura={<LockClock />}
      aviso={
        ligado && !temGateway
          ? 'Sem uma forma de pagamento ativa a chave não vale: as inscrições seguem como antes até uma integração ser ligada.'
          : undefined
      }
      chave={{
        ligada: ligado,
        parada: isLoading,
        dica: ligado ? 'Desligar' : 'Ligar',
        onMudar: (enabled) => alternar({ churchId, enabled }),
      }}
    >
      Quem se inscreve ou compra pela página do evento paga na hora, sem
      &ldquo;pagar depois&rdquo;. A vaga só é garantida quando o gateway
      confirma; se ela acabar enquanto a pessoa paga, o valor é estornado e ela
      recebe um e-mail. Inscrições feitas pelo painel continuam podendo ser
      pagas depois.
    </LinhaDeAjuste>
  );
}

export { PagamentoNaHora };
