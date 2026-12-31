import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AxiosError } from 'axios';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Paper, useTheme } from '@mui/material';

import { PageStyle } from '../../../components/pageStyle';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { useGetGroupsByUser } from '../../../features/admin/events/api/getGroupsByUser';
import { usePostGuardianTerm } from '../../../features/admin/events/api/postGuardianTerm';
import { FormSelectGroupRole } from '../../../features/admin/events/components/formSelectGroupRole';
import { FormSelectRole } from '../../../features/admin/events/components/formSelectRole';
import {
  GROUP_ROLE_SELECT_SCHEMA,
  idadeDoTermo,
  ROLE_SELECT_SCHEMA,
} from '../../../features/admin/events/constants';
import { temDisponivel } from '../../../features/admin/events/products';
import {
  EventDetails,
  GroupRole,
  PayLoadGroup,
  SelectGroupRoleFormType,
  SelectRoleFormType,
} from '../../../features/admin/events/types';
import { useGetUsers } from '../../../features/admin/users/api/getUsers';
import { AguardandoPagamentoDialog } from '../../../features/events/components/aguardandoPagamentoDialog';
import { BarraDeAcoes } from '../../../features/events/components/barraDeAcoes';
import { BarraDosProdutos } from '../../../features/events/components/barraDosProdutos';
import { colunasDaInscricao } from '../../../features/events/components/colunasDaInscricao';
import {
  AbrindoAInscricao,
  AbrindoOPagamento,
} from '../../../features/events/components/esperasDaInscricao';
import { EventTermsDialog } from '../../../features/events/components/eventTermsDialog';
import { ExitProductOfferDialog } from '../../../features/events/components/exitProductOfferDialog';
import { FaixaDoEvento } from '../../../features/events/components/faixaDoEvento';
import { SemEvento } from '../../../features/events/components/paginaDoEvento/estados';
import { ProductOffer } from '../../../features/events/components/productOffer';
import {
  EtapaDaInscricao,
  SubscribeStepper,
} from '../../../features/events/components/subscribeStepper';
import { SubscribeSummary } from '../../../features/events/components/subscribeSummary';
import { coresDaInscricao } from '../../../features/events/coresDaPagina';
import {
  contaDaInscricao,
  ItemDoResumo,
} from '../../../features/events/resumoDaInscricao';
import { avisoDaTaxa } from '../../../features/events/taxaDeServico';
import { useAvisos } from '../../../features/events/useAvisos';
import { useIngressoDoLink } from '../../../features/events/useIngressoDoLink';
import { useInscricao } from '../../../features/events/useInscricao';
import { useSacola } from '../../../features/events/useSacola';
import { User } from '../../../types/user';
import { calculateAge, dataDoCalendario, formatCurrency } from '../../../utils';
import { jeitoDeRolar } from '../../../utils/rolagem';

const FORMULARIO = 'escolha-da-inscricao';

function Subscribe() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const escuro = useTheme().palette.mode === 'dark';
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';

  const consulta = useGetEvents({ eventId: id }, { enabled: !!id });
  const event = consulta.data as EventDetails | undefined;
  const { data: gruposDaPessoa } = useGetGroupsByUser(
    { userId },
    { enabled: !!userId }
  );
  const grupos = gruposDaPessoa as PayLoadGroup | undefined;
  const { data: usuario } = useGetUsers({ userId }, { enabled: !!userId });
  const nascimento = dataDoCalendario((usuario as User | undefined)?.birthday);

  const menor =
    !!nascimento &&
    !!event?.startDate &&
    calculateAge(nascimento, new Date(event.startDate)) <
      idadeDoTermo(event.data);
  const [termoAssinado, setTermoAssinado] = useState<File | null>(null);
  /**
   * O aviso do termo de menor foi lido. Estado da página, e não campo do
   * formulário: o schema é o mesmo para todo mundo, e exigir o aceite nele
   * travaria também quem é maior de idade, que nem chega a ver o aviso.
   */
  const [avisoDeMenorLido, setAvisoDeMenorLido] = useState(false);
  const { mutate: enviarTermoDeMenor } = usePostGuardianTerm();

  const cores = useMemo(
    () => coresDaInscricao(event?.data?.colors, escuro),
    [event, escuro]
  );
  /** Variante esgotada não conta: produto sem nada à venda nem aparece */
  const produtos = useMemo(
    () =>
      (event?.products ?? []).filter(({ variants }) =>
        variants.some(({ available }) => temDisponivel(available))
      ),
    [event?.products]
  );
  const sacola = useSacola(produtos);

  const { avisar, janela } = useAvisos(cores);
  const inscricao = useInscricao({
    event,
    userId,
    produtos,
    avisar,
    recarregarEvento: consulta.refetch,
    onInscrito: () => {
      if (menor && termoAssinado) {
        enviarTermoDeMenor({ eventId: id, userId, termFile: termoAssinado });
      }
    },
  });
  const { oferta, pagamento, saida, termo, voucher, recebePagamentoOnline } =
    inscricao;

  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [gruposDaEtapa2, setGruposDaEtapa2] = useState<GroupRole[] | null>(
    null
  );
  const formDosGrupos = useForm<SelectGroupRoleFormType>({
    resolver: zodResolver(GROUP_ROLE_SELECT_SCHEMA),
    defaultValues: { groupRoleId: [] },
  });
  const formDosIngressos = useForm<SelectRoleFormType>({
    resolver: zodResolver(ROLE_SELECT_SCHEMA),
    defaultValues: { groupRole: [] },
  });
  const { setValue: setGrupos } = formDosGrupos;
  useIngressoDoLink(
    event,
    grupos,
    useCallback(
      (grupo) =>
        setGrupos('groupRoleId', [grupo], {
          shouldValidate: true,
          shouldDirty: true,
        }),
      [setGrupos]
    )
  );

  /**
   * O que a pessoa escolheu até agora, para o resumo ao lado. Lê os dois
   * formulários em tempo real: a mesma linha nasce na etapa dos grupos, sem
   * preço, e ganha o valor quando o ingresso é escolhido.
   */
  const gruposEscolhidos = formDosGrupos.watch('groupRoleId') ?? [];
  const ingressosEscolhidos = formDosIngressos.watch('groupRole') ?? [];
  const itens: ItemDoResumo[] = (event?.groupRoles ?? [])
    .filter((grupo) => grupo.id && gruposEscolhidos.includes(grupo.id))
    .map((grupo) => {
      const escolha = ingressosEscolhidos.find(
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
  const { total } = contaDaInscricao(itens, sacola.linhas, voucher);

  // etapa nova começa do alto, e não de onde a anterior estava
  const etapaNaTela = oferta ? 3 : etapa;
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    document
      .getElementById('layout-scroll')
      ?.scrollTo({ top: 0, behavior: jeitoDeRolar() });
  }, [etapaNaTela]);
  const resumo = useRef<HTMLElement>(null);

  const irAoEvento = () => navigate(`/eventos/${id}`);

  if (consulta.isLoading) {
    return (
      <PageStyle>
        <AbrindoAInscricao />
      </PageStyle>
    );
  }
  if (!event) {
    const status = (consulta.error as AxiosError | null)?.response?.status;
    return (
      <SemEvento
        falhou={!!consulta.error && status !== 404 && status !== 400}
        tentando={consulta.isFetching}
        onTentar={() => consulta.refetch()}
        onVerOutros={() => navigate('/home')}
      />
    );
  }

  // inscrição só com pagamento, e sobra o que pagar depois do voucher: o botão
  // final leva ao pagamento, e não a uma inscrição que já estaria feita
  const pagaNaHora = !!event.church?.paymentRequired && total > 0;
  const enviando = inscricao.enviando || pagamento.abrindo;
  const taxaDeServico = event.church?.serviceFee;

  /**
   * "Produtos" só existe quando o evento tem o que vender: anunciar uma etapa
   * que não vai acontecer é pior que não anunciar nenhuma.
   */
  const passos: EtapaDaInscricao[] = [
    'Grupos',
    'Ingressos',
    ...(produtos.length > 0 || oferta ? (['Produtos'] as const) : []),
  ];

  const escolha =
    etapa === 1 ? (
      <FormProvider {...formDosGrupos}>
        <form
          id={FORMULARIO}
          onSubmit={formDosGrupos.handleSubmit(({ groupRoleId }) => {
            setGruposDaEtapa2(
              event.groupRoles.filter((g) => groupRoleId.includes(g.id!))
            );
            setEtapa(2);
          })}
        >
          <FormSelectGroupRole event={event} groups={grupos} />
        </form>
      </FormProvider>
    ) : (
      <FormProvider {...formDosIngressos}>
        <form
          id={FORMULARIO}
          onSubmit={formDosIngressos.handleSubmit(({ groupRole }) =>
            inscricao.inscrever(groupRole.flatMap(({ roleIds }) => roleIds))
          )}
        >
          <FormSelectRole
            groupRoles={gruposDaEtapa2}
            posicaoDoGrupo={(grupo) =>
              event.groupRoles.findIndex((g) => g.id === grupo)
            }
            isMinor={menor}
            idadeDoTermo={idadeDoTermo(event.data)}
            minorTermUrl={event.data?.minorTermUrl}
            signedTermFile={termoAssinado}
            onSignedTermFileChange={setTermoAssinado}
            avisoLido={avisoDeMenorLido}
            onAvisoLidoChange={setAvisoDeMenorLido}
          />
        </form>
      </FormProvider>
    );

  // menor (pela idade do evento) só avança depois de marcar que leu o aviso
  const podeSeguir =
    etapa === 1
      ? formDosGrupos.formState.isValid
      : formDosIngressos.formState.isValid && (!menor || avisoDeMenorLido);

  return (
    <PageStyle sx={cores}>
      <AbrindoOPagamento open={pagamento.esperaVisivel} />
      {pagamento.janelaDaForma}
      {janela}

      <Box sx={{ display: 'grid', gap: 2 }}>
        <FaixaDoEvento event={event} rotulo="Inscrição" onVoltar={irAoEvento} />
        <SubscribeStepper
          passos={passos}
          atual={etapaNaTela}
          onVoltar={oferta || enviando ? undefined : () => setEtapa(1)}
        />

        <Box sx={colunasDaInscricao}>
          <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
            <Paper
              key={etapaNaTela}
              elevation={0}
              sx={{
                p: { xs: 1.5, sm: 2.5 },
                pt: { sm: 2 },
                borderRadius: '14px',
                border: '1px solid',
                borderColor: 'divider',
                minWidth: 0,
                '@keyframes trocarEtapa': {
                  from: { opacity: 0, translate: '18px 0' },
                },
                '@media (prefers-reduced-motion: no-preference)': {
                  animation: 'trocarEtapa .4s cubic-bezier(.2, .7, .2, 1)',
                },
              }}
            >
              {oferta ? (
                <ProductOffer
                  products={produtos}
                  sacola={sacola}
                  loading={inscricao.comprando || pagamento.abrindo}
                  faltaPagar={oferta.pendentes.length > 0}
                  cores={cores}
                />
              ) : (
                escolha
              )}
            </Paper>

            {oferta ? (
              <BarraDosProdutos
                sacola={sacola}
                // a taxa entra conforme a forma de pagamento, escolhida depois
                taxa={
                  recebePagamentoOnline && sacola.total > 0
                    ? avisoDaTaxa(taxaDeServico)
                    : null
                }
                textoSeguir={
                  recebePagamentoOnline
                    ? 'Finalizar compra'
                    : 'Confirmar compra'
                }
                enviando={inscricao.comprando || pagamento.abrindo}
                onSeguir={() => inscricao.comprarProdutos(sacola.itens)}
                onRecusar={inscricao.seguirSemProdutos}
              />
            ) : (
              <BarraDeAcoes
                formulario={FORMULARIO}
                textoVoltar={etapa === 1 ? 'Cancelar' : 'Voltar'}
                onVoltar={etapa === 1 ? irAoEvento : () => setEtapa(1)}
                principal={
                  etapa === 1
                    ? 'Continuar'
                    : pagaNaHora
                      ? 'Ir para o pagamento'
                      : 'Confirmar inscrição'
                }
                disabled={!podeSeguir}
                enviando={enviando}
                valor={
                  !itens.some(({ ingresso }) => ingresso)
                    ? 'Sua escolha'
                    : total > 0
                      ? formatCurrency(total)
                      : 'Grátis'
                }
                onVerResumo={() =>
                  resumo.current?.scrollIntoView({
                    behavior: jeitoDeRolar(),
                    block: 'center',
                  })
                }
                aviso={
                  etapa === 2 &&
                  pagaNaHora &&
                  'A vaga só é garantida depois que o pagamento for aprovado.'
                }
              />
            )}
          </Box>

          <SubscribeSummary
            ref={resumo}
            itens={itens}
            produtos={sacola.linhas}
            nomeDoEvento={event.name}
            logoUrl={event.data?.logoUrl}
            recebePagamentoOnline={recebePagamentoOnline}
            taxaDeServico={taxaDeServico}
            voucher={voucher}
            onAplicarVoucher={inscricao.aplicarVoucher}
            onRemoverVoucher={inscricao.removerVoucher}
          />
        </Box>
      </Box>

      <EventTermsDialog
        open={termo.aberto}
        term={termo.texto}
        eventName={event.name}
        loading={inscricao.enviando}
        onAccept={termo.aceitar}
        onCancel={termo.cancelar}
      />
      {/* montado só enquanto espera: sai na hora, sem a animação de fechar por
          cima do aviso do resultado (o Swal fica abaixo dos modais) */}
      {pagamento.aguardando && (
        <AguardandoPagamentoDialog
          eventId={event.id}
          userId={userId}
          paymentId={pagamento.aguardando.paymentId}
          link={pagamento.aguardando.link}
          onFim={pagamento.aoTerminar}
          onDesistir={pagamento.aoDesistir}
        />
      )}
      <ExitProductOfferDialog
        open={saida.perguntando}
        onStay={saida.ficar}
        onLeave={saida.sair}
        semInscricaoAinda={!!oferta?.pendentes.length}
      />
    </PageStyle>
  );
}

export { Subscribe };
