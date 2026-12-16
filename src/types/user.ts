import { z } from 'zod';
import { ModuloDaIgreja } from '../constants/modulos';
import { REGISTER_USERS_SCHEMA } from '../features/admin/users/constants';

export type PaymentStatus =
  'PAID' | 'IN_ANALYSIS' | 'DECLINED' | 'CANCELED' | 'WAITING' | 'REFUNDED';

/**
 * Por onde o dinheiro entrou. `PENDING` é o estado de nascença — a cobrança
 * existe e ninguém pagou por lugar nenhum ainda —, e é o que separa a linha
 * que a tela ainda pode resolver à mão daquela que o gateway passou a governar.
 */
export type PaymentReceived = 'PENDING' | 'SYSTEM' | 'EXTERNAL';

/**
 * `WALLET` é saldo ou conta do próprio gateway (conta PayPal; saldo, Linha de
 * Crédito e carteiras do Mercado Pago). `OTHER` também quer dizer "forma ainda
 * não definida" — é por ele que a tela sabe que não há cobrança em andamento.
 */
export type PaymentMethod =
  'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'CASH' | 'BOLETO' | 'WALLET' | 'OTHER';

export interface PaymentResponse {
  // dados do usuário
  id: string;
  fullName: string;
  email: string;
  cpf: string;
  profilePhotoUrl?: string;

  // dados do pagamento
  method: PaymentMethod;
  status: PaymentStatus;
  receivedFrom: PaymentReceived;
  /**
   * Por qual gateway o dinheiro entrou (`PAYPAL`, `PAGBANK`…). Nulo no
   * lançamento manual e na cobrança ainda não paga.
   */
  provider?: string | null;
  /**
   * Quem marcou como pago, na baixa manual (vem de `payment_logs`). Nulo na
   * baixa pelo gateway e na manual feita antes de existir o histórico.
   */
  paidBy?: { id: string; fullName: string | null; at: string } | null;
  amount: number;

  createdAt: string; // ISO date string
  updatedAt: string;

  eventId: string;
  roleRegistrationId: string;
  userId: string;
  groupId: string;
  groupName: string;

  payload: Record<string, any> | null;
  /**
   * Inscrição só com pagamento, Pix estático: pago por comprovante, que a
   * tesouraria ainda não conferiu ("pago – ação necessária"). A leitura do
   * comprovante fica em `payload.triagem`.
   */
  reviewRequired?: boolean;
  /** Desconto da inscrição em pontos percentuais (12.5 é 12,5%); nulo é sem desconto */
  discountPercent?: number | null;
  /**
   * `REGISTRATION`: o pagamento de uma inscrição (e dos produtos que foram
   * junto). `PRODUCTS`: compra avulsa de produto, sem grupo nem regra.
   * `DIFFERENCE`: o que falta de uma troca de grupo para um ingresso mais caro,
   * de quem já tinha pago; vem com o grupo e a regra do ingresso novo.
   */
  purchaseType?: 'REGISTRATION' | 'PRODUCTS' | 'DIFFERENCE';
  /** descrição da regra de inscrição; só nas linhas de inscrição */
  roleName?: string;
  /** preço cheio do ingresso; só nas linhas de inscrição */
  rolePrice?: number;
  /** quando os produtos desta compra foram entregues; null é "ainda não" */
  productsDeliveredAt?: string | null;
  /** produtos comprados junto deste ingresso */
  productItems?: {
    id: string;
    quantity: number;
    unitPrice: number;
    variant: {
      id: string;
      name: string;
      product: { id: string; name: string };
    };
  }[];
}
/** O perfil que uma pessoa tem em uma igreja. */
export interface ChurchRole {
  role: number;
  church: {
    id: string;
    name: string;
    /** Os módulos do plano da igreja (vêm na sessão); sem plano, nenhum */
    modulos?: ModuloDaIgreja[];
  };
}

/**
 * Tesoureiro(a) de um evento, sem ser admin nem tesouraria da igreja (vem na
 * sessão). Básico vê só a aba Tesouraria dos detalhes do evento; completo vê
 * também Tesouraria › Eventos, só com os eventos dele.
 */
export interface TesoureiroDeEvento {
  eventId: string;
  eventName: string;
  churchId: string;
  /** opcional: as sessões abertas antes de o login mandar o nome não o têm */
  churchName?: string;
  /** os módulos do plano da igreja do evento (o menu dele segue o plano) */
  modulos?: ModuloDaIgreja[];
  kind: 'BASICO' | 'COMPLETO';
}

/**
 * Admin de um evento, sem ser admin da igreja (vem na sessão): administra o
 * evento (tudo, menos apagar) e edita o perfil dos membros da igreja dele.
 * Não vê a tesouraria.
 */
export type AdminDeEvento = Omit<TesoureiroDeEvento, 'kind'>;

export interface User {
  id: string;
  email: string;
  fullName: string;
  cpf: string;
  birthday: Date;
  cellphone: string;
  /** `null` é não informado — sem consentimento, nem é guardado */
  diabetes: boolean | null;
  hypertensive: boolean | null;
  /** quando o titular autorizou saúde e religião; `null` é sem autorização */
  sensitiveConsentAt?: string | null;
  profession: string;
  neighborhood: string;
  /** Opcionais no servidor: os cadastros anteriores à coluna não têm o dado */
  /** Só os 8 dígitos; a máscara é aplicada na exibição */
  zipCode?: string;
  street?: string;
  number?: string;
  city: string;
  state: string;
  worker: boolean;
  profilePhotoUrl?: string;
  badgeName?: string;
  /**
   * Perfil efetivo: super admin, usuário comum ou o mais alto dos vínculos.
   * Diz se a pessoa alcança a rota; em qual igreja, quem responde é
   * `churchRoles`.
   */
  role?: number;
  /**
   * Vínculos de painel: o perfil que ela tem em cada igreja. A mesma pessoa
   * pode ser admin de uma e tesouraria de outra. Inscrito não tem nenhum.
   */
  churchRoles?: ChurchRole[];
  /** Os eventos em que ela é tesoureira; não muda o `role` */
  eventTreasurers?: TesoureiroDeEvento[];
  eventAdmins?: AdminDeEvento[];
  /**
   * A igreja de que é membro, com os módulos do plano dela (`null`: não é
   * membro de nenhuma). A área do participante mostra Solicitações e
   * Oportunidades por aqui.
   */
  memberChurch?: { id: string; name: string; modulos: ModuloDaIgreja[] } | null;
  emergencyContact?: string;
  indicatedBy?: string;
  leadershipPosition?: string;
  /** Igreja que frequenta, texto livre — não é uma igreja do sistema */
  congregation?: string;
  pastorName?: string;
  /**
   * Nome do responsável — preenchido só quando o usuário é menor de 18 anos.
   * O telefone do responsável usa `emergencyContact`, mesmo campo.
   */
  guardianName?: string;
  religion?: string;
  notes?: string;
  eventId?: string;
  /** data/hora do cadastro do usuário no sistema (User.createdAt) */
  createdAt?: string;
  /**
   * Bloqueio da conta. Só vem na lista de usuários do super admin; ausente ou
   * `null` é conta liberada.
   */
  block?: {
    /** interno: a pessoa bloqueada não vê */
    reason: string;
    blockedAt: string;
    blockedBy: { id: string; fullName: string } | null;
  } | null;
  /** fim do bloqueio do login por senha errada (só o super admin recebe) */
  loginBloqueadoAte?: string | null;
  /** login travado até redefinir a senha (9ª senha errada) */
  loginExigeRedefinicao?: boolean;
  /** data/hora da inscrição no evento (EventOnUsers.createdAt) */
  registeredAt?: string;
  /** data/hora de entrada na lista de espera (Waitlist.createdAt) */
  waitlistCreatedAt?: string;
  bedrooms?: any[];
  teams?: any[];
  groupsRegistration?: any[];
  /**
   * Liberação de menor de idade para o evento desta linha — devolvido por
   * `GET /events/:idEvent/users`. `NOT_REQUIRED` é maior de idade.
   */
  minorApprovalStatus?: 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  signedTermUrl?: string | null;
  minorApprovalReviewedById?: string | null;
  minorApprovalReviewedAt?: string | null;
  minorApprovalRejectionReason?: string | null;
  /** Aprovado sem termo porque os pais/responsáveis também estão no evento */
  guardianAtEvent?: boolean;
  /** Inscrições do usuário — o `/users` devolve o evento de cada uma */
  events?: {
    event: {
      id: string;
      name: string;
      status: 'ACTIVE' | 'INACTIVE' | 'TEST';
      endDate?: string;
    };
  }[];
}
export interface UserTeam extends User {
  roleTeam: 'LEADER' | 'MEMBER';
}
export type RegisterUsersFormType = z.infer<typeof REGISTER_USERS_SCHEMA>;
