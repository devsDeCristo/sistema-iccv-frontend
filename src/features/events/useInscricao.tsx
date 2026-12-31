import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePostBuyEventProducts } from '../admin/events/api/postBuyEventProducts';
import { usePostRegisterUserInEvent } from '../admin/events/api/postRegisterUserInEvent';
import {
  conferirVoucher,
  resgatarVoucher,
  VoucherConferido,
} from '../admin/events/api/vouchers';
import { temTermo } from '../admin/events/terms';
import { EventDetails, EventProduct } from '../admin/events/types';
import { IngressoCarimbado } from './components/ingressoCarimbado';
import { useAvisos } from './useAvisos';
import { usePagamentoDaInscricao } from './usePagamentoDaInscricao';
import { useSaidaDaOferta } from './useSaidaDaOferta';

/** Uma linha da resposta do servidor: confirmada, na espera ou a pagar */
interface InscricaoFeita {
  type: 'REGISTERED' | 'WAITLIST' | 'PENDING_PAYMENT';
  roleId: string;
  data: { paymentId: string };
}

/** A inscrição que saiu, à espera da oferta de produtos e do pagamento */
interface Resultado {
  /** as regras confirmadas: lista de espera não tem o que pagar */
  roleId: string[];
  allRegistered: boolean;
  /** inscrição só com pagamento: as cobranças que viram a inscrição */
  pendentes: string[];
}

interface UseInscricaoProps {
  event?: EventDetails;
  userId: string;
  /** O que ainda tem à venda; com algo, a oferta vem depois da inscrição */
  produtos: EventProduct[];
  avisar: ReturnType<typeof useAvisos>['avisar'];
  recarregarEvento: () => void;
  /** Alguma vaga saiu na hora: é quando o termo do responsável pode ir */
  onInscrito: () => void;
}

/**
 * O que acontece depois da escolha: o termo, a inscrição, o voucher, a oferta
 * de produtos e o pagamento.
 */
export function useInscricao({
  event,
  userId,
  produtos,
  avisar,
  recarregarEvento,
  onInscrito,
}: UseInscricaoProps) {
  const navigate = useNavigate();
  const irAoEvento = () => navigate(`/eventos/${event?.id}`);
  const pagamento = usePagamentoDaInscricao({ event, userId, avisar });

  /**
   * Preenchido quando a inscrição foi confirmada e o evento tem produto à
   * venda: a tela troca o formulário pela oferta.
   */
  const [oferta, setOferta] = useState<Resultado | null>(null);
  const saida = useSaidaDaOferta(!!oferta, pagamento.esperando);

  /**
   * As regras escolhidas, esperando o aceite do termo. Enquanto está aqui a
   * inscrição ainda não foi enviada: evento com termo não cria inscrição para
   * depois pedir o aceite — sem aceite não há inscrição nenhuma.
   */
  const [aguardandoTermo, setAguardandoTermo] = useState<string[] | null>(null);

  /**
   * O voucher do resumo: conferido sem gastar enquanto a pessoa escolhe, e
   * gasto logo que a inscrição for confirmada (antes da loja e do pagamento).
   */
  const [voucher, setVoucher] = useState<VoucherConferido | null>(null);
  /** o voucher zerou um ingresso: o aviso final diz isso, e não "gratuito" */
  const quitadoPeloVoucher = useRef(false);

  /**
   * Esta igreja recebe pagamento pelo site?
   *
   * `chargesOnline` já vem do servidor com as duas condições: módulo ligado e
   * gateway ativo. Só o módulo não bastava — igreja com o módulo ligado e
   * nenhum gateway cadastrado levava a pessoa ao checkout para receber um 503.
   *
   * Sem a bandeira na resposta (versão antiga em cache) vale o módulo, que era
   * o que a tela usava antes.
   */
  const recebePagamentoOnline =
    event?.church?.chargesOnline ?? event?.church?.modulePayment ?? true;

  const avisarInscrito = (texto: string, confirmar: string, recusar?: string) =>
    avisar({
      figura: <IngressoCarimbado event={event!} texto="Inscrito!" />,
      titulo: 'Inscrição feita com sucesso',
      texto,
      confirmar,
      recusar,
    });

  const precoDaRegra = (regra: string) =>
    (event?.groupRoles ?? [])
      .flatMap((grupo) => grupo.roles ?? [])
      .find((role) => role.id === regra)?.price ?? 0;

  /**
   * O que vem depois da inscrição (e da oferta de produtos, quando houver).
   *
   * `compra` é a de produtos, quando ela tem o que pagar. Quem comprou, ou só
   * entra pagando, já respondeu o "deseja pagar agora?".
   */
  const seguirParaPagamento = async (
    { roleId, allRegistered, pendentes }: Resultado,
    compra?: string
  ) => {
    // daqui em diante a saída é do fluxo, não um abandono da oferta
    saida.liberar();
    const paymentIds = [
      ...new Set([...pendentes, ...(compra ? [compra] : [])]),
    ];
    const pagarAgora = paymentIds.length > 0;

    // sem pagamento pelo site não há o que perguntar: a inscrição está feita, e
    // o valor é acertado com a organização
    if (!recebePagamentoOnline) {
      await avisarInscrito(
        allRegistered
          ? 'Esta igreja não recebe pagamento pelo site. O valor é combinado diretamente com a organização.'
          : 'Algumas inscrições ficaram na lista de espera. Esta igreja não recebe pagamento pelo site — o valor é combinado com a organização.',
        'Entendi'
      );
      irAoEvento();
      return;
    }

    // ingresso grátis sem produto: perguntar "deseja pagar?" levava a um 400
    // ("pagamentos em andamento"), porque a inscrição já nasce paga
    const nadaAPagar = roleId.every((regra) => precoDaRegra(regra) === 0);
    if (!pagarAgora && nadaAPagar) {
      await avisarInscrito(
        quitadoPeloVoucher.current
          ? 'Seu ingresso foi quitado pelo voucher: não há nada a pagar.'
          : allRegistered
            ? 'Seu ingresso é gratuito: não há nada a pagar.'
            : 'Algumas inscrições ficaram na lista de espera. As confirmadas são gratuitas: não há nada a pagar.',
        'Ver o evento'
      );
      irAoEvento();
      return;
    }

    const querPagar =
      pagarAgora ||
      (await avisarInscrito(
        allRegistered
          ? 'Deseja realizar o pagamento agora?'
          : 'Algumas inscrições ficaram na lista de espera. Deseja realizar o pagamento apenas das confirmadas?',
        'Pagar agora',
        'Agora não'
      ));
    if (querPagar) pagamento.pagar({ roleId, paymentIds, pendentes });
    else irAoEvento();
  };

  /**
   * O voucher vai para o primeiro ingresso pago, o mesmo do resumo (na ordem
   * dos grupos do evento; se aquele foi para a espera, o próximo): o confirmado
   * ou, na inscrição só com pagamento, o que espera o pagamento (a intenção).
   * Se ele zerou o ingresso, o servidor já quitou — e, na intenção, já
   * confirmou a vaga —, e o ingresso sai da lista do pagamento. Recusado
   * (alguém usou antes, a vaga acabou), sai o toast e o fluxo segue com o valor
   * cheio.
   *
   * @returns o que sobrou, e se não há mais ingresso a pagar
   */
  const gastarVoucher = async (
    feitas: InscricaoFeita[],
    resultado: Resultado
  ): Promise<{ resultado: Resultado; quitou: boolean }> => {
    const posicao = (regra: string) =>
      (event?.groupRoles ?? []).findIndex((grupo) =>
        (grupo.roles ?? []).some((role) => role.id === regra)
      );
    const pagaveis = feitas
      .filter((i) => i.type !== 'WAITLIST' && precoDaRegra(i.roleId) > 0)
      .sort((a, b) => posicao(a.roleId) - posicao(b.roleId));
    const alvo = pagaveis[0];
    if (!voucher || !alvo) return { resultado, quitou: false };

    const gasto = await resgatarVoucher(event!.id, userId, {
      code: voucher.code,
      roleRegistrationId: alvo.roleId,
    }).catch(() => null);
    // gasto, o resumo segue com ele até a pessoa sair; recusado, sai
    if (!gasto) setVoucher(null);
    if (!gasto?.paid) return { resultado, quitou: false };

    quitadoPeloVoucher.current = true;
    return {
      quitou: pagaveis.length === 1,
      resultado:
        alvo.type === 'PENDING_PAYMENT'
          ? {
              ...resultado,
              pendentes: resultado.pendentes.filter(
                (id) => id !== alvo.data.paymentId
              ),
            }
          : {
              ...resultado,
              roleId: resultado.roleId.filter((id) => id !== alvo.roleId),
            },
    };
  };

  const { mutate: registrar, isLoading: enviando } = usePostRegisterUserInEvent(
    {
      onSuccess: async (data: any) => {
        setAguardandoTermo(null);
        const feitas = data as InscricaoFeita[];
        const doTipo = (tipo: InscricaoFeita['type']) =>
          feitas.filter(({ type }) => type === tipo);

        // o termo do responsável vai para a inscrição: sem nenhuma feita
        // ainda, ele é enviado em Minhas Inscrições depois do pagamento
        if (doTipo('REGISTERED').length) onInscrito();

        if (feitas.every(({ type }) => type === 'WAITLIST')) {
          await avisar({
            // "Inscrito!" daria a entender uma vaga que a pessoa ainda não tem
            figura: (
              <IngressoCarimbado event={event!} texto="Na espera" tipo="info" />
            ),
            titulo: 'Você está na lista de espera',
            texto:
              'No momento as vagas estão ocupadas. Você será notificado caso surja uma.',
            confirmar: 'Entendi',
          });
          irAoEvento();
          return;
        }

        const allRegistered = !doTipo('WAITLIST').length;
        const { resultado, quitou } = await gastarVoucher(feitas, {
          roleId: doTipo('REGISTERED').map(({ roleId }) => roleId),
          allRegistered,
          // o ingresso pago ainda não é inscrição, é a cobrança que vira
          // inscrição quando o pagamento for aprovado
          pendentes: doTipo('PENDING_PAYMENT').map((i) => i.data.paymentId),
        });

        // produtos só depois da inscrição confirmada, e antes do pagamento
        if (produtos.length > 0) {
          setOferta(resultado);
          return;
        }

        // sem mais nada a pagar nem loja, a inscrição termina aqui, sem "pagar
        // agora?" e sem a escolha da forma
        if (quitou) {
          await avisarInscrito(
            allRegistered
              ? 'Seu ingresso foi quitado pelo voucher: não há nada a pagar.'
              : 'Algumas inscrições ficaram na lista de espera. A confirmada foi quitada pelo voucher: não há nada a pagar.',
            'Ver o evento'
          );
          irAoEvento();
          return;
        }

        seguirParaPagamento(resultado);
      },
      // a mensagem do servidor ("inscrições encerradas", "já inscrito"…) já
      // sai em toast; o alerta genérico por cima dizia "tente novamente" até
      // quando tentar de novo não adianta
      onError: () => setAguardandoTermo(null),
    }
  );

  const { mutate: comprar, isLoading: comprando } = usePostBuyEventProducts({
    onSuccess: (compra) => {
      // o id vai sempre: se os produtos entraram no ingresso ele é o do próprio
      // ingresso, e o servidor não cobra duas vezes a mesma linha. Produtos
      // grátis não têm o que cobrar
      if (oferta) {
        seguirParaPagamento(
          oferta,
          compra.amount === 0 ? undefined : compra.paymentId
        );
      }
    },
    // a mensagem do servidor já saiu em toast ("Camisa (P) esgotou"); a pessoa
    // continua na oferta, agora com o estoque atualizado
    onError: recarregarEvento,
  });

  const enviar = (roleId: string[], aceitouTermo: boolean) =>
    registrar({
      eventId: event!.id,
      userId,
      data: { roleId, ...(aceitouTermo ? { acceptedTerms: true } : {}) },
    });

  const termo = event?.data?.registrationTerm || '';

  return {
    recebePagamentoOnline,
    enviando,
    comprando,
    pagamento,
    oferta,
    saida,
    voucher,
    // inscrição feita, o voucher já foi gasto (ou recusado): um código
    // conferido agora apareceria no resumo sem nunca ser gasto, e o ✕ tiraria
    // do resumo um desconto que já vale
    aplicarVoucher: oferta
      ? undefined
      : async (codigo: string) =>
          setVoucher(await conferirVoucher(event!.id, userId, codigo)),
    removerVoucher: oferta ? undefined : () => setVoucher(null),
    termo: {
      texto: termo,
      aberto: !!aguardandoTermo,
      aceitar: () => aguardandoTermo && enviar(aguardandoTermo, true),
      cancelar: () => setAguardandoTermo(null),
    },
    /** Com termo, nada é enviado antes do aceite */
    inscrever: (roleId: string[]) =>
      temTermo(termo) ? setAguardandoTermo(roleId) : enviar(roleId, false),
    comprarProdutos: (items: { variantId: string; quantity: number }[]) =>
      comprar({
        eventId: event!.id,
        userId,
        items,
        attachToRegistration: true,
      }),
    seguirSemProdutos: () => oferta && seguirParaPagamento(oferta),
  };
}
