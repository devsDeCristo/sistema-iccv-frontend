/** Espelha `PaymentProvider` no backend */
export type PaymentProviderKey =
  'PAGBANK' | 'MERCADO_PAGO' | 'INFINITEPAY' | 'TON' | 'PAYPAL';

export type PaymentProviderMode = 'SANDBOX' | 'PRODUCTION';

/**
 * Um campo do formulário, declarado pelo adapter no backend.
 *
 * O formulário é desenhado a partir desta lista e não de um layout fixo por
 * casa: quando o backend ganha uma integração nova, ela aparece aqui pronta,
 * com os campos certos, sem precisar de deploy do front.
 */
export interface CredentialField {
  key: string;
  label: string;
  required: boolean;
  /** Segredo: sai mascarado e o campo em branco significa "não mexi nele" */
  secret: boolean;
  help?: string;
  placeholder?: string;
  /** Liga/desliga: vira uma chave no formulário, e o valor é `'true'` ou nada */
  toggle?: boolean;
  /** Escolha de formas de pagamento: caixas, valor `PIX,CREDIT_CARD`; vazio é "todas" */
  methods?: string[];
  /** O que vale enquanto o campo nunca foi salvo; sem isto, todas */
  defaultMethods?: string[];
  /** Nome da forma neste gateway (o "Cartão ou conta PayPal") */
  methodLabels?: Record<string, string>;
  /** Teto de parcelas no cartão: seletor de 1 até este número; vazio é o padrão do gateway */
  installmentsMax?: number;
  /**
   * Repasse da taxa ao inscrito: a chave "Repassar taxas para o cliente" e um
   * percentual por forma. Valor `PIX=0.99,CREDIT_CARD=4.98`; vazio é desligado.
   */
  fees?: string[];
  /**
   * Pix Copia e Cola fixo da igreja: chave "Usar Pix estático" e, ligada, o
   * campo do código. Sem conferência nem baixa automática.
   */
  staticPix?: boolean;
  allowedHostSuffixes?: string[];
}

export interface WebhookUrl {
  key: string;
  label: string;
  url: string;
}

/** O estado de uma casa nesta igreja, junto do que ela pede para funcionar */
export interface PaymentProviderIntegration {
  provider: PaymentProviderKey;
  label: string;
  summary: string;
  paymentMethods: string[];
  fields: CredentialField[];
  docsUrl: string;
  /** A casa assina a notificação? Quando não, a URL vira material sensível. */
  signsWebhook: boolean;
  webhookChannels: { key: string; label: string }[];

  configured: boolean;
  enabled: boolean;
  isDefault: boolean;
  mode: PaymentProviderMode;
  /** O que foi cadastrado, mascarado: `{ token: '••••4F2A' }` */
  credentialsHint: Record<string, string> | null;
  lastWebhookAt: string | null;
  updatedAt: string | null;
  webhooks: WebhookUrl[];
}

export interface PaymentProvidersResponse {
  /**
   * O servidor tem chave de criptografia configurada. Sem ela não adianta
   * abrir o formulário: o salvar falharia.
   */
  cofreDisponivel: boolean;
  /**
   * O módulo de cobrança desta igreja está ligado?
   *
   * Fica acima de tudo: desligado, a igreja não cobra nem que tenha casa
   * cadastrada, certa e marcada como padrão. Quem liga e desliga é dev ou
   * super admin — substituiu uma variável de ambiente.
   */
  /** A igreja cobra pelo site agora: Eventos no plano **e** cobrança ligada */
  modulePayment: boolean;
  /** O plano da igreja tem Eventos (que inclui a cobrança online) */
  eventosNoPlano: boolean;
  /** A cobrança online está ligada nesta igreja (o dev/super admin alterna) */
  cobrancaLigada: boolean;
  /** Inscrição só com pagamento: a vaga só sai depois do pagamento confirmado */
  paymentRequired: boolean;
  integracoes: PaymentProviderIntegration[];
}

export interface SavePaymentProviderPayload {
  mode?: PaymentProviderMode;
  enabled?: boolean;
  makeDefault?: boolean;
  credentials: Record<string, string>;
  /** Selo da URL mostrada no cadastro; o primeiro salvar a adota */
  webhookDraft?: string;
}

/** A URL de notificação de uma integração que ainda não foi salva */
export interface WebhookDraft {
  webhooks: WebhookUrl[];
  /** `null` quando a integração já existe e a URL é a que está valendo */
  webhookDraft: string | null;
}

export interface GatewayHealth {
  ok: boolean;
  message: string;
  account?: string;
}

/** Rótulo de cada forma de pagamento nas listas da tela */
export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Crédito',
  DEBIT_CARD: 'Débito',
  CASH: 'Dinheiro',
  WALLET: 'Conta digital',
  OTHER: 'Outro',
};

/** Uma linha da tabela de preço de uma casa */
export interface ProviderFee {
  /** A forma de pagamento como o inscrito a vê: `Crédito à vista` */
  label: string;
  /** `1,89%`, `4,99% + R$ 0,40`, `a partir de 2,29%`. Nulo: a casa não publica. */
  rate: string | null;
  /** Quando o dinheiro entra: `na hora`, `em 14 dias` */
  settlement?: string;
}

/** O que uma casa cobra, do jeito que ela publica. Ver `PROVIDER_PRICING`. */
export interface ProviderPricing {
  fees: ProviderFee[];
  /** A página de onde os números saíram, para quem quiser conferir */
  sourceUrl: string;
  /** Mês da consulta, já formatado: `set/2026` */
  checkedAt: string;
  /** O que mais precisa ser dito antes de comparar uma casa com a outra */
  note?: string;
}
