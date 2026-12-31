import { User, UserTeam } from '../../../types/user';
import { ConfigDoCertificado } from './api/certificado';
import { z } from 'zod';
import { ChurchStatus } from '../churches/constants';
import {
  CATEGORY_EVENT_SCHEMA,
  DATE_AND_LOCAL_SCHEMA,
  EVENT_LOGO_SCHEMA,
  GENERAL_INFO_SCHEMA,
  GROUP_ROLE_SELECT_SCHEMA,
  REGISTER_EVENT_SCHEMA,
  PRODUCTS_SCHEMA,
  REGISTRATION_SETTINGS_SCHEMA,
  ROLE_SELECT_SCHEMA,
  MODULES_SCHEMA,
  TERMS_SCHEMA,
} from './constants';
export type EventType = 'CURSILHO' | 'RETIRO' | 'OUTRO';

/**
 * Estado de publicação do evento (espelha `EventStatus` no backend).
 * `TEST` é ensaio: o backend só devolve esses eventos para admin e super admin.
 */
export type EventStatus = 'ACTIVE' | 'INACTIVE' | 'TEST';

/** Um valor de cada opção do filtro de status; a lista vazia é "todos" */
export type EventStatusFilter = 'active' | 'inactive' | 'test';

/** O filtro de período: encerrados, em andamento, futuros; vazio é "todos" */
export type EventPeriodFilter = 'finished' | 'ongoing' | 'upcoming';

export interface EventDetails extends EquipeDoEventoApi {
  id: string;
  name: string;
  /** igreja dona do evento — só o super admin escolhe e altera */
  churchId?: string;
  /**
   * O módulo de cobrança da igreja dona do evento.
   *
   * Substituiu o `VITE_MODULE_PAYMENT`, que era do front inteiro. Opcional
   * porque nem toda rota de evento traz a igreja junto; quem lê assume ligado
   * na ausência, que é o padrão da coluna — e quem manda mesmo é o servidor,
   * que recusa o checkout com 503 de qualquer jeito.
   */
  church?: {
    /** o nome entra no cabeçalho das planilhas exportadas da página */
    name?: string;
    modulePayment: boolean;
    /**
     * A igreja recebe pagamento pelo site: módulo ligado **e** gateway ativo.
     * Só o módulo não basta — sem gateway o checkout devolve 503.
     */
    chargesOnline?: boolean;
    /**
     * Inscrição só com pagamento valendo agora: quem se inscreve pela página
     * do evento paga na hora, e a vaga só sai com o pagamento confirmado
     */
    paymentRequired?: boolean;
    /** a taxa de serviço repassada ao inscrito; nula sem repasse */
    serviceFee?: { pix: number | null; checkout: number } | null;
  };
  startDate: Date;
  endDate: Date;
  groupLink?: string;
  status: EventStatus;
  data: EventDataJson;
  type: EventType;
  groupRoles: GroupRole[];
  /** produtos vendidos na inscrição; o preço é do produto, não da variante */
  products?: EventProduct[];
  createdAt: Date;
  updateAt: Date;
}

export interface PayLoadGroup {
  present: Group[];
  waitlist: Group[];
}
export interface Group {
  id: string;
  name: string;
  capacity: number;
  eventId: string;
  link?: string | null;
}
export interface Event {
  id: string;
  type: EventType;
  name: string;
  startDate: Date;
  endDate: Date;
  status: EventStatus;
  bedroom: number;
  team: number;
  transport?: number;
  waitlist: number;
  users: number;
  capacity: number;
  /** grupos de inscrição com link de WhatsApp — quantos recebem disparo */
  whatsappGroups?: number;
  /**
   * Igreja dona do evento. O nome interessa ao super admin, que vê eventos de
   * todas; a situação é o que o filtro da home usa para oferecer só as ativas.
   */
  church?: { id: string; name: string; status?: ChurchStatus } | null;
  data: EventDataJson;
}
/** O filtro dos inscritos — ver `utils/filtroDeInscritos.ts` */
export interface filterUsers {
  /** quem faz aniversário entre o primeiro e o último dia do evento */
  aniversariantes: boolean;
  /** idade no primeiro dia do evento, a mesma da coluna */
  idadeMin: number | null;
  idadeMax: number | null;
  /** liberação de menor; `NOT_REQUIRED` é maior de idade */
  liberacao: '' | 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  /** só quem marcou "sim" em cada um */
  saude: ('hipertenso' | 'diabetico')[];
  city: string;
  neighborhood: string;
}

/**
 * Transporte do evento — o ônibus, a van, o carro que leva o grupo.
 *
 * Mesmo formato do quarto: capacidade, tags e restrição por grupo de inscrição.
 * O problema é o mesmo, encaixar pessoas em lugares que têm limite.
 */
export interface Transport {
  id: string;
  name: string;
  capacity: number;
  tag: String[];
  /** Grupos de inscrição que podem ocupar o transporte. Vazio = aberto. */
  groupTags?: string[];
  note: string | null;
  event: Event;
  users: User[];
}

export interface Bedroom {
  id: string;
  name: string;
  capacity: number;
  tag: String[];
  /**
   * Grupos de inscrição que podem ocupar o quarto. Vazio = quarto aberto a
   * qualquer inscrito; preenchido = restrito, e o check-in só aloca aqui quem
   * for de um desses grupos.
   */
  groupTags?: string[];
  note: string | null;
  event: Event;
  users: User[];
}

export interface Team {
  id: string;
  name: string;
  event: EventDetails;
  users: UserTeam[];
  note: string | null;
  capacity: number;
  capacityWorker: number;
  price: number;
  workerPrice: number;
  groupLink?: string;
}
export interface GroupRole {
  id?: string;
  name: string;
  capacity: number;
  /** link do grupo (ex: whatsapp) — visível para quem está inscrito nele */
  link?: string | null;
  /** desligado, não recebe inscrição; ausente é ligado */
  active?: boolean;
  /** ISO: a partir de quando recebe inscrições; nulo é desde já */
  opensAt?: string | null;
  /** ISO: até quando recebe; nulo é sem fim */
  closesAt?: string | null;
  // expanded: boolean;
  roles: {
    id?: string;
    price: number;
    description: string;
    registered?: number;
    waitlisted?: number;
  }[];
}

export interface EventProductVariant {
  id?: string;
  name: string;
  /** unidades à venda; `null` é sem limite */
  stock: number | null;
  /** unidades já reservadas em pagamentos que valem — só leitura */
  sold?: number;
  /** quanto ainda dá para vender; `null` é sem limite — só leitura */
  available?: number | null;
}

export interface EventProduct {
  id?: string;
  name: string;
  description?: string | null;
  price: number;
  /**
   * Até 5 fotos, data URL base64 cada; a primeira é a capa — a que aparece
   * sozinha onde só cabe uma (pedidos, card da loja, diálogo de tamanhos)
   */
  images: string[];
  variants: EventProductVariant[];
}

/** Um produto comprado, como volta nas listas de pagamento */
export interface PaymentProductItem {
  id: string;
  quantity: number;
  unitPrice: number;
  variant: { id: string; name: string; product: { id: string; name: string } };
}

export interface EventDataJson {
  description?: string;
  shortDescription?: string;
  localName?: string;
  zipCode?: string;
  state?: string;
  city?: string;
  neighborhood?: string;
  address?: string;
  number?: string;
  linkMaps?: string;
  logoUrl?: string;
  logoBase64?: string;
  /** paleta do evento, lida da logo e da capa ou escolhida à mão */
  colors?: { primary?: string; secondary?: string; tertiary?: string };
  /**
   * Módulos ligados no evento. Ausente é tudo ligado — ver
   * `features/admin/events/eventModules.ts`.
   */
  modules?: { bedrooms?: boolean; teams?: boolean; transport?: boolean };
  /**
   * Inscritos podem abrir o quadrante. Ausente é desligado — ver
   * `features/admin/events/eventModules.ts`.
   */
  showQuadrante?: boolean;
  coverUrl?: string;
  coverBase64?: string;
  hideVacancies?: boolean;
  /**
   * Loja pública: qualquer pessoa com cadastro compra. Ausente ou `false` é
   * restrita a quem tem inscrição confirmada — quem não tem vê os produtos, mas
   * não compra.
   */
  publicStore?: boolean;
  /** Termo de autorização em branco, para pais de menores baixarem e assinarem */
  minorTermUrl?: string;
  /**
   * Até que idade o termo de autorização é exigido. Ausente é 16 — ver
   * `idadeDoTermo` em `features/admin/events/constants.ts`.
   */
  minorAgeLimit?: 16 | 18;
  /**
   * Termo do evento em HTML: o texto que a pessoa precisa aceitar para se
   * inscrever. Ausente ou vazio significa evento sem termo — a inscrição segue
   * direto, como sempre foi.
   */
  registrationTerm?: string;
}
export interface CreateEventPayload {
  name: string;
  groupLink?: string;
  /** só o super admin manda: os demais herdam a igreja do próprio perfil */
  churchId?: string;
  status: EventStatus;
  startDate: Date;
  endDate: Date;
  groupRoles: GroupRole[];
  products?: EventProduct[];
  /** a equipe do evento (admins e tesoureiros); ausente, nada muda */
  adminIds?: string[];
  tesoureiros?: { userId: string; kind: 'BASICO' | 'COMPLETO' }[];
  /** o certificado de participação; ausente, nada muda */
  certificate?: ConfigDoCertificado;
  data: EventDataJson;
  type: EventType;
}

export type SelectGroupRoleFormType = z.infer<typeof GROUP_ROLE_SELECT_SCHEMA>;

export type SelectRoleFormType = z.infer<typeof ROLE_SELECT_SCHEMA>;

export type RegisterEventFormType = z.infer<typeof REGISTER_EVENT_SCHEMA>;

export type GeneralInfoFormType = z.infer<typeof GENERAL_INFO_SCHEMA>;

export type DateAndLocalFormType = z.infer<typeof DATE_AND_LOCAL_SCHEMA>;

export type EventLogoFormType = z.infer<typeof EVENT_LOGO_SCHEMA>;

export type ModulesFormType = z.infer<typeof MODULES_SCHEMA>;

/** Resposta de `GET /events/:id/quadrante`: equipes já na ordem do PDF. */
export interface QuadranteData {
  event: {
    name: string;
    startDate: string;
    endDate: string;
    logoUrl: string | null;
    coverUrl: string | null;
    colors: { primary?: string; secondary?: string; tertiary?: string } | null;
    /** texto do rodapé do PDF, ex.: "De 3 a 5 de outubro de 2026" */
    periodo: string;
  };
  teams: {
    id: string;
    name: string;
    users: {
      id: string;
      fullName: string;
      profilePhotoUrl: string | null;
      cellphone: string;
      birthday: string;
      email: string;
      roleTeam: 'LEADER' | 'MEMBER';
    }[];
  }[];
}

export type TermsFormType = z.infer<typeof TERMS_SCHEMA>;

export type RegistrationSettingsFormType = z.infer<
  typeof REGISTRATION_SETTINGS_SCHEMA
>;
export type ProductsFormType = z.infer<typeof PRODUCTS_SCHEMA>;
export type CategoryEventFormType = z.infer<typeof CATEGORY_EVENT_SCHEMA>;

/** Alguém da equipe do evento, como o formulário mostra */
export interface PessoaDaEquipe {
  id: string;
  fullName: string;
  profilePhotoUrl: string | null;
  /** CPF, e-mail ou a igreja de que é membro: para distinguir homônimos */
  detalhe?: string;
}

/**
 * A equipe do evento: admins (tudo no evento, menos apagar) e
 * tesoureiros(as). Qualquer usuário do sistema, membro da igreja ou não.
 */
export interface EquipeFormType {
  admins: PessoaDaEquipe[];
  tesoureiros: (PessoaDaEquipe & { kind: 'BASICO' | 'COMPLETO' })[];
}

/** Como a API devolve a equipe no detalhe do evento (só no painel) */
export interface EquipeDoEventoApi {
  admins?: { user: PessoaDaEquipe & { email: string } }[];
  treasurers?: {
    kind: 'BASICO' | 'COMPLETO';
    user: PessoaDaEquipe & { email: string };
  }[];
}
