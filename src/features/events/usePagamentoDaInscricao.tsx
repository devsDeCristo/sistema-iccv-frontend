import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EscolhaCancelada,
  ehPagamentoForaDoSite,
  usePostCreateCheckoutEvent,
} from '../admin/events/api/postCreateCheckoutEvent';
import { EventDetails } from '../admin/events/types';
import { SituacaoDoPagamento } from './api/acompanharPagamento';
import { irParaOCheckout } from './components/escolhaDaForma';
import { IngressoCarimbado } from './components/ingressoCarimbado';
import {
  avisarResultadoDoPagamento,
  esquecerPagamentoEmAndamento,
  lembrarPagamentoEmAndamento,
} from './components/resultadoDoPagamento';
import { useEscolhaDaForma } from './components/useEscolhaDaForma';
import { useAvisos } from './useAvisos';

interface Cobranca {
  roleId: string[];
  paymentIds: string[];
  /** Destas depende a inscrição: ela só existe depois de paga */
  pendentes: string[];
}

interface UsePagamentoDaInscricaoProps {
  event?: EventDetails;
  userId: string;
  avisar: ReturnType<typeof useAvisos>['avisar'];
}

/** O checkout da inscrição: a forma, a ida ao gateway e a espera do resultado */
export function usePagamentoDaInscricao({
  event,
  userId,
  avisar,
}: UsePagamentoDaInscricaoProps) {
  const navigate = useNavigate();
  const irAoEvento = () => navigate(`/eventos/${event?.id}`);
  const [abrindo, setAbrindo] = useState(false);
  // a pergunta "Como você quer pagar?", a mesma de Minhas Inscrições
  const escolhaDaForma = useEscolhaDaForma(event?.name);

  /**
   * Inscrição só com pagamento: o que está sendo cobrado agora ainda não é
   * inscrição. Desistir do pagamento é desistir da inscrição, e a tela diz
   * isso em vez de tratar como "pagar depois". Aqui fica a cobrança dela, a
   * que vai para o checkout agora; nula quando a inscrição já está feita.
   */
  const pagamentoDaInscricao = useRef<string | null>(null);
  /** reabre a escolha da forma quando a pessoa fecha sem querer */
  const abrirDeNovo = useRef<() => void>();
  /**
   * O checkout abriu em outra aba: a tela espera o resultado ali, e a saída
   * fica segura até ele chegar (ou a pessoa desistir)
   */
  const [aguardando, setAguardando] = useState<{
    paymentId: string;
    link: string;
  } | null>(null);
  /** O mesmo, para o bloqueio da saída ler já atualizado, sem outro render */
  const esperando = useRef(false);
  esperando.current = !!aguardando;

  /**
   * A espera só cobre a tela se demorar: a primeira resposta do checkout, que
   * só traz a pergunta da forma, chega em instantes, e a espera piscava entre
   * a inscrição e o modal da forma. Na pergunta é a pessoa quem age.
   */
  const [esperaVisivel, setEsperaVisivel] = useState(false);
  const { perguntando } = escolhaDaForma;
  useEffect(() => {
    if (!abrindo || perguntando) {
      setEsperaVisivel(false);
      return undefined;
    }
    const espera = setTimeout(() => setEsperaVisivel(true), 400);
    return () => clearTimeout(espera);
  }, [abrindo, perguntando]);

  const { mutate: criarCheckout } = usePostCreateCheckoutEvent({
    onSuccess: ({ link }: any) => {
      // a página do evento, onde o gateway devolve quem pagou, confirma lá —
      // anotado antes de sair: no iPhone o checkout abre na própria aba
      const paymentId = link ? pagamentoDaInscricao.current : null;
      if (paymentId) lembrarPagamentoEmAndamento(event!.id, paymentId, userId);

      // quitado pelo desconto não tem link; na própria aba (iPhone), a página
      // já está saindo para o gateway
      if (irParaOCheckout(link)) return;
      setAbrindo(false);
      if (paymentId) {
        // a tela espera o resultado do pagamento feito na outra aba
        esperando.current = true;
        setAguardando({ paymentId, link });
        return;
      }
      irAoEvento();
    },
    onError: async (erro) => {
      setAbrindo(false);

      // sem o pagamento não há inscrição: desistir da forma é desistir dela.
      // As outras recusas ("as vagas acabaram") já saíram em toast
      if (pagamentoDaInscricao.current && erro instanceof EscolhaCancelada) {
        const voltar = await avisar({
          titulo: 'Falta o pagamento',
          texto:
            'Nesta igreja a vaga só é garantida com o pagamento. Sem ele, a inscrição não é concluída.',
          confirmar: 'Voltar ao pagamento',
          recusar: 'Desistir da inscrição',
          soPelosBotoes: true,
        });
        if (voltar && abrirDeNovo.current) {
          abrirDeNovo.current();
          return;
        }
      }

      /**
       * Igreja que não recebe pelo site: a inscrição está feita e o valor se
       * acerta com a organização. Isso é aviso, não erro — vai em janela, e o
       * toast vermelho nem chega a sair (ver `postCreateCheckoutEvent`).
       */
      if (!pagamentoDaInscricao.current && ehPagamentoForaDoSite(erro)) {
        await avisar({
          figura: <IngressoCarimbado event={event!} texto="Inscrito!" />,
          titulo: 'Inscrição confirmada!',
          texto:
            'Esta igreja não recebe pagamento pelo site. O valor é combinado diretamente com a organização do evento.',
          confirmar: 'Entendi',
        });
      }

      irAoEvento();
    },
  });

  const pagar = ({ roleId, paymentIds, pendentes }: Cobranca) => {
    const abrir = () => {
      abrirDeNovo.current = abrir;
      pagamentoDaInscricao.current =
        paymentIds.find((id) => pendentes.includes(id)) ?? null;
      setAbrindo(true);
      criarCheckout({
        eventId: event!.id,
        userId,
        data: { roleId, paymentIds },
        escolher: escolhaDaForma.perguntar,
      });
    };
    abrir();
  };

  const pararDeEsperar = () => {
    if (aguardando) esquecerPagamentoEmAndamento(aguardando.paymentId);
    esperando.current = false;
    setAguardando(null);
  };

  return {
    pagar,
    abrindo,
    esperaVisivel,
    janelaDaForma: escolhaDaForma.modal,
    aguardando,
    esperando,
    /** o pagamento se resolveu na outra aba */
    aoTerminar: (situacao: SituacaoDoPagamento) => {
      pararDeEsperar();
      avisarResultadoDoPagamento(situacao).then(irAoEvento);
    },
    // a confirmação fica na própria janela de espera
    aoDesistir: () => {
      pararDeEsperar();
      irAoEvento();
    },
  };
}
