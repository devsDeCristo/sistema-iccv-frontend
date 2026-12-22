import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { PageStyle } from '../../../components/pageStyle';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import {
  EventDetails,
  GroupRole,
  PayLoadGroup,
  SelectGroupRoleFormType,
  SelectRoleFormType,
} from '../../../features/admin/events/types';
import {
  alpha,
  Box,
  Button,
  Grid,
  Paper,
  Skeleton,
  Typography,
  useTheme,
} from '@mui/material';
import { FormSelectGroupRole } from '../../../features/admin/events/components/formSelectGroupRole';
import { FormSelectRole } from '../../../features/admin/events/components/formSelectRole';
import { FormProvider, useForm } from 'react-hook-form';
import {
  GROUP_ROLE_SELECT_SCHEMA,
  ROLE_SELECT_SCHEMA,
  STEPS_SUB,
  idadeDoTermo,
} from '../../../features/admin/events/constants';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowForward, Check } from '@mui/icons-material';
import { usePostRegisterUserInEvent } from '../../../features/admin/events/api/postRegisterUserInEvent';
import Swal from 'sweetalert2';
import { useGetGroupsByUser } from '../../../features/admin/events/api/getGroupsByUser';
import {
  ehPagamentoForaDoSite,
  usePostCreateCheckoutEvent,
  EscolhaCancelada,
} from '../../../features/admin/events/api/postCreateCheckoutEvent';
import { usePostBuyEventProducts } from '../../../features/admin/events/api/postBuyEventProducts';
import { temDisponivel } from '../../../features/admin/events/products';
import { ProductOffer } from '../../../features/events/components/productOffer';
import { useEscolhaDaForma } from '../../../features/events/components/useEscolhaDaForma';
import { irParaOCheckout } from '../../../features/events/components/escolhaDaForma';
import { ExitProductOfferDialog } from '../../../features/events/components/exitProductOfferDialog';
import { AguardandoPagamentoDialog } from '../../../features/events/components/aguardandoPagamentoDialog';
import {
  avisarResultadoDoPagamento,
  esquecerPagamentoEmAndamento,
  lembrarPagamentoEmAndamento,
} from '../../../features/events/components/resultadoDoPagamento';
import { SituacaoDoPagamento } from '../../../features/events/api/acompanharPagamento';
import { EventTermsDialog } from '../../../features/events/components/eventTermsDialog';
import { temTermo } from '../../../features/admin/events/terms';
import { usePostGuardianTerm } from '../../../features/admin/events/api/postGuardianTerm';
import { useGetUsers } from '../../../features/admin/users/api/getUsers';
import { calculateAge } from '../../../utils';
import { User } from '../../../types/user';
import { SubscribeHero } from '../../../features/events/components/subscribeHero';
import { SubscribeStepper } from '../../../features/events/components/subscribeStepper';
import {
  ItemDoResumo,
  ProdutoDoResumo,
  SubscribeSummary,
  descontoDoVoucher,
} from '../../../features/events/components/subscribeSummary';
import { AZUL_VIVO, VIOLETA_VIVO } from '../../../themes';
import { comSelo } from '../../../components/temaDosAlertas/comSelo';
import {
  VoucherConferido,
  conferirVoucher,
  resgatarVoucher,
} from '../../../features/admin/events/api/vouchers';

function Subscribe() {
  const { id } = useParams();
  const theme = useTheme();
  const navigate = useNavigate();
  const [loadingPayment, setLoadingPayment] = useState(false);
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';

  const {
    data: eventData,
    isLoading,
    refetch: refetchEvent,
  } = useGetEvents({ eventId: id }, { enabled: !!id });
  const { data: groupsData } = useGetGroupsByUser(
    { userId },
    { enabled: !!userId }
  );
  const { data: loggedUserData } = useGetUsers(
    { userId },
    { enabled: !!userId }
  );
  const loggedUser = loggedUserData as User | undefined;

  const event = eventData as EventDetails;

  const isMinor = Boolean(
    loggedUser?.birthday &&
      event?.startDate &&
      calculateAge(new Date(loggedUser.birthday), new Date(event.startDate)) <
        idadeDoTermo(event.data)
  );
  const [signedTermFile, setSignedTermFile] = useState<File | null>(null);
  /**
   * O aviso do termo de menor foi lido.
   *
   * Estado da página, e não campo do formulário: o schema de seleção de regra
   * é o mesmo para todo mundo, e exigir o aceite nele travaria também a
   * inscrição de quem é maior de idade — que nem chega a ver o aviso.
   */
  const [avisoMenorLido, setAvisoMenorLido] = useState(false);
  const { mutate: mutatePostGuardianTerm } = usePostGuardianTerm();

  const termoDoEvento = event?.data?.registrationTerm || '';
  const exigeTermo = temTermo(termoDoEvento);
  /**
   * As regras escolhidas, esperando o aceite do termo. Enquanto está aqui a
   * inscrição ainda não foi enviada: evento com termo não cria inscrição para
   * depois pedir o aceite — sem aceite não há inscrição nenhuma.
   */
  const [inscricaoAguardandoTermo, setInscricaoAguardandoTermo] = useState<
    string[] | null
  >(null);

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
  const groups = groupsData as PayLoadGroup;

  const [currentStep, setCurrentStep] = useState(1);
  /**
   * Preenchido quando a inscrição foi confirmada e o evento tem produto à
   * venda: a tela troca o formulário pela oferta. Guarda o que o pagamento
   * precisa para seguir depois dela.
   */
  const [ofertaDeProdutos, setOfertaDeProdutos] = useState<{
    roleId: string[];
    allRegistered: boolean;
    /** inscrição só com pagamento: as cobranças que viram a inscrição */
    pendentes: string[];
  } | null>(null);

  /**
   * Inscrição só com pagamento: o que está sendo cobrado agora ainda não é
   * inscrição. Desistir do pagamento é desistir da inscrição, e a tela diz
   * isso em vez de tratar como "pagar depois".
   */
  const pagamentoObrigatorio = useRef(false);
  /** as cobranças da última inscrição que esperam o pagamento */
  const pendentesDaInscricao = useRef<string[]>([]);
  /** reabre a escolha da forma quando a pessoa fecha sem querer */
  const abrirCheckoutDeNovo = useRef<(() => void) | null>(null);
  /** a cobrança da inscrição que vai para o checkout agora */
  const pagamentoDaInscricao = useRef<string | null>(null);
  /**
   * O checkout abriu em outra aba: a tela espera o resultado ali, e a saída
   * fica segura até ele chegar (ou a pessoa desistir)
   */
  const [aguardando, setAguardando] = useState<{
    paymentId: string;
    link: string;
  } | null>(null);
  const esperandoPagamento = useRef(false);
  esperandoPagamento.current = !!aguardando;

  /**
   * Sair da oferta sem seguir perde o pagamento combinado: os produtos
   * escolhidos aqui iriam no mesmo link do ingresso. Dá para comprar depois
   * pela página do evento, mas como compra separada — então qualquer saída
   * antes de seguir para o pagamento é confirmada: menu, voltar do navegador,
   * seta do cabeçalho.
   *
   * Ref, e não estado: quem libera a saída é o próprio fluxo, que navega logo
   * em seguida, e o bloqueador precisa ler o valor já atualizado nesse
   * instante, sem esperar outro render.
   */
  const saidaLiberada = useRef(false);
  const deveSegurarSaida = () =>
    esperandoPagamento.current ||
    (!!ofertaDeProdutos && !saidaLiberada.current);

  const bloqueioDeRota = useBlocker(
    ({ currentLocation, nextLocation }) =>
      deveSegurarSaida() && currentLocation.pathname !== nextLocation.pathname
  );

  // recarregar ou fechar a aba não passa pelo roteador: o navegador só deixa
  // mostrar o aviso genérico dele
  useEffect(() => {
    if (!ofertaDeProdutos && !aguardando) return;

    const avisar = (evento: BeforeUnloadEvent) => {
      if (!deveSegurarSaida()) return;
      evento.preventDefault();
      evento.returnValue = '';
    };

    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [ofertaDeProdutos, aguardando]);

  // esperando o pagamento não há saída pelo roteador: o modal de espera tem
  // o "Desistir", e o diálogo de saída da oferta não caberia aqui
  useEffect(() => {
    if (bloqueioDeRota.state === 'blocked' && esperandoPagamento.current) {
      bloqueioDeRota.reset?.();
    }
  }, [bloqueioDeRota]);

  /** o pagamento se resolveu na outra aba */
  const fimDoPagamento = (situacao: SituacaoDoPagamento) => {
    if (aguardando) esquecerPagamentoEmAndamento(aguardando.paymentId);
    esperandoPagamento.current = false;
    setAguardando(null);
    avisarResultadoDoPagamento(situacao).then(() => navigate('/eventos/' + id));
  };

  // a confirmação fica no próprio modal de espera: um Swal abriria por trás
  const desistirDoPagamento = () => {
    if (aguardando) esquecerPagamentoEmAndamento(aguardando.paymentId);
    esperandoPagamento.current = false;
    setAguardando(null);
    navigate('/eventos/' + id);
  };

  // variante esgotada não conta: produto sem nada à venda nem aparece.
  // Memorizada: a loja repassa a sacola ao resumo num efeito que depende desta
  // lista, e uma lista nova a cada render fazia o efeito rodar em laço
  const produtosAVenda = useMemo(
    () =>
      (event?.products ?? []).filter((produto) =>
        produto.variants.some((variante) => temDisponivel(variante.available))
      ),
    [event?.products]
  );
  const [groupRolesSelected, setGroupRolesSelected] = useState<
    GroupRole[] | null
  >(null);

  /**
   * O voucher do resumo: conferido sem gastar enquanto a pessoa escolhe, e
   * gasto logo que a inscrição for confirmada (antes da loja e do pagamento).
   */
  const [voucher, setVoucher] = useState<VoucherConferido | null>(null);
  /** o voucher zerou um ingresso: o aviso final diz isso, e não "gratuito" */
  const quitadoPeloVoucher = useRef(false);

  /**
   * A sacola da loja, espelhada aqui para o resumo somar ingresso e produto no
   * mesmo lugar. Quem manda na escolha continua sendo a vitrine; isto é cópia
   * para leitura.
   */
  const [produtosNaSacola, setProdutosNaSacola] = useState<ProdutoDoResumo[]>(
    []
  );

  const methodsSelectGroupRole = useForm<SelectGroupRoleFormType>({
    resolver: zodResolver(GROUP_ROLE_SELECT_SCHEMA),
    defaultValues: {
      groupRoleId: [],
    },
  });
  const methodsSelectRole = useForm<SelectRoleFormType>({
    resolver: zodResolver(ROLE_SELECT_SCHEMA),
    defaultValues: {
      groupRole: [],
    },
  });

  const handleNext = () => {
    if (currentStep < STEPS_SUB.length) {
      setCurrentStep(currentStep + 1);
    }
  };
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  const handleClose = () => {
    navigate(-1);
  };
  const selectGroupRoleSubmit = (data: SelectGroupRoleFormType) => {
    methodsSelectGroupRole.trigger().then((isValid) => {
      if (isValid) {
        setGroupRolesSelected(
          event.groupRoles.filter((gr) => data.groupRoleId.includes(gr.id!))
        );
        handleNext();
      }
    });
  };

  // a pergunta "Como você quer pagar?", a mesma de Minhas Inscrições
  const escolhaDaForma = useEscolhaDaForma(event?.name);

  /**
   * A espera só cobre a tela se demorar: a primeira resposta do checkout, que
   * só traz a pergunta da forma, chega em instantes, e a espera piscava entre
   * a inscrição e o modal da forma.
   */
  const [esperaVisivel, setEsperaVisivel] = useState(false);
  useEffect(() => {
    if (!loadingPayment || escolhaDaForma.perguntando) {
      setEsperaVisivel(false);
      return undefined;
    }
    const espera = setTimeout(() => setEsperaVisivel(true), 400);
    return () => clearTimeout(espera);
  }, [loadingPayment, escolhaDaForma.perguntando]);

  const { mutate: mutateCreateCheckoutEvent } = usePostCreateCheckoutEvent({
    onSuccess: (data: any) => {
      const link = data.link;

      // a página do evento, onde o gateway devolve quem pagou, confirma lá —
      // anotado antes de sair: no iPhone o checkout abre na própria aba
      const esperaPagamento =
        pagamentoObrigatorio.current &&
        !!link &&
        !!pagamentoDaInscricao.current;
      if (esperaPagamento) {
        lembrarPagamentoEmAndamento(
          event!.id,
          pagamentoDaInscricao.current!,
          userId
        );
      }

      // quitado pelo desconto não tem link; na própria aba (iPhone), a página
      // já está saindo para o gateway
      if (irParaOCheckout(link)) return;
      setLoadingPayment(false);
      if (esperaPagamento) {
        // a tela espera o resultado do pagamento feito na outra aba
        esperandoPagamento.current = true;
        setAguardando({ paymentId: pagamentoDaInscricao.current!, link });
        return;
      }
      navigate('/eventos/' + id);
    },
    onError: (erro) => {
      // sem o pagamento não há inscrição: desistir da forma é desistir dela.
      // As outras recusas ("as vagas acabaram") já saíram em toast
      if (pagamentoObrigatorio.current) {
        setLoadingPayment(false);
        if (erro instanceof EscolhaCancelada) {
          Swal.fire({
            title: 'Falta o pagamento',
            text: 'Nesta igreja a vaga só é garantida com o pagamento. Sem ele, a inscrição não é concluída.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Voltar ao pagamento',
            cancelButtonText: 'Desistir da inscrição',
            allowOutsideClick: false,
          }).then((resposta) => {
            if (resposta.isConfirmed && abrirCheckoutDeNovo.current) {
              abrirCheckoutDeNovo.current();
              return;
            }
            navigate('/eventos/' + id);
          });
          return;
        }
        navigate('/eventos/' + id);
        return;
      }

      /**
       * Igreja que não recebe pelo site: a inscrição está feita e o valor se
       * acerta com a organização. Isso é aviso, não erro — vai em modal, e o
       * toast vermelho nem chega a sair (ver `postCreateCheckoutEvent`).
       */
      if (ehPagamentoForaDoSite(erro)) {
        setLoadingPayment(false);
        Swal.fire({
          title: 'Inscrição confirmada!',
          text: 'Esta igreja não recebe pagamento pelo site. O valor é combinado diretamente com a organização do evento.',
          icon: 'info',
          confirmButtonText: 'Entendi',
        }).then(() => navigate('/eventos/' + id));
        return;
      }

      navigate('/eventos/' + id);
    },
  });

  /**
   * O que vem depois da inscrição (e da oferta de produtos, quando houver).
   *
   * `pagarAgora` pula a pergunta "deseja pagar agora?": quem acabou de clicar
   * em "Adicionar e ir para o pagamento" já respondeu.
   */
  function seguirParaPagamento(
    roleId: string[],
    allRegistered: boolean,
    pagarAgora = false,
    /** a compra de produtos, quando ela virou pagamento próprio */
    paymentIds: string[] = []
  ) {
    // daqui em diante a saída é do fluxo, não um abandono da oferta
    saidaLiberada.current = true;

    // sem pagamento pelo site não há o que perguntar: a inscrição está feita, e
    // o valor é acertado com a organização
    if (!recebePagamentoOnline) {
      Swal.fire({
        title: comSelo('Inscrito!', 'Inscrição(ões) realizada(s) com sucesso!'),
        text: allRegistered
          ? 'Esta igreja não recebe pagamento pelo site. O valor é combinado diretamente com a organização.'
          : 'Algumas inscrições ficaram na lista de espera. Esta igreja não recebe pagamento pelo site — o valor é combinado com a organização.',
        icon: 'success',
        confirmButtonText: 'OK',
      }).then(() => {
        navigate('/eventos/' + id);
      });
      return;
    }

    // ingresso grátis sem produto: perguntar "deseja pagar?" levava a um 400
    // ("pagamentos em andamento"), porque a inscrição já nasce paga
    const precoDosIngressos = (event?.groupRoles ?? [])
      .flatMap((grupo) => grupo.roles ?? [])
      .filter((role) => role.id && roleId.includes(role.id))
      .reduce((soma, role) => soma + (role.price ?? 0), 0);

    if (!pagarAgora && paymentIds.length === 0 && precoDosIngressos === 0) {
      Swal.fire({
        title: comSelo('Inscrito!', 'Inscrição(ões) realizada(s) com sucesso!'),
        text: quitadoPeloVoucher.current
          ? 'Seu ingresso foi quitado pelo voucher: não há nada a pagar.'
          : allRegistered
            ? 'Seu ingresso é gratuito: não há nada a pagar.'
            : 'Algumas inscrições ficaram na lista de espera. As confirmadas são gratuitas: não há nada a pagar.',
        icon: 'success',
        confirmButtonText: 'OK',
      }).then(() => {
        navigate('/eventos/' + id);
      });
      return;
    }

    const abrirCheckout = () => {
      abrirCheckoutDeNovo.current = abrirCheckout;
      pagamentoObrigatorio.current = paymentIds.some((id) =>
        pendentesDaInscricao.current.includes(id)
      );
      pagamentoDaInscricao.current =
        paymentIds.find((id) => pendentesDaInscricao.current.includes(id)) ??
        null;
      setLoadingPayment(true);
      mutateCreateCheckoutEvent({
        eventId: event!.id,
        userId,
        data: { roleId, paymentIds },
        escolher: escolhaDaForma.perguntar,
      });
    };

    if (pagarAgora) {
      abrirCheckout();
      return;
    }

    // Caso 1 e 2: existe pelo menos uma registrada
    Swal.fire({
      title: comSelo('Inscrito!', 'Inscrição(ões) realizada(s) com sucesso!'),
      text: allRegistered
        ? 'Deseja realizar o pagamento agora?'
        : 'Algumas inscrições ficaram na lista de espera. Deseja realizar o pagamento apenas das confirmadas?',
      icon: 'success',
      showCancelButton: true,
      cancelButtonText: 'Não',
      confirmButtonText: 'Sim',
    }).then((result) => {
      if (result.isConfirmed) {
        abrirCheckout();
      } else {
        navigate('/eventos/' + id);
      }
    });
  }

  const { mutate: mutateRegisterUserInEvent, isLoading: isLoadingRegister } =
    usePostRegisterUserInEvent({
      onSuccess: async (data: any) => {
        setInscricaoAguardandoTermo(null);

        const payload = data as any[];
        // inscrição só com pagamento: o ingresso pago ainda não é inscrição,
        // é a cobrança que vira inscrição quando o pagamento for aprovado
        let pendentes: string[] = payload
          .filter((i) => i.type === 'PENDING_PAYMENT')
          .map((i) => i.data.paymentId);
        pendentesDaInscricao.current = pendentes;

        // o termo do responsável vai para a inscrição: sem nenhuma feita
        // ainda, ele é enviado em Minhas Inscrições depois do pagamento
        const algumaFeita = payload.some((i) => i.type === 'REGISTERED');
        if (isMinor && signedTermFile && event?.id && algumaFeita) {
          mutatePostGuardianTerm({
            eventId: event.id,
            userId,
            termFile: signedTermFile,
          });
        }

        // só as confirmadas: lista de espera não tem o que pagar
        let roleId: string[] = payload
          .filter((i) => i.type === 'REGISTERED')
          .map((i) => i.roleId);
        const allRegistered = payload.every((i) => i.type !== 'WAITLIST');
        const allWaitlist = payload.every((i) => i.type === 'WAITLIST');

        // Caso 3: tudo ficou em lista de espera
        if (allWaitlist) {
          Swal.fire({
            // "Inscrito!" daria a entender uma vaga que a pessoa ainda não tem
            title: comSelo(
              'Na lista de espera',
              'Inscrição(ões) realizada(s) com sucesso!'
            ),
            text: 'No momento suas inscrições ficaram na lista de espera. Você será notificado caso surja vaga.',
            icon: 'success',
            confirmButtonText: 'OK',
          }).then(() => {
            navigate('/eventos/' + id);
          });
          return;
        }

        /**
         * O voucher vai para o primeiro ingresso pago, o mesmo do resumo (na
         * ordem dos grupos do evento; se aquele foi para a espera, o próximo):
         * o confirmado ou, na inscrição só com pagamento, o que espera o
         * pagamento (a intenção). Se ele zerou o ingresso, o servidor já
         * quitou — e, na intenção, já confirmou a vaga —, e o ingresso sai da
         * lista do pagamento. Sem mais nada a pagar nem loja, a inscrição
         * termina aqui, sem "pagar agora?" e sem a escolha da forma. Com
         * loja, a oferta aparece como para o ingresso gratuito. Recusado
         * (alguém usou antes, a vaga acabou), sai o toast e o fluxo segue com
         * o valor cheio.
         */
        if (voucher) {
          const regras = (event?.groupRoles ?? []).map((grupo) =>
            (grupo.roles ?? []).map((role) => role.id)
          );
          const posicao = (regra: string) =>
            regras.findIndex((doGrupo) => doGrupo.includes(regra));
          const precoDaRegra = (regra: string) =>
            (event?.groupRoles ?? [])
              .flatMap((grupo) => grupo.roles ?? [])
              .find((role) => role.id === regra)?.price ?? 0;
          const pagaveis = payload
            .filter(
              (i) =>
                (i.type === 'REGISTERED' || i.type === 'PENDING_PAYMENT') &&
                precoDaRegra(i.roleId) > 0
            )
            .sort((a, b) => posicao(a.roleId) - posicao(b.roleId));
          const alvo = pagaveis[0];
          if (alvo) {
            const resultado = await resgatarVoucher(event!.id, userId, {
              code: voucher.code,
              roleRegistrationId: alvo.roleId,
            }).catch(() => null);
            // gasto, o resumo segue com ele até a pessoa sair; recusado, sai
            if (!resultado) setVoucher(null);
            if (resultado?.paid) {
              quitadoPeloVoucher.current = true;
              // pago, o ingresso não vai mais ao checkout
              if (alvo.type === 'PENDING_PAYMENT') {
                pendentes = pendentes.filter((p) => p !== alvo.data.paymentId);
                pendentesDaInscricao.current = pendentes;
              } else {
                roleId = roleId.filter((regra) => regra !== alvo.roleId);
              }
            }
            if (
              resultado?.paid &&
              pagaveis.length === 1 &&
              produtosAVenda.length === 0
            ) {
              saidaLiberada.current = true;
              Swal.fire({
                title: comSelo(
                  'Inscrito!',
                  'Inscrição(ões) realizada(s) com sucesso!'
                ),
                text: allRegistered
                  ? 'Seu ingresso foi quitado pelo voucher: não há nada a pagar.'
                  : 'Algumas inscrições ficaram na lista de espera. A confirmada foi quitada pelo voucher: não há nada a pagar.',
                icon: 'success',
                confirmButtonText: 'OK',
              }).then(() => navigate('/eventos/' + id));
              return;
            }
          }
        }

        // produtos só depois da inscrição confirmada, e antes do pagamento:
        // quem caiu inteiro na lista de espera já saiu lá em cima
        if (produtosAVenda.length > 0) {
          setOfertaDeProdutos({ roleId, allRegistered, pendentes });
          return;
        }

        seguirParaPagamento(
          roleId,
          allRegistered,
          pendentes.length > 0,
          pendentes
        );
      },

      // a mensagem do servidor ("inscrições encerradas", "já inscrito"…) já
      // sai em toast; o alerta genérico por cima dizia "tente novamente" até
      // quando tentar de novo não adianta
      onError: () => {
        setInscricaoAguardandoTermo(null);
      },
    });

  const { mutate: comprarProdutos, isLoading: comprandoProdutos } =
    usePostBuyEventProducts({
      onSuccess: (compra) => {
        if (!ofertaDeProdutos) return;
        // o id vai sempre: se os produtos entraram no ingresso ele é o do
        // próprio ingresso, e o servidor não cobra duas vezes a mesma linha
        // ingresso e produtos grátis: nada a cobrar, cai no aviso de grátis
        const { pendentes } = ofertaDeProdutos;
        if (compra.amount === 0) {
          seguirParaPagamento(
            ofertaDeProdutos.roleId,
            ofertaDeProdutos.allRegistered,
            pendentes.length > 0,
            pendentes
          );
          return;
        }
        // os produtos entram na cobrança do ingresso pendente: o mesmo id
        seguirParaPagamento(
          ofertaDeProdutos.roleId,
          ofertaDeProdutos.allRegistered,
          true,
          [...new Set([...pendentes, compra.paymentId])]
        );
      },
      // a mensagem do servidor já saiu em toast ("Camisa (P) esgotou"); a
      // pessoa continua na oferta, agora com o estoque atualizado
      onError: () => {
        refetchEvent();
      },
    });

  const enviarInscricao = (roleIds: string[], aceitouTermo: boolean) => {
    mutateRegisterUserInEvent({
      eventId: event.id,
      userId,
      data: {
        roleId: roleIds,
        ...(aceitouTermo ? { acceptedTerms: true } : {}),
      },
    });
  };

  const selectRoleSubmit = (data: SelectRoleFormType) => {
    if (event && event.id && data.groupRole) {
      const roleIds = data.groupRole.flatMap((gr) => gr.roleIds);

      // com termo, nada é enviado antes do aceite; sem termo, o fluxo é o de
      // sempre e a pessoa não vê diálogo nenhum
      if (exigeTermo) {
        setInscricaoAguardandoTermo(roleIds);
        return;
      }

      enviarInscricao(roleIds, false);
    }
  };
  const stepMethods = [
    {
      step: 1,
      formMethods: methodsSelectGroupRole,
      onSubmit: selectGroupRoleSubmit,
      component: FormSelectGroupRole,
      props: { event, groups },
    },
    {
      step: 2,
      formMethods: methodsSelectRole,
      onSubmit: selectRoleSubmit,
      component: FormSelectRole,
      props: {
        groupRoles: groupRolesSelected || null,
        isMinor,
        idadeDoTermo: idadeDoTermo(event?.data),
        minorTermUrl: event?.data?.minorTermUrl,
        signedTermFile,
        onSignedTermFileChange: setSignedTermFile,
        avisoLido: avisoMenorLido,
        onAvisoLidoChange: setAvisoMenorLido,
      },
    },
  ];

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return methodsSelectGroupRole.formState.isValid;
      case 2:
        // menor (pela idade do evento) só avança depois de marcar que leu o aviso do termo
        return (
          methodsSelectRole.formState.isValid && (!isMinor || avisoMenorLido)
        );
      default:
        return false;
    }
  };

  /**
   * O que a pessoa escolheu até agora, para o resumo ao lado.
   *
   * Lê os dois formulários em tempo real: os grupos entram no passo 1 e o
   * ingresso de cada um no passo 2, então a mesma linha do resumo nasce sem
   * preço e ganha o valor quando o ingresso é escolhido.
   */
  const gruposEscolhidos = methodsSelectGroupRole.watch('groupRoleId') ?? [];
  const escolhasDeIngresso = methodsSelectRole.watch('groupRole') ?? [];

  const itensDoResumo: ItemDoResumo[] = (event?.groupRoles ?? [])
    .filter((grupo) => grupo.id && gruposEscolhidos.includes(grupo.id))
    .map((grupo) => {
      const escolha = escolhasDeIngresso.find(
        (item) => item?.groupRoleId === grupo.id
      );
      const ingresso = grupo.roles?.find(
        (role) => role.id && escolha?.roleIds?.includes(role.id)
      );

      return {
        grupoId: grupo.id!,
        grupo: grupo.name,
        ingresso: ingresso?.description,
        preco: ingresso?.price,
      };
    });

  // inscrição só com pagamento, e sobra o que pagar depois do voucher: o botão
  // final leva ao pagamento, e não a uma inscrição que já estaria feita
  const pagaNaHora =
    !!event?.church?.paymentRequired &&
    itensDoResumo.reduce((soma, item) => soma + (item.preco ?? 0), 0) +
      produtosNaSacola.reduce((soma, p) => soma + p.preco * p.quantidade, 0) >
      descontoDoVoucher(itensDoResumo, voucher);

  /**
   * Os passos da régua. "Produtos" só existe quando o evento tem o que vender —
   * anunciar um passo que não vai acontecer é pior que não anunciar nenhum.
   */
  const passos = [
    'Grupos',
    'Ingressos',
    ...(produtosAVenda.length > 0 ? ['Produtos'] : []),
  ];
  const passoAtual = ofertaDeProdutos ? passos.length : currentStep;

  const etapaNoCartaz = ofertaDeProdutos
    ? 'Produtos do evento'
    : currentStep === 1
      ? 'Inscrição · escolha dos grupos'
      : 'Inscrição · escolha dos ingressos';

  const styles = {
    superficie: {
      p: { xs: 2, sm: 3 },
      borderRadius: 3,
      border: '1px solid',
      borderColor: alpha(theme.palette.text.primary, 0.08),
    },
    acoes: {
      display: 'flex',
      flexDirection: { xs: 'column-reverse', sm: 'row' },
      justifyContent: 'space-between',
      gap: 1.5,
      mt: 3,
      pt: 2.5,
      borderTop: '1px solid',
      borderColor: alpha(theme.palette.text.primary, 0.08),
    },
    voltar: {
      height: 42,
      px: 2.5,
      borderRadius: 999,
      textTransform: 'none',
      fontWeight: 600,
    },
    /** a mesma pílula de ação principal da página do evento e da home */
    avancar: {
      height: 42,
      px: 3,
      borderRadius: 999,
      textTransform: 'none',
      fontWeight: 600,
      color: '#fff',
      backgroundImage: `linear-gradient(120deg, ${AZUL_VIVO}, ${VIOLETA_VIVO})`,
      boxShadow: `0 12px 28px -12px ${alpha(
        AZUL_VIVO,
        theme.palette.mode === 'dark' ? 0.5 : 0.95
      )}`,
      transition: theme.transitions.create(['transform', 'box-shadow'], {
        duration: 220,
      }),
      '&:hover, &:focus-visible': {
        transform: 'scale(1.035)',
      },
      '&.Mui-disabled': {
        color: alpha('#fff', 0.7),
        backgroundImage: 'none',
        backgroundColor: alpha(theme.palette.text.primary, 0.18),
        boxShadow: 'none',
      },
    },
  };

  const Loading = () => (
    <Box
      sx={{
        zIndex: 1300,
        position: 'fixed',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        textAlign: 'center',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backdropFilter: 'blur(4px)',
        backgroundColor: alpha(theme.palette.background.default, 0.8),
      }}
    >
      <Typography variant="h6" gutterBottom>
        Carregando Pagamento...
      </Typography>
      <Skeleton variant="rectangular" width={200} height={20} sx={{ mb: 2 }} />
      <Skeleton variant="rectangular" width={150} height={20} />
    </Box>
  );

  return (
    <PageStyle>
      {/* na pergunta da forma é a pessoa quem age: a espera sai da frente */}
      {esperaVisivel && <Loading />}
      {escolhaDaForma.modal}

      {isLoading ? (
        <Skeleton
          variant="rounded"
          width="100%"
          height={132}
          sx={{ mb: 2.5 }}
        />
      ) : (
        <SubscribeHero
          event={event}
          etapa={etapaNoCartaz}
          onVoltar={handleClose}
        />
      )}

      {isLoading ? (
        <Skeleton variant="rounded" width="100%" height={320} />
      ) : (
        <>
          {/* a régua continua na loja: ali ela marca o terceiro passo, que é
            justamente o que está acontecendo */}
          <SubscribeStepper passos={passos} atual={passoAtual} />

          <Grid container spacing={3} alignItems="flex-start">
            <Grid item xs={12} md={8}>
              <Paper sx={styles.superficie}>
                {ofertaDeProdutos ? (
                  <ProductOffer
                    products={produtosAVenda}
                    modulePayment={recebePagamentoOnline}
                    taxaDeServico={event?.church?.serviceFee}
                    loading={comprandoProdutos || loadingPayment}
                    eyebrow={
                      ofertaDeProdutos.pendentes.length
                        ? 'Falta o pagamento'
                        : 'Inscrição confirmada'
                    }
                    onConfirm={(items) =>
                      comprarProdutos({
                        eventId: event.id,
                        userId,
                        items,
                        attachToRegistration: true,
                      })
                    }
                    onSkip={() =>
                      seguirParaPagamento(
                        ofertaDeProdutos.roleId,
                        ofertaDeProdutos.allRegistered,
                        ofertaDeProdutos.pendentes.length > 0,
                        ofertaDeProdutos.pendentes
                      )
                    }
                    onSelecaoChange={setProdutosNaSacola}
                  />
                ) : (
                  <FormProvider
                    {...(stepMethods[currentStep - 1].formMethods as any)}
                    key={currentStep - 1}
                  >
                    <form
                      onSubmit={(
                        stepMethods[currentStep - 1].formMethods as any
                      ).handleSubmit(stepMethods[currentStep - 1].onSubmit)}
                    >
                      {React.createElement(
                        stepMethods[currentStep - 1].component as any,
                        stepMethods[currentStep - 1].props as any
                      )}

                      <Box sx={styles.acoes}>
                        <Button
                          variant="outlined"
                          color="inherit"
                          sx={styles.voltar}
                          onClick={currentStep === 1 ? handleClose : handleBack}
                        >
                          {currentStep === 1 ? 'Cancelar' : 'Voltar'}
                        </Button>

                        <Button
                          type="submit"
                          sx={styles.avancar}
                          disabled={
                            !canProceedToNextStep() ||
                            isLoadingRegister ||
                            loadingPayment
                          }
                          endIcon={
                            currentStep === STEPS_SUB.length ? (
                              <Check />
                            ) : (
                              <ArrowForward />
                            )
                          }
                        >
                          {currentStep === STEPS_SUB.length
                            ? pagaNaHora
                              ? 'Ir para o pagamento'
                              : 'Confirmar inscrição'
                            : 'Continuar'}
                        </Button>
                      </Box>
                      {currentStep === STEPS_SUB.length && pagaNaHora && (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mt: 1.5, textAlign: { sm: 'right' } }}
                        >
                          A vaga só é garantida depois que o pagamento for
                          aprovado.
                        </Typography>
                      )}
                    </form>
                  </FormProvider>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} md={4}>
              <SubscribeSummary
                itens={itensDoResumo}
                produtos={produtosNaSacola}
                mostrarValores
                recebePagamentoOnline={recebePagamentoOnline}
                taxaDeServico={event?.church?.serviceFee}
                voucher={voucher}
                // inscrição feita, o voucher já foi gasto (ou recusado): um
                // código conferido agora apareceria no resumo sem nunca ser
                // gasto, e o ✕ tiraria do resumo um desconto que já vale
                onAplicarVoucher={
                  ofertaDeProdutos
                    ? undefined
                    : async (codigo) =>
                        setVoucher(
                          await conferirVoucher(event!.id, userId, codigo)
                        )
                }
                onRemoverVoucher={
                  ofertaDeProdutos ? undefined : () => setVoucher(null)
                }
              />
            </Grid>
          </Grid>
        </>
      )}

      <EventTermsDialog
        open={!!inscricaoAguardandoTermo}
        term={termoDoEvento}
        eventName={event?.name}
        loading={isLoadingRegister}
        onAccept={() => {
          if (inscricaoAguardandoTermo) {
            enviarInscricao(inscricaoAguardandoTermo, true);
          }
        }}
        onCancel={() => setInscricaoAguardandoTermo(null)}
      />
      {/* montado só enquanto espera: sai na hora, sem a animação de fechar
        por cima do aviso do resultado (o Swal fica abaixo dos modais) */}
      {aguardando && (
        <AguardandoPagamentoDialog
          eventId={event?.id}
          userId={userId}
          paymentId={aguardando.paymentId}
          link={aguardando.link}
          onFim={fimDoPagamento}
          onDesistir={desistirDoPagamento}
        />
      )}
      <ExitProductOfferDialog
        open={bloqueioDeRota.state === 'blocked' && !aguardando}
        onStay={() => bloqueioDeRota.reset?.()}
        onLeave={() => bloqueioDeRota.proceed?.()}
        semInscricaoAinda={!!ofertaDeProdutos?.pendentes.length}
      />
    </PageStyle>
  );
}

export { Subscribe };
