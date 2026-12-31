import { useEffect, useState } from 'react';
import { useForm, FormProvider, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography } from '@mui/material';
import { Check, CheckCircleOutlined, ChevronLeft } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { Role } from '../../../../constants/roles';
import {
  SEM_CERTIFICADO,
  certificadoParaEnvio,
  useGetCertificado,
} from '../../../../features/admin/events/api/certificado';
import { useGetEvents } from '../../../../features/admin/events/api/getEvents';
import { usePutUpdateEvent } from '../../../../features/admin/events/api/putEvent';
import { MolduraDoCadastro } from '../../../../features/admin/events/components/cadastro/moldura';
import { OQueMudou } from '../../../../features/admin/events/components/cadastro/oQueMudou';
import { PreviaDoIngresso } from '../../../../features/admin/events/components/cadastro/previaDoIngresso';
import {
  Pendencia,
  RodapeDoCadastro,
} from '../../../../features/admin/events/components/cadastro/rodape';
import { useAvisoAoSair } from '../../../../features/admin/events/components/cadastro/useAvisoAoSair';
import { useIgrejas } from '../../../../features/admin/events/components/cadastro/useIgrejas';
import { FormDateAndLocal } from '../../../../features/admin/events/components/formDateAndLocal';
import { FormEquipe } from '../../../../features/admin/events/components/formEquipe';
import { FormEventModules } from '../../../../features/admin/events/components/formEventModules';
import { FormGeneralInfo } from '../../../../features/admin/events/components/formGeneralInfo';
import { FormLogoAndCover } from '../../../../features/admin/events/components/formLogoAndCover';
import { FormProducts } from '../../../../features/admin/events/components/formProducts';
import { FormRegistrationSettings } from '../../../../features/admin/events/components/formRegistrationSettings';
import { FormTerms } from '../../../../features/admin/events/components/formTerms';
import { SelectCategoryEvent } from '../../../../features/admin/events/components/selectCategoryEvent';
import {
  DATE_AND_LOCAL_SCHEMA,
  EVENT_LOGO_SCHEMA,
  GENERAL_INFO_SCHEMA,
  MODULES_SCHEMA,
  PRODUCTS_SCHEMA,
  REGISTRATION_SETTINGS_SCHEMA,
  STEPS,
  TERMS_SCHEMA,
  idadeDoTermo,
} from '../../../../features/admin/events/constants';
import { equipeParaEnvio } from '../../../../features/admin/events/equipe';
import { coresParaSalvar } from '../../../../features/admin/events/eventColors';
import { moduloAtivo } from '../../../../features/admin/events/eventModules';
import { mudancasDoEvento } from '../../../../features/admin/events/mudancas';
import { pendenciasDoFormulario } from '../../../../features/admin/events/pendencias';
import {
  produtosParaEnvio,
  produtosParaFormulario,
} from '../../../../features/admin/events/products';
import { textoDoTermo } from '../../../../features/admin/events/terms';
import {
  DateAndLocalFormType,
  EquipeFormType,
  EventDetails,
  EventLogoFormType,
  GeneralInfoFormType,
  GroupRole,
  ModulesFormType,
  ProductsFormType,
  RegistrationSettingsFormType,
  TermsFormType,
} from '../../../../features/admin/events/types';
import { BotaoEnviando } from '../../../../features/events/components/botaoEnviando';
import { useRole } from '../../../../hooks/useRole';
import { COR_DA_MARCA } from '../../../../themes/cores';

function Edit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: eventData, refetch: buscarEvento } = useGetEvents(
    {
      eventId: id,
      painel: true,
    },
    {
      enabled: !!id,
    }
  );
  const event = eventData as EventDetails;
  // o certificado vem à parte: tem a assinatura de gente, e não vai no evento
  const { data: certificado, refetch: buscarCertificado } = useGetCertificado(
    id || ''
  );
  // a equipe do evento é do admin da igreja; o admin de evento não a vê aqui
  const { isSuperAdmin, perfilNaIgreja } = useRole();
  const defineEquipe =
    isSuperAdmin ||
    (!!event?.churchId && perfilNaIgreja(event.churchId) === Role.ADMIN);
  const getDefaultEquipeValues = (event?: EventDetails): EquipeFormType => ({
    admins: (event?.admins ?? []).map(({ user }) => ({
      id: user.id,
      fullName: user.fullName,
      profilePhotoUrl: user.profilePhotoUrl,
      detalhe: user.email,
    })),
    tesoureiros: (event?.treasurers ?? []).map(({ kind, user }) => ({
      id: user.id,
      fullName: user.fullName,
      profilePhotoUrl: user.profilePhotoUrl,
      detalhe: user.email,
      kind,
    })),
  });

  const getDefaultGeneralInfoValues = (
    event?: EventDetails
  ): GeneralInfoFormType => ({
    name: event?.name || '',
    description: event?.data?.description || '',
    shortDescription: event?.data?.shortDescription || '',
    hideVacancies: !!event?.data?.hideVacancies,
    groupLink: event?.groupLink || '',
    status: event?.status ?? 'ACTIVE',
    // só o super admin enxerga e altera o campo; o backend ignora o que vier
    // dos outros perfis
    churchId: event?.churchId || '',
  });
  const getDefaultDateAndLocalValues = (
    event?: EventDetails
  ): DateAndLocalFormType => ({
    startDate: event?.startDate ? new Date(event.startDate) : new Date(),
    endDate: event?.endDate ? new Date(event.endDate) : new Date(),
    localName: event?.data?.localName || '',
    zipCode: event?.data?.zipCode || '',
    state: event?.data?.state || '',
    city: event?.data?.city || '',
    neighborhood: event?.data?.neighborhood || '',
    address: event?.data?.address || '',
    number: event?.data?.number || '',
    linkMaps: event?.data?.linkMaps || '',
  });
  const getDefaultRegistrationSettingsValues = (
    event?: EventDetails
  ): RegistrationSettingsFormType => ({
    groupRoles:
      event?.groupRoles.map((groupRole) => ({
        id: groupRole.id,
        name: groupRole.name,
        capacity: groupRole.capacity,
        link: groupRole.link || '',
        active: groupRole.active ?? true,
        opensAt: groupRole.opensAt ?? null,
        closesAt: groupRole.closesAt ?? null,
        roles: groupRole.roles.map((role) => ({
          id: role.id,
          price: role.price || 0,
          description: role.description,
          registered: role.registered || 0,
          waitlisted: role.waitlisted || 0,
        })),
      })) || [],
  });
  const getDefaultEventLogoValues = (
    event?: EventDetails
  ): EventLogoFormType => ({
    logoUrl: event?.data?.logoUrl ? event?.data?.logoUrl : undefined,
    coverUrl: event?.data?.coverUrl ? event?.data?.coverUrl : undefined,
    primaryColor: event?.data?.colors?.primary,
    secondaryColor: event?.data?.colors?.secondary,
    tertiaryColor: event?.data?.colors?.tertiary,
  });
  /**
   * Evento sem a chave `modules` é evento anterior ao passo: tudo ligado, como
   * ele sempre esteve.
   */
  const getDefaultModulesValues = (event?: EventDetails): ModulesFormType => ({
    moduleBedrooms: moduloAtivo(event?.data, 'bedrooms'),
    moduleTeams: moduloAtivo(event?.data, 'teams'),
    moduleTransport: moduloAtivo(event?.data, 'transport'),
    showQuadrante: event?.data?.showQuadrante === true,
    certificate: certificado ?? SEM_CERTIFICADO,
  });
  const getDefaultTermsValues = (event?: EventDetails): TermsFormType => ({
    minorTermUrl: event?.data?.minorTermUrl
      ? event?.data?.minorTermUrl
      : undefined,
    registrationTerm: event?.data?.registrationTerm || '',
    minorAgeLimit: idadeDoTermo(event?.data),
  });

  const { nomeDaIgreja } = useIgrejas();
  const [passo, setPasso] = useState(1);
  const [conferindo, setConferindo] = useState(false);
  /** Para onde a pessoa ia quando o aviso de sair sem salvar abriu */
  const [saida, setSaida] = useState<(() => void) | null>(null);
  const [salvou, setSalvou] = useState(false);
  const methodsGeneralInfo = useForm<GeneralInfoFormType>({
    resolver: zodResolver(GENERAL_INFO_SCHEMA),
    defaultValues: getDefaultGeneralInfoValues(event),
    mode: 'onChange',
  });
  const methodsDateAndTime = useForm<DateAndLocalFormType>({
    resolver: zodResolver(DATE_AND_LOCAL_SCHEMA),
    defaultValues: getDefaultDateAndLocalValues(event),
    mode: 'onChange',
  });
  const methodsRegistrationSettings = useForm<RegistrationSettingsFormType>({
    resolver: zodResolver(REGISTRATION_SETTINGS_SCHEMA),
    defaultValues: getDefaultRegistrationSettingsValues(event),
    mode: 'onChange',
  });
  const methodsEventLogo = useForm<EventLogoFormType>({
    resolver: zodResolver(EVENT_LOGO_SCHEMA),
    defaultValues: getDefaultEventLogoValues(event),
    mode: 'onChange',
  });
  const methodsTerms = useForm<TermsFormType>({
    resolver: zodResolver(TERMS_SCHEMA),
    defaultValues: getDefaultTermsValues(event),
    mode: 'onChange',
  });
  const methodsModules = useForm<ModulesFormType>({
    resolver: zodResolver(MODULES_SCHEMA),
    defaultValues: getDefaultModulesValues(event),
    mode: 'onChange',
  });
  const methodsProducts = useForm<ProductsFormType>({
    resolver: zodResolver(PRODUCTS_SCHEMA),
    defaultValues: {
      publicStore: !!event?.data?.publicStore,
      products: produtosParaFormulario(event?.products),
    },
    mode: 'onChange',
  });
  const methodsEquipe = useForm<EquipeFormType>({
    defaultValues: getDefaultEquipeValues(event),
  });
  const preencher = (event: EventDetails) => {
    methodsGeneralInfo.reset(getDefaultGeneralInfoValues(event));
    methodsDateAndTime.reset(getDefaultDateAndLocalValues(event));
    methodsRegistrationSettings.reset(
      getDefaultRegistrationSettingsValues(event)
    );
    methodsEventLogo.reset(getDefaultEventLogoValues(event));
    methodsTerms.reset(getDefaultTermsValues(event));
    methodsModules.reset(getDefaultModulesValues(event));
    methodsProducts.reset({
      publicStore: !!event.data?.publicStore,
      products: produtosParaFormulario(event.products),
    });
    methodsEquipe.reset(getDefaultEquipeValues(event));
  };
  /** Vem à parte, antes ou depois do evento, e não mexe no resto do passo */
  const preencherCertificado = (
    certificate: ModulesFormType['certificate']
  ) => {
    methodsModules.reset(
      {
        ...(methodsModules.formState.defaultValues as ModulesFormType),
        certificate,
      },
      { keepValues: true }
    );
    methodsModules.setValue('certificate', certificate);
  };
  useEffect(() => {
    if (event) preencher(event);
  }, [event]);
  useEffect(() => {
    if (certificado) preencherCertificado(certificado);
  }, [certificado]);
  const { mutate: mutatePutUpdateEvent, isLoading: isLoadingEdit } =
    usePutUpdateEvent({
      // a página continua aberta, com o que o servidor guardou
      onSuccess: async () => {
        const [{ data: novo }, { data: certificadoNovo }] = await Promise.all([
          buscarEvento(),
          buscarCertificado(),
        ]);
        if (novo) preencher(novo as EventDetails);
        if (certificadoNovo) preencherCertificado(certificadoNovo);
        setSalvou(true);
      },
    });

  async function registrationSettingsSubmit() {
    const [
      validDateAndTime,
      validGeneralInfo,
      validEventLogo,
      validModules,
      validTerms,
      validRegistrationSettings,
      validProducts,
    ] = await Promise.all([
      methodsDateAndTime.trigger(),
      methodsGeneralInfo.trigger(),
      methodsEventLogo.trigger(),
      methodsModules.trigger(),
      methodsTerms.trigger(),
      methodsRegistrationSettings.trigger(),
      methodsProducts.trigger(),
    ]);

    if (
      !validDateAndTime ||
      !validGeneralInfo ||
      !validEventLogo ||
      !validModules ||
      !validTerms ||
      !validRegistrationSettings ||
      !validProducts
    ) {
      toast.error(
        'Não foi possível editar o evento. Verifique se todos os dados foram preenchidos corretamente.'
      );
      return;
    }

    if (!id) {
      toast.error('Erro ao editar o evento');
      return;
    }
    methodsRegistrationSettings.trigger().then(async (isValid) => {
      if (isValid) {
        const generalInfoData = methodsGeneralInfo.getValues();
        const dateAndTimeData = methodsDateAndTime.getValues();
        const registrationSettingsData =
          methodsRegistrationSettings.getValues();
        const groupRolesWithouRegistered =
          registrationSettingsData.groupRoles.map(
            ({ roles, ...groupRole }) => ({
              ...groupRole,
              roles: roles.map(({ registered, waitlisted, ...role }) => ({
                ...role,
              })),
            })
          );
        try {
          const finalData = {
            name: generalInfoData.name,
            groupLink: generalInfoData.groupLink || '',
            status: generalInfoData.status,
            churchId: generalInfoData.churchId,
            startDate: new Date(dateAndTimeData.startDate),
            endDate: new Date(dateAndTimeData.endDate),
            type: event.type,
            groupRoles: groupRolesWithouRegistered,
            products: produtosParaEnvio(methodsProducts.getValues().products),
            ...(defineEquipe ? equipeParaEnvio(methodsEquipe.getValues()) : {}),
            // sem a configuração carregada, não manda: o servidor não mexe
            ...(certificado
              ? {
                  certificate: certificadoParaEnvio(
                    methodsModules.getValues().certificate
                  ),
                }
              : {}),
            data: {
              description: generalInfoData.description,
              shortDescription: generalInfoData.shortDescription,
              hideVacancies: generalInfoData.hideVacancies,
              publicStore: !!methodsProducts.getValues().publicStore,
              localName: dateAndTimeData.localName,
              zipCode: dateAndTimeData.zipCode,
              state: dateAndTimeData.state,
              city: dateAndTimeData.city,
              neighborhood: dateAndTimeData.neighborhood,
              address: dateAndTimeData.address,
              number: dateAndTimeData.number,
              linkMaps: dateAndTimeData.linkMaps,
              registrationTerm: textoDoTermo(
                methodsTerms.getValues().registrationTerm
              ),
              minorAgeLimit: methodsTerms.getValues().minorAgeLimit ?? 16,
              colors: coresParaSalvar(methodsEventLogo.getValues()),
              modules: {
                bedrooms: methodsModules.getValues().moduleBedrooms,
                teams: methodsModules.getValues().moduleTeams,
                transport: methodsModules.getValues().moduleTransport,
              },
              showQuadrante: methodsModules.getValues().showQuadrante,
            },
          };
          mutatePutUpdateEvent({
            data: finalData,
            id: id!,
            files: {
              logoFile: methodsEventLogo.getValues().eventLogo?.[0],
              coverFile: methodsEventLogo.getValues().eventCover?.[0],
              termFile: methodsTerms.getValues().eventTerm?.[0],
            },
          });
        } catch (error) {
          console.error('Erro ao converter arquivos:', error);
          toast.error('Erro ao processar as imagens');
        }
      }
    });
  }

  const passos = STEPS.filter((step) => step.id !== 9 || defineEquipe);
  const igreja =
    nomeDaIgreja(methodsGeneralInfo.watch('churchId')) || event?.church?.name;
  const nome = methodsGeneralInfo.watch('name');
  const telas = [
    { tela: <SelectCategoryEvent tipo={event?.type} /> },
    {
      schema: GENERAL_INFO_SCHEMA,
      metodos: methodsGeneralInfo,
      tela: <FormGeneralInfo igreja={igreja} />,
    },
    {
      schema: DATE_AND_LOCAL_SCHEMA,
      metodos: methodsDateAndTime,
      tela: <FormDateAndLocal status={methodsGeneralInfo.watch('status')} />,
    },
    {
      schema: MODULES_SCHEMA,
      metodos: methodsModules,
      tela: <FormEventModules eventName={nome} />,
    },
    {
      schema: EVENT_LOGO_SCHEMA,
      metodos: methodsEventLogo,
      tela: <FormLogoAndCover eventName={nome} eventType={event?.type} />,
    },
    { schema: TERMS_SCHEMA, metodos: methodsTerms, tela: <FormTerms /> },
    {
      schema: REGISTRATION_SETTINGS_SCHEMA,
      metodos: methodsRegistrationSettings,
      tela: <FormRegistrationSettings />,
    },
    {
      schema: PRODUCTS_SCHEMA,
      metodos: methodsProducts,
      tela: <FormProducts />,
    },
    {
      metodos: methodsEquipe,
      tela: <FormEquipe churchId={event?.churchId ?? null} />,
    },
  ] as {
    schema?: typeof GENERAL_INFO_SCHEMA;
    metodos?: UseFormReturn<any>;
    tela: JSX.Element;
  }[];

  // o "Salvar" envia todos os passos de uma vez, então confere todos. O
  // `watch` também é o que faz a página acompanhar cada mudança
  const pendencias = telas.flatMap(({ schema, metodos }, i): Pendencia[] => {
    const valores = metodos?.watch();
    return schema
      ? pendenciasDoFormulario(schema, valores).map((texto) => ({
          passo: i + 1,
          texto,
        }))
      : [];
  });
  const mudancas = event
    ? mudancasDoEvento(
        {
          geral: methodsGeneralInfo,
          local: methodsDateAndTime,
          modulos: methodsModules,
          imagens: methodsEventLogo,
          termos: methodsTerms,
          inscricoes: methodsRegistrationSettings,
          produtos: methodsProducts,
          equipe: methodsEquipe,
        },
        (churchId) => nomeDaIgreja(churchId) || 'sem igreja'
      )
    : [];
  useAvisoAoSair(mudancas.length > 0);

  /** Abre o passo da pendência com os erros marcados */
  function mostrarPendencia({ passo: idDoPasso }: Pendencia) {
    setPasso(idDoPasso);
    telas[idDoPasso - 1].metodos?.handleSubmit(() => undefined)();
  }

  const sair = (para: () => void) =>
    mudancas.length ? setSaida(() => para) : para();
  const irParaOPainel = () =>
    navigate(`/admin/eventos/${id}/detalhes/usuarios`);

  function salvar() {
    setConferindo(false);
    registrationSettingsSubmit();
  }

  // a guarda da rota já esperou o evento chegar
  if (!event) return null;

  const { metodos, tela } = telas[passo - 1];
  const doPasso = passos.findIndex((step) => step.id === passo);
  const proximo = passos[doPasso + 1];
  const quantas = `${mudancas.length} ${mudancas.length === 1 ? 'mudança' : 'mudanças'}`;

  return (
    <>
      <MolduraDoCadastro
        titulo="Editar evento"
        descricao={event.name}
        acao={
          <Button
            variant="outlined"
            startIcon={<ChevronLeft />}
            onClick={() => sair(irParaOPainel)}
            aria-label="Painel do evento"
            sx={(theme) => ({
              backgroundColor: 'background.paper',
              // no celular fica só a seta, no canto da faixa
              [theme.breakpoints.down('sm')]: {
                position: 'absolute',
                top: 14,
                right: 16,
                minWidth: 44,
                p: 0,
                '& .MuiButton-startIcon': { m: 0 },
                '& .nome': { display: 'none' },
              },
            })}
          >
            <span className="nome">Painel do evento</span>
          </Button>
        }
        escolheNaLista
        passos={passos}
        atual={passo}
        onPasso={setPasso}
        estado={(idDoPasso) => ({
          mudancas: mudancas.filter((m) => m.passo === idDoPasso).length,
          falta: pendencias.some((p) => p.passo === idDoPasso),
        })}
        tituloDoIngresso="O ingresso do evento"
        ingresso={
          <PreviaDoIngresso
            tipo={event.type}
            geral={methodsGeneralInfo.watch()}
            local={methodsDateAndTime.watch()}
            modulos={methodsModules.watch()}
            imagens={methodsEventLogo.watch()}
            grupos={
              methodsRegistrationSettings.watch('groupRoles') as GroupRole[]
            }
            temProdutos={methodsProducts.watch('products').length > 0}
            igreja={igreja}
          />
        }
        rodape={
          <RodapeDoCadastro
            pendencias={pendencias}
            onPendencia={mostrarPendencia}
            voltar={
              doPasso === 0 ? (
                <Button
                  variant="outlined"
                  onClick={() => sair(() => navigate(-1))}
                >
                  Cancelar
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  onClick={() => setPasso(passos[doPasso - 1].id)}
                >
                  Voltar
                </Button>
              )
            }
            recado={
              mudancas.length ? (
                <Button
                  className="aviso"
                  onClick={() => setConferindo(true)}
                  sx={{
                    gap: 1,
                    px: 1,
                    color: 'text.primary',
                    backgroundColor: `color-mix(in srgb, ${COR_DA_MARCA.laranja} 14%, transparent)`,
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      minWidth: 24,
                      px: 0.75,
                      borderRadius: 1,
                      lineHeight: '24px',
                      fontSize: 13,
                      color: '#16141B',
                      backgroundColor: COR_DA_MARCA.laranja,
                    }}
                  >
                    {mudancas.length}
                  </Box>
                  {mudancas.length === 1 ? 'mudança' : 'mudanças'}
                  <Box component="span" sx={{ color: 'primary.main' }}>
                    Conferir
                  </Box>
                </Button>
              ) : (
                <Typography
                  role="status"
                  sx={{
                    display: { xs: salvou ? 'flex' : 'none', sm: 'flex' },
                    alignItems: 'center',
                    gap: 0.75,
                    fontSize: 14,
                    color: 'text.secondary',
                    '& svg': { fontSize: 20, color: 'success.main' },
                  }}
                >
                  {salvou ? (
                    <>
                      <CheckCircleOutlined />
                      Tudo salvo
                    </>
                  ) : (
                    'Nenhuma mudança'
                  )}
                </Typography>
              )
            }
          >
            {proximo && (
              <Button
                className="direita"
                variant="outlined"
                onClick={() => setPasso(proximo.id)}
              >
                Próximo
              </Button>
            )}
            <BotaoEnviando
              className="direita"
              enviando={isLoadingEdit}
              frase="Salvando..."
              disabled={!mudancas.length || pendencias.length > 0}
              endIcon={!isLoadingEdit && <Check />}
              // o que mexe com outras pessoas passa pela conferência
              onClick={() =>
                mudancas.some(({ efeito }) => efeito)
                  ? setConferindo(true)
                  : salvar()
              }
            >
              Salvar
            </BotaoEnviando>
          </RodapeDoCadastro>
        }
      >
        <fieldset disabled={isLoadingEdit} style={{ display: 'contents' }}>
          {metodos ? (
            <FormProvider {...metodos} key={passo}>
              {tela}
            </FormProvider>
          ) : (
            tela
          )}
        </fieldset>
      </MolduraDoCadastro>

      <OQueMudou
        open={conferindo}
        onClose={() => setConferindo(false)}
        mudancas={mudancas}
        falta={pendencias.length > 0}
        onSalvar={salvar}
        onVerOQueFalta={() => {
          setConferindo(false);
          mostrarPendencia(pendencias[0]);
        }}
      />
      <ConfirmModal
        open={!!saida}
        onClose={() => setSaida(null)}
        title="Sair sem salvar?"
        message={`${quantas} ainda não ${mudancas.length === 1 ? 'foi salva e se perde' : 'foram salvas e se perdem'}.`}
        onConfirm={() => saida?.()}
        cancelLabel="Continuar"
        confirmLabel="Sair sem salvar"
        perigo
      />
    </>
  );
}

export { Edit };
