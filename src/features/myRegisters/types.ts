import { TaxaDeServico } from '../events/taxaDeServico';

export interface paymentsWithRoles {
  eventId: string;
  eventName: string;
  /** A igreja dona deste evento cobra online? Ver `Church.modulePayment`. */
  modulePayment: boolean;
  /** A taxa de serviço repassada ao inscrito; nula sem repasse */
  serviceFee?: TaxaDeServico | null;
  /** Dá para baixar o certificado: ligado no evento, fez check-in e o evento terminou */
  certificateAvailable?: boolean;
  data: object;
  registeredRoles: RegisteredRole[];
  waitlistRoles: RegisteredRole[];
  /** compras de produto feitas depois da inscrição, cada uma com seu pagamento */
  productPurchases?: ProductPurchase[];

  /** Liberação de menor de idade neste evento — NOT_REQUIRED é maior de idade */
  minorApprovalStatus?: 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  signedTermUrl?: string | null;
  minorApprovalRejectionReason?: string | null;
}

/** O `data` do evento, só com o que o ingresso usa */
export interface DadosDoEvento {
  coverUrl?: string;
  logoUrl?: string;
  name?: string;
  localName?: string;
  city?: string;
  state?: string;
  colors?: { primary?: string };
}

/** Tudo o que a pessoa tem num evento, com os dados dele à mão */
export type InscricaoNoEvento = paymentsWithRoles & { data: DadosDoEvento };

export interface RegisteredRole {
  roleId: string;
  description: string;
  group: string;
  price: number;
  paymentStatus: string;
  paymentMethod: string;
  /**
   * O que a pessoa paga nesta inscrição: ingresso + produtos, com o desconto
   * aplicado pelo servidor (sem a taxa de serviço). Antes vinha sem o
   * desconto, apesar deste comentário.
   */
  amount?: number | null;
  /** produtos comprados junto deste ingresso */
  products?: {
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

export interface ProductPurchase {
  /** id do pagamento: é por ele que a compra vai para o checkout */
  id: string;
  status: string;
  method: string;
  amount: number;
  createdAt: string;
  productItems: PaymentProductItemSummary[];
  /** diferença de troca de ingresso: o ingresso novo; nulo na compra da loja */
  difference?: { group: string; description: string } | null;
}
export type PaymentProductItemSummary = NonNullable<
  RegisteredRole['products']
>[number];
