import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePostBuyEventProducts } from '../admin/events/api/postBuyEventProducts';
import {
  EscolhaCancelada,
  ehPagamentoForaDoSite,
  usePostCreateCheckoutEvent,
} from '../admin/events/api/postCreateCheckoutEvent';
import { EventDetails } from '../admin/events/types';
import { irParaOCheckout } from './components/escolhaDaForma';
import { SacolaCarimbada } from './components/loja/sacolaCarimbada';
import { useEscolhaDaForma } from './components/useEscolhaDaForma';
import { useAvisos } from './useAvisos';
import { Sacola } from './useSacola';

interface UseCompraDaLojaProps {
  event?: EventDetails;
  userId: string;
  avisar: ReturnType<typeof useAvisos>['avisar'];
  recarregarEvento: () => void;
}

/** A compra da loja: o pedido, a forma de pagamento e a ida ao gateway */
export function useCompraDaLoja({
  event,
  userId,
  avisar,
  recarregarEvento,
}: UseCompraDaLojaProps) {
  const navigate = useNavigate();
  const eventId = event?.id ?? '';
  const irAoEvento = () => navigate(`/eventos/${eventId}`);
  const [abrindo, setAbrindo] = useState(false);
  // a pergunta "Como você quer pagar?", a mesma de Minhas Inscrições
  const escolhaDaForma = useEscolhaDaForma(event?.name);

  /**
   * Inscrição só com pagamento: a compra só existe depois de paga. Desistir
   * do pagamento é desistir da compra: não há "pagar em Minhas Inscrições".
   */
  const compraSoComPagamento = useRef(false);
  /** Reabre a escolha da forma quando a pessoa fecha sem querer */
  const pagar = useRef<() => void>();

  const registrada = (texto: string, confirmar = 'Voltar ao evento') =>
    avisar({
      figura: <SacolaCarimbada logoUrl={event?.data?.logoUrl} />,
      titulo: 'Compra registrada!',
      texto,
      confirmar,
    });

  const { mutate: abrirCheckout } = usePostCreateCheckoutEvent({
    onSuccess: async ({ link }: any) => {
      // quitado pelo desconto não tem link; na própria aba (iPhone), a página
      // já está saindo para o gateway
      if (irParaOCheckout(link)) return;
      if (compraSoComPagamento.current && link) {
        setAbrindo(false);
        await avisar({
          titulo: 'Falta só o pagamento',
          texto:
            'Conclua o pagamento na aba que abriu. A compra é confirmada assim que o pagamento for aprovado.',
          confirmar: 'Entendi',
        });
      }
      irAoEvento();
    },
    onError: async (erro) => {
      setAbrindo(false);

      // só nasce paga: sem pagamento, não houve compra. As recusas do
      // servidor ("esgotou") já saíram em toast
      if (compraSoComPagamento.current) {
        const voltar =
          erro instanceof EscolhaCancelada &&
          (await avisar({
            titulo: 'Falta o pagamento',
            texto: 'Nesta igreja a compra só é confirmada com o pagamento.',
            confirmar: 'Voltar ao pagamento',
            recusar: 'Desistir da compra',
            soPelosBotoes: true,
          }));
        if (voltar) pagar.current?.();
        else recarregarEvento();
        return;
      }

      // a igreja não recebe pelo site: a compra está feita, não há erro nenhum
      if (ehPagamentoForaDoSite(erro)) {
        await registrada(
          'Esta igreja não recebe pagamento pelo site. O valor é combinado diretamente com a organização do evento.',
          'Entendi'
        );
      }
      // a compra já existe: o pagamento continua disponível lá
      navigate('/minhasInscricoes');
    },
  });

  const { mutate, isLoading } = usePostBuyEventProducts({
    onSuccess: async (compra) => {
      const gratis = compra.amount === 0;
      // produto grátis nasce pago: abrir o checkout dava 400
      if (gratis || !(event?.church?.modulePayment ?? true)) {
        await registrada(
          gratis
            ? 'Os itens são gratuitos: não há nada a pagar.'
            : 'O pagamento é feito diretamente com a organização do evento.'
        );
        irAoEvento();
        return;
      }

      compraSoComPagamento.current = !!compra.pendingPayment;
      pagar.current = () => {
        setAbrindo(true);
        abrirCheckout({
          eventId,
          userId,
          data: { paymentIds: [compra.paymentId] },
          escolher: escolhaDaForma.perguntar,
        });
      };
      pagar.current();
    },
    // a mensagem do servidor já saiu em toast; o estoque na tela é atualizado
    onError: recarregarEvento,
  });

  return {
    comprar: (items: Sacola['itens']) => mutate({ eventId, userId, items }),
    comprando: isLoading || abrindo,
    janelaDaForma: escolhaDaForma.modal,
  };
}
