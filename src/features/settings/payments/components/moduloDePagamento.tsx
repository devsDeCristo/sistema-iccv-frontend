import { MoneyOff, Payments } from '@mui/icons-material';

import { useSetPaymentModule } from '../api/paymentProviderActions';
import { LinhaDeAjuste } from './linhaDeAjuste';
import { Maquininha } from './maquininha';

interface Props {
  churchId: string;
  ligado: boolean;
  /** Dev e super admin. Ver a nota de permissão abaixo. */
  podeAlternar: boolean;
}

/**
 * O interruptor da cobrança online da igreja.
 *
 * A cobrança é parte do módulo Eventos do plano e, dentro dele, liga e
 * desliga por igreja (`Church.modulePayment`): a igreja cobra pelo site com
 * Eventos no plano **e** a cobrança ligada. O caso comum é pausar uma igreja
 * por um tempo sem mexer no plano dela.
 *
 * Quem alterna é dev ou super admin, e não quem administra a igreja: continua
 * sendo decisão de plataforma, como era quando morava no `.env`. Deixar o admin
 * desligar daria a ele um jeito de parar a reconciliação das cobranças que ele
 * mesmo abriu — o dinheiro entra e ninguém dá baixa.
 *
 * Quem não pode alternar só vê a linha quando está desligado (o pai decide):
 * ligado é o normal, e dizê-lo seria uma linha a mais em toda visita para nada.
 */
function ModuloDePagamento({ churchId, ligado, podeAlternar }: Props) {
  const { mutate: alternar, isLoading } = useSetPaymentModule();

  return (
    <LinhaDeAjuste
      destaque={!ligado}
      titulo={
        ligado
          ? 'Cobrança online'
          : 'A cobrança online desta igreja está desligada'
      }
      figura={
        ligado ? (
          <Payments />
        ) : (
          <Maquininha>
            <MoneyOff />
          </Maquininha>
        )
      }
      chave={
        podeAlternar
          ? {
              ligada: ligado,
              parada: isLoading,
              dica: ligado ? 'Desligar a cobrança desta igreja' : 'Religar',
              onMudar: (enabled) => alternar({ churchId, enabled }),
            }
          : undefined
      }
    >
      {ligado
        ? 'Esta igreja cobra os inscritos pelo sistema. Desligar esconde o pagamento para eles, impede novas cobranças e faz a reconciliação parar de olhar as desta igreja.'
        : `Os inscritos não veem nada de pagamento, e as cobranças que já estavam em aberto não recebem baixa automática. As credenciais continuam guardadas: religar devolve tudo como estava.${podeAlternar ? '' : ' Fale com o suporte para religar.'}`}
    </LinhaDeAjuste>
  );
}

export { ModuloDePagamento };
