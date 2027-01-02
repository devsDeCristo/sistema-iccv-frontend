/** Os tipos do módulo de tesouraria — o formato do `src/tesouraria` do backend */

export type TipoDeLancamento = 'INCOME' | 'EXPENSE';
export type OrigemDoLancamento = 'MANUAL' | 'PLUGGY' | 'BANK_FILE';
export type FormaDePagamento =
  'PIX' | 'CASH' | 'CARD' | 'TRANSFER' | 'BOLETO' | 'OTHER';
export type Categoria =
  | 'TITHE'
  | 'OFFERING'
  | 'DONATION'
  | 'EVENT_INCOME'
  | 'OTHER_INCOME'
  | 'UTILITIES'
  | 'RENT'
  | 'MAINTENANCE'
  | 'SALARIES'
  | 'SUPPLIES'
  | 'MISSIONS'
  | 'EVENT_EXPENSE'
  | 'BANK_FEES'
  | 'OTHER_EXPENSE';

/** Uma categoria que a igreja cadastrou; Dízimo e Oferta vêm de fábrica */
export interface CategoriaDaIgreja {
  id: string;
  type: TipoDeLancamento;
  name: string;
  /** aparece na coluna "Descrição" dos lançamentos desta categoria */
  description: string | null;
  groupId: string | null;
  /** o nome do grupo */
  group: string | null;
  /** a linha do relatório em que soma; null é o próprio nome */
  reportLine: string | null;
  /** "#9FC5E8" */
  color: string | null;
  active: boolean;
  /** as de fábrica não se apagam nem se desligam */
  system: 'TITHE' | 'OFFERING' | null;
  /** conta como receita ou despesa; transferência entre contas não */
  inTotals: boolean;
  /** entra na base do repasse percentual */
  inRemittanceBase: boolean;
  /** só nas de entrada: a despesa que ela diminui no relatório */
  deductsFromId: string | null;
  /** quantos lançamentos usam */
  usos: number;
}

export type DadosDaCategoria = Pick<
  CategoriaDaIgreja,
  | 'type'
  | 'name'
  | 'description'
  | 'groupId'
  | 'reportLine'
  | 'color'
  | 'inTotals'
  | 'inRemittanceBase'
  | 'deductsFromId'
>;

/** Junta as categorias de um tipo na tela, na busca e no relatório */
export interface GrupoDeCategorias {
  id: string;
  type: TipoDeLancamento;
  name: string;
  description: string | null;
  /** desligado some das escolhas; as categorias continuam nele */
  active: boolean;
  /** quantas categorias tem: com alguma, não se apaga */
  categorias: number;
}

/** O que a importação do CSV fez, ou faria: serve às categorias e aos grupos */
export interface ResultadoDasCategorias {
  novas: { type: TipoDeLancamento; name: string; group?: string }[];
  /** os que o CSV de categorias cita e ainda não existem */
  gruposNovos: { type: TipoDeLancamento; name: string }[];
  atualizadas: number;
  iguais: number;
  problemas: { linha: number; nome: string; motivo: string }[];
}

/**
 * Um dizimista é um membro da igreja — todo membro é um dizimista em
 * potencial —, com os números de dízimo do ano.
 */
export interface Dizimista {
  /** o id do usuário */
  id: string;
  fullName: string;
  cpf: string;
  cellphone: string;
  email: string;
  profilePhotoUrl: string | null;
  memberSince: string | null;
  family: { id: string; name: string } | null;
  /** o valor do dízimo; separa dízimo de oferta na importação do banco */
  titheAmount: number | null;
  totalNoAno: number;
  /** meses do ano com dízimo, 1 a 12 */
  mesesNoAno: number[];
  /** o dízimo de cada mês do ano, janeiro a dezembro (visão por mês) */
  porMes: number[];
  ultimoDizimo: string | null;
}

export interface ListaDeDizimistas {
  ano: number;
  resumo: {
    membros: number;
    dizimaramNoMes: number;
    dizimaramNoAno: number;
    totalNoMes: number;
    totalNoAno: number;
    /** o total da igreja em cada mês do ano, janeiro a dezembro */
    porMes: number[];
  };
  dizimistas: Dizimista[];
}

export interface Lancamento {
  id: string;
  type: TipoDeLancamento;
  /** TITHE e OFFERING; nas outras, quem diz é `categoryId` */
  category: Categoria;
  categoryId: string | null;
  amount: number;
  /** "2026-10-03" */
  date: string;
  /** "17:57" em Brasília; null quando o banco não mandou e ninguém digitou */
  time: string | null;
  /** a hora que veio do banco não se edita */
  horaDoBanco: boolean;
  /** no do banco, o texto do extrato */
  description: string;
  /** a que a pessoa escreveu no do banco */
  customDescription: string | null;
  /** quem contou o dinheiro em espécie */
  checkedBy: string | null;
  situacao: SituacaoDoLancamento;
  method: FormaDePagamento | null;
  source: OrigemDoLancamento;
  /** o nome da conta */
  bankAccount: string | null;
  bankAccountId: string | null;
  /** quem pagou ou, na saída, quem recebeu */
  payerName: string | null;
  /** o que a pessoa escreveu no Pix */
  pixMessage: string | null;
  /** dízimo sugerido pelo sistema: só conta depois de confirmado */
  aConfirmar: boolean;
  user: { id: string; fullName: string } | null;
  /** já conciliado com o seu par (banco ↔ manual) */
  conciliado: boolean;
  /** o id do par, do lado de lá */
  conciliadoCom: string | null;
  /** manual confirmado fora do extrato: não pede mais conciliação */
  naoConstaNoBanco: boolean;
  createdAt: string;
}

/** Só o manual que deveria estar no extrato fica pendente */
export type SituacaoDoLancamento =
  'DO_BANCO' | 'CONCILIADO' | 'ESPECIE' | 'FORA_DO_BANCO' | 'PENDENTE';

export interface ListaDeLancamentos {
  de: string;
  ate: string;
  resumo: {
    entradas: number;
    saidas: number;
    saldo: number;
    /** só os confirmados */
    dizimos: number;
    dizimosAConfirmar: { quantidade: number; valor: number };
    /** quantos ainda ninguém classificou */
    semCategoria: number;
    /** transferências e dinheiro não administrativo: fora dos de cima */
    foraDoResultado: { entradas: number; saidas: number };
  };
  lancamentos: Lancamento[];
  cortado: boolean;
}

export interface FiltrosDeLancamento {
  de: string;
  ate: string;
  type?: TipoDeLancamento;
  /** o id da categoria, ou "sem" */
  categoria?: string;
  source?: OrigemDoLancamento;
  busca?: string;
  conciliacao?: 'conciliado' | 'pendente';
  contaId?: string;
  pendencia?: Pendencia;
}

/** Sem hora no extrato, ou dízimo sugerido esperando confirmação */
export type Pendencia = 'hora' | 'dizimo';

export interface LancamentoPayload {
  type: TipoDeLancamento;
  categoryId: string | null;
  amount: number;
  date: string;
  description: string | null;
  method: FormaDePagamento | null;
  userId: string | null;
  time: string | null;
  bankAccountId: string | null;
  checkedBy: string | null;
}

export interface ResultadoDaImportacao {
  de: string;
  ate: string;
  lidas: number;
  importadas: number;
  jaExistiam: number;
}

/** Como uma linha do diff da conciliação está */
export type EstadoDaLinha =
  'conciliado' | 'sugerido' | 'so_banco' | 'so_manual' | 'nao_consta';

export interface LinhaDaConciliacao {
  estado: EstadoDaLinha;
  banco: Lancamento | null;
  manual: Lancamento | null;
}

export interface Conciliacao {
  de: string;
  ate: string;
  resumo: {
    conciliados: number;
    sugeridos: number;
    soBanco: number;
    soManual: number;
    /** manuais confirmados fora do extrato (dinheiro em espécie) */
    naoConsta: number;
    /** saldo (entradas − saídas) do que só está de um lado */
    valorSoBanco: number;
    valorSoManual: number;
  };
  linhas: LinhaDaConciliacao[];
}

// ---- caixa -------------------------------------------------------------------

export interface Contagem {
  id: string;
  date: string;
  /** quantidade por valor em centavos */
  pecas: Record<string, number>;
  total: number;
  noSistema: number;
  diferenca: number;
  checkedBy: string | null;
  note: string | null;
  createdAt: string;
}

export type LivroDoCaixa =
  | { conta: null; contas: [] }
  | {
      conta: { id: string; name: string };
      contas: { id: string; name: string; active: boolean }[];
      de: string;
      ate: string;
      saldoAnterior: number;
      entradas: number;
      saidas: number;
      saldoNoFim: number;
      saldoAtual: number;
      lancamentos: (Lancamento & { saldoDepois: number })[];
      contagens: Contagem[];
    };

// ---- relatório ----------------------------------------------------------------

export interface FiltroDoRelatorio {
  ano: number;
  /** meses, 1 a 12 */
  de: number;
  ate: number;
  /** com o resumo do ano até o último mês */
  resumo: boolean;
}

interface TotaisDoRelatorio {
  receitas: number;
  despesas: number;
  resultado: number;
}

export interface LinhaDoRelatorio {
  grupo: string;
  nome: string;
  porMes: number[];
  total: number;
  percentual: number;
}

export interface Relatorio {
  titulo: string;
  meses: number[];
  totais: TotaisDoRelatorio;
  anterior: (TotaisDoRelatorio & { titulo: string }) | null;
  receitas: LinhaDoRelatorio[];
  despesas: LinhaDoRelatorio[];
  evolucao: (TotaisDoRelatorio & {
    mes: number;
    dizimos: number;
    ofertas: number;
    outras: number;
  })[];
  acumulado: TotaisDoRelatorio | null;
  /** o que não conta nos totais, por grupo */
  foraDoResultado: { grupo: string; entradas: number; saidas: number }[];
  /** ofertas destinadas já tiradas das despesas que elas pagam */
  descontos: { nome: string; despesa: string; valor: number }[];
  aClassificar: { entradas: number; saidas: number; quantidade: number };
  contas: {
    nome: string;
    inicial: number;
    variacao: number;
    final: number;
  }[];
}

// ---- contas ----------------------------------------------------------------

export type TipoDeConta = 'CHECKING' | 'CASH' | 'SHARES';
export type TesourariaDaConta = 'ADMINISTRATIVE' | 'EVENTS' | 'CONGREGATIONS';

export interface DadosDaConta {
  name: string;
  kind: TipoDeConta;
  bankCode: string | null;
  branch: string | null;
  number: string | null;
  treasury: TesourariaDaConta;
  /** no fim do dia `openingDate` */
  openingBalance: number;
  openingDate: string;
}

/** O saldo que o banco informou contra o do sistema, no mesmo dia */
export interface ConferenciaDeSaldo {
  dia: string;
  noBanco: number;
  noSistema: number;
  diferenca: number;
}

export interface Conta extends DadosDaConta {
  id: string;
  active: boolean;
  saldo: number;
  importadoAte: string | null;
  conferencia: ConferenciaDeSaldo | null;
  podeApagar: boolean;
  /** com extrato, o banco e o número não mudam */
  temExtrato: boolean;
}

// ---- extrato por arquivo ----------------------------------------------------

export interface ArquivoDeExtrato {
  nome: string;
  conteudo: string;
  /** o CSV não diz de qual conta é */
  contaId?: string;
}

export interface ResultadoDoExtrato {
  nome: string;
  formato: 'OFX' | 'CSV' | null;
  /** por que este arquivo não entra */
  erro: string | null;
  conta: { id: string; name: string } | null;
  /** o OFX é de uma conta que ainda não está cadastrada */
  contaSugerida:
    | (Pick<DadosDaConta, 'name' | 'bankCode' | 'branch' | 'number'> & {
        openingBalance: number | null;
        openingDate: string;
      })
    | null;
  de: string | null;
  ate: string | null;
  lidos: number;
  novos: number;
  existentes: number;
  /** já existiam e ganharam a mensagem do Pix ou o código do banco */
  completados: number;
  entradas: number;
  saidas: number;
  dizimosSugeridos: number;
  semHora: number;
  possiveisRepetidos: {
    codigo: string;
    dia: string;
    operacao: string;
    nome: string | null;
    valor: number;
  }[];
  lancamentos: {
    dia: string;
    descricao: string;
    tipo: TipoDeLancamento;
    categoria: Categoria;
    valor: number;
    aConfirmar: boolean;
  }[];
  saldo: ConferenciaDeSaldo | null;
}

// ---- planilha de dízimos ----------------------------------------------------

/** Uma linha lida da planilha: o nome e o total de cada mês (jan a dez) */
export interface LinhaDaPlanilha {
  nome: string;
  valores: number[];
  total: number;
  /** a linha "Anônimo": já vem como sem vínculo */
  anonimo: boolean;
}

/** Quem pode ser o dizimista da linha, como na busca de Membros */
export interface CandidatoDaPlanilha {
  id: string;
  fullName: string;
  /** pela metade */
  cpf: string;
  profilePhotoUrl: string | null;
  membroDe: { id: string; name: string } | null;
}

export interface LinhaDaPrevia {
  nome: string;
  /** quem o sistema escolheria; null: a pessoa escolhe */
  escolhido: string | null;
  /** o nome bateu igual; sem isso, a escolha é para conferir */
  exato: boolean;
  candidatos: CandidatoDaPlanilha[];
}

export interface ResultadoDaPlanilha {
  lancamentos: number;
  jaExistiam: number;
  novosMembros: number;
  ignorados: { nome: string; motivo: string }[];
}
