import { useState } from 'react';
import { FormProvider, useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Typography } from '@mui/material';
import { ArrowForward, Check, CheckCircleOutlined } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import {
  SEM_CERTIFICADO,
  certificadoParaEnvio,
} from '../../../../features/admin/events/api/certificado';
import { usePostCreateEvent } from '../../../../features/admin/events/api/postEvent';
import { EventoCriado } from '../../../../features/admin/events/components/cadastro/eventoCriado';
import { MolduraDoCadastro } from '../../../../features/admin/events/components/cadastro/moldura';
import {
  EventoNoIngresso,
  PreviaDoIngresso,
} from '../../../../features/admin/events/components/cadastro/previaDoIngresso';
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
  CATEGORY_EVENT_SCHEMA,
  DATE_AND_LOCAL_SCHEMA,
  EVENT_LOGO_SCHEMA,
  GENERAL_INFO_SCHEMA,
  GRUPOS_DO_TIPO,
  MODULES_SCHEMA,
  PRODUCTS_SCHEMA,
  REGISTRATION_SETTINGS_SCHEMA,
  STEPS,
  TERMS_SCHEMA,
} from '../../../../features/admin/events/constants';
import { equipeParaEnvio } from '../../../../features/admin/events/equipe';
import { coresParaSalvar } from '../../../../features/admin/events/eventColors';
import { pendenciasDoFormulario } from '../../../../features/admin/events/pendencias';
import { produtosParaEnvio } from '../../../../features/admin/events/products';
import { textoDoTermo } from '../../../../features/admin/events/terms';
import {
  CategoryEventFormType,
  DateAndLocalFormType,
  EquipeFormType,
  EventLogoFormType,
  EventType,
  GeneralInfoFormType,
  GroupRole,
  ModulesFormType,
  ProductsFormType,
  RegistrationSettingsFormType,
  TermsFormType,
} from '../../../../features/admin/events/types';
import { BotaoEnviando } from '../../../../features/events/components/botaoEnviando';

/** O cadastro do evento, passo a passo. Nada vai para o servidor antes do fim */
function Cadastro({ onOutro }: { onOutro: () => void }) {
  const navigate = useNavigate();
  const { igrejas, escolhe, nomeDaIgreja } = useIgrejas();
  const [passo, setPasso] = useState(1);
  /** até onde a pessoa já foi: dali para trás, a barra leva a qualquer passo */
  const [maisLonge, setMaisLonge] = useState(1);
  const [descartando, setDescartando] = useState(false);
  const [criado, setCriado] = useState<string>();

  const methodsCategoryEvent = useForm<CategoryEventFormType>({
    resolver: zodResolver(CATEGORY_EVENT_SCHEMA),
  });
  const methodsGeneralInfo = useForm<GeneralInfoFormType>({
    resolver: zodResolver(GENERAL_INFO_SCHEMA),
    defaultValues: {
      status: 'ACTIVE',
    },
  });
  const methodsDateAndTime = useForm<DateAndLocalFormType>({
    resolver: zodResolver(DATE_AND_LOCAL_SCHEMA),
  });

  const methodsEventLogo = useForm<EventLogoFormType>({
    resolver: zodResolver(EVENT_LOGO_SCHEMA),
  });
  const methodsTerms = useForm<TermsFormType>({
    resolver: zodResolver(TERMS_SCHEMA),
    // a regra de sempre; o switch da etapa de termos sobe para 18
    defaultValues: { minorAgeLimit: 16 },
  });
  const methodsModules = useForm<ModulesFormType>({
    resolver: zodResolver(MODULES_SCHEMA),
    // tudo ligado: é o estado de quem não mexeu, e o de todos os eventos que
    // já existem
    defaultValues: {
      moduleBedrooms: true,
      moduleTeams: true,
      moduleTransport: true,
      showQuadrante: false,
      certificate: SEM_CERTIFICADO,
    },
    mode: 'onChange',
  });
  const methodsRegistrationSettings = useForm<RegistrationSettingsFormType>({
    resolver: zodResolver(REGISTRATION_SETTINGS_SCHEMA),
    defaultValues: { groupRoles: [] },
  });
  const methodsProducts = useForm<ProductsFormType>({
    resolver: zodResolver(PRODUCTS_SCHEMA),
    defaultValues: { publicStore: false, products: [] },
  });
  // a equipe é opcional; a busca de pessoas é pela igreja do evento
  const methodsEquipe = useForm<EquipeFormType>({
    defaultValues: { admins: [], tesoureiros: [] },
  });

  const tipo = methodsCategoryEvent.watch('eventType');
  const geral = methodsGeneralInfo.watch();
  const igrejaDoEvento =
    geral.churchId || (igrejas.length === 1 && !escolhe ? igrejas[0].id : null);
  const ingresso: EventoNoIngresso = {
    tipo,
    geral,
    local: methodsDateAndTime.watch(),
    modulos: methodsModules.watch(),
    imagens: methodsEventLogo.watch(),
    grupos: methodsRegistrationSettings.watch('groupRoles') as GroupRole[],
    temProdutos: methodsProducts.watch('products').length > 0,
    igreja: nomeDaIgreja(igrejaDoEvento),
  };

  const { mutate: mutatePostCreateEvent, isLoading: isCreatingEvent } =
    usePostCreateEvent({ onSuccess: ({ id }) => setCriado(id) });

  // sem a categoria, ainda não há nada preenchido
  const comecou = !!tipo && !criado;
  useAvisoAoSair(comecou);

  /** Trocar a categoria troca os grupos que vêm prontos */
  function escolherTipo(novo: EventType) {
    if (novo === tipo) return;
    methodsCategoryEvent.setValue('eventType', novo);
    methodsRegistrationSettings.reset({ groupRoles: GRUPOS_DO_TIPO[novo] });
  }

  const passos = [
    {
      schema: CATEGORY_EVENT_SCHEMA,
      metodos: methodsCategoryEvent,
      tela: <SelectCategoryEvent tipo={tipo} onEscolher={escolherTipo} />,
    },
    {
      schema: GENERAL_INFO_SCHEMA,
      metodos: methodsGeneralInfo,
      tela: <FormGeneralInfo igreja={ingresso.igreja} />,
    },
    {
      schema: DATE_AND_LOCAL_SCHEMA,
      metodos: methodsDateAndTime,
      tela: <FormDateAndLocal status={geral.status} />,
    },
    {
      schema: MODULES_SCHEMA,
      metodos: methodsModules,
      tela: <FormEventModules eventName={geral.name} />,
    },
    {
      schema: EVENT_LOGO_SCHEMA,
      metodos: methodsEventLogo,
      tela: <FormLogoAndCover eventName={geral.name} eventType={tipo} />,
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
      tela: <FormEquipe churchId={igrejaDoEvento} />,
    },
  ] as {
    schema?: typeof GENERAL_INFO_SCHEMA;
    metodos: UseFormReturn<any>;
    tela: JSX.Element;
  }[];

  // o super admin não tem igreja no perfil para o backend herdar: sem a
  // escolha, a criação voltaria com 400 lá no fim
  const faltaIgreja = escolhe && !geral.churchId;
  const pendenciasPorPasso = passos.map(({ schema, metodos }, i) =>
    [
      ...(i === 1 && faltaIgreja ? ['Falta escolher a igreja'] : []),
      ...(schema ? pendenciasDoFormulario(schema, metodos.getValues()) : []),
    ].map((texto): Pendencia => ({ passo: i + 1, texto }))
  );
  const ultimo = passo === STEPS.length;
  // no fim valem todos: dá para voltar e mexer em qualquer passo
  const pendencias = ultimo
    ? pendenciasPorPasso.flat()
    : pendenciasPorPasso[passo - 1];

  function irPara(id: number) {
    setPasso(id);
    setMaisLonge((atual) => Math.max(atual, id));
  }

  /** Abre o passo da pendência com os erros marcados */
  async function mostrarPendencia({ passo: id }: Pendencia) {
    irPara(id);
    await passos[id - 1].metodos.handleSubmit(() => undefined)();
    if (id === 2 && faltaIgreja) {
      methodsGeneralInfo.setError('churchId', {
        message: 'Escolha a igreja do evento',
      });
    }
  }

  function criar() {
    if (isCreatingEvent) return;

    Promise.all([
      methodsRegistrationSettings.trigger(),
      methodsProducts.trigger(),
    ]).then(([gruposValidos, produtosValidos]) => {
      if (gruposValidos && produtosValidos) {
        const generalInfoData = methodsGeneralInfo.getValues();
        const dateAndTimeData = methodsDateAndTime.getValues();
        const registrationSettingsData =
          methodsRegistrationSettings.getValues();
        const eventLogoData = methodsEventLogo.getValues();
        const modulesData = methodsModules.getValues();
        const termsData = methodsTerms.getValues();

        try {
          const finalDataBase64 = {
            name: generalInfoData.name,
            groupLink: generalInfoData.groupLink || '',
            churchId: generalInfoData.churchId,
            status: generalInfoData.status,
            startDate: new Date(dateAndTimeData.startDate),
            endDate: new Date(dateAndTimeData.endDate),
            type: tipo!,
            groupRoles: registrationSettingsData.groupRoles,
            products: produtosParaEnvio(methodsProducts.getValues().products),
            ...equipeParaEnvio(methodsEquipe.getValues()),
            certificate: certificadoParaEnvio(modulesData.certificate),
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
              registrationTerm: textoDoTermo(termsData.registrationTerm),
              minorAgeLimit: termsData.minorAgeLimit ?? 16,
              colors: coresParaSalvar(eventLogoData),
              modules: {
                bedrooms: modulesData.moduleBedrooms,
                teams: modulesData.moduleTeams,
                transport: modulesData.moduleTransport,
              },
              showQuadrante: modulesData.showQuadrante,
            },
          };
          mutatePostCreateEvent({
            data: finalDataBase64,
            files: {
              logoFile: eventLogoData.eventLogo?.[0],
              coverFile: eventLogoData.eventCover?.[0],
              termFile: termsData.eventTerm?.[0],
            },
          });
        } catch (error) {
          console.error('Erro ao converter arquivos:', error);
          toast.error('Erro ao processar as imagens');
        }
      }
    });
  }

  if (criado) {
    return <EventoCriado id={criado} ingresso={ingresso} onOutro={onOutro} />;
  }

  const { metodos, tela } = passos[passo - 1];
  return (
    <>
      <MolduraDoCadastro
        titulo="Novo evento"
        descricao="Só é criado no último passo"
        passos={STEPS}
        atual={passo}
        onPasso={irPara}
        estado={(id) => {
          const visitado = id <= maisLonge;
          const falta = pendenciasPorPasso[id - 1].length > 0;
          return {
            feito: visitado && id !== passo && !falta,
            falta: visitado && id !== passo && falta,
            // para a frente, só com o passo aberto em ordem
            travado:
              isCreatingEvent ||
              !visitado ||
              (id > passo && pendenciasPorPasso[passo - 1].length > 0),
          };
        }}
        tituloDoIngresso="O ingresso até aqui"
        ingresso={<PreviaDoIngresso {...ingresso} />}
        rodape={
          <RodapeDoCadastro
            pendencias={pendencias}
            onPendencia={mostrarPendencia}
            voltar={
              passo === 1 ? (
                <Button
                  variant="outlined"
                  onClick={() =>
                    comecou ? setDescartando(true) : navigate(-1)
                  }
                >
                  Cancelar
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  disabled={isCreatingEvent}
                  onClick={() => irPara(passo - 1)}
                >
                  Voltar
                </Button>
              )
            }
            recado={
              !pendencias.length && (
                <Typography
                  sx={{
                    display: { xs: 'none', sm: 'flex' },
                    alignItems: 'center',
                    gap: 0.75,
                    fontSize: 14,
                    color: 'text.secondary',
                    '& svg': { fontSize: 20, color: 'success.main' },
                  }}
                >
                  {ultimo ? (
                    <>
                      <CheckCircleOutlined />
                      Tudo pronto para criar
                    </>
                  ) : (
                    `A seguir: ${STEPS[passo].label}`
                  )}
                </Typography>
              )
            }
          >
            <BotaoEnviando
              className="direita"
              type="submit"
              form="cadastro-do-evento"
              enviando={isCreatingEvent}
              frase="Criando..."
              disabled={pendencias.length > 0}
              endIcon={
                !isCreatingEvent && (ultimo ? <Check /> : <ArrowForward />)
              }
            >
              {ultimo ? 'Criar evento' : 'Próximo'}
            </BotaoEnviando>
          </RodapeDoCadastro>
        }
      >
        <FormProvider {...metodos} key={passo}>
          <form
            id="cadastro-do-evento"
            noValidate
            style={{ display: 'contents' }}
            onSubmit={metodos.handleSubmit(() => {
              if (pendencias.length) return;
              if (ultimo) criar();
              else irPara(passo + 1);
            })}
          >
            <fieldset
              disabled={isCreatingEvent}
              style={{ display: 'contents' }}
            >
              {tela}
            </fieldset>
          </form>
        </FormProvider>
      </MolduraDoCadastro>

      <ConfirmModal
        open={descartando}
        onClose={() => setDescartando(false)}
        title="Descartar este cadastro?"
        message="O que você preencheu até aqui se perde. O evento ainda não foi criado."
        onConfirm={() => navigate(-1)}
        cancelLabel="Continuar preenchendo"
        confirmLabel="Descartar"
        perigo
      />
    </>
  );
}

function Register() {
  // "Criar outro" recomeça com os formulários em branco
  const [vez, setVez] = useState(0);
  return <Cadastro key={vez} onOutro={() => setVez((atual) => atual + 1)} />;
}

export { Register };
