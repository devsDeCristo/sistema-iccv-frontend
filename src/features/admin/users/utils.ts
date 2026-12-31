import dayjs from 'dayjs';
import { Role, ROLE_LABELS } from '../../../constants/roles';
import { RegisterUsersFormType, User } from '../../../types/user';
import {
  dataDoCalendario,
  formatCPF,
  formatPhoneNumber,
  removeMask,
} from '../../../utils';
import { ENUM_OPTION_LEADERSHIP_POSITION } from './constants';

/** Papel de quem não tem cargo administrativo — o participante comum. */
export const DEFAULT_USER_ROLE = 5;

/**
 * Usuário do servidor -> valores do formulário: aqui entram as máscaras e o
 * 0/1 dos selects de sim/não. Fica junto do caminho inverso porque quem mexe
 * em um quase sempre precisa mexer no outro.
 */
export function userToFormValues(user?: User | null): RegisterUsersFormType {
  return {
    fullName: user?.fullName || '',
    cpf: user?.cpf ? formatCPF(user.cpf) : '',
    birthday: dataDoCalendario(user?.birthday),
    cellphone: user?.cellphone ? formatPhoneNumber(user.cellphone) : '',
    emergencyContact: user?.emergencyContact
      ? formatPhoneNumber(user.emergencyContact)
      : '',
    email: user?.email || '',
    worker: user?.worker ? 1 : 0,
    profession: user?.profession || '',
    neighborhood: user?.neighborhood || '',
    zipCode: user?.zipCode || '',
    street: user?.street || '',
    number: user?.number || '',
    city: user?.city || '',
    state: user?.state || '',
    hypertensive: user?.hypertensive ? 1 : 0,
    diabetes: user?.diabetes ? 1 : 0,
    sensitiveDataConsent: !!user?.sensitiveConsentAt,
    consentimentoOriginal: !!user?.sensitiveConsentAt,
    indicatedBy: user?.indicatedBy || '',
    religion: user?.religion || '',
    badgeName: user?.badgeName || '',
    notes: user?.notes || '',
    leadershipPosition: user?.leadershipPosition || '',
    congregation: user?.congregation || '',
    pastorName: user?.pastorName || '',
    guardianName: user?.guardianName || '',
    role: user?.role ?? DEFAULT_USER_ROLE,
  };
}

/**
 * Valores do formulário -> corpo do PUT: tira as máscaras e troca "" por
 * undefined, senão o servidor grava string vazia em campo opcional.
 *
 * A permissão fica fora do payload de propósito. Quem altera acesso é o modal
 * de permissão, que envia só o campo `role`; um formulário de dados pessoais
 * não deveria mexer em acesso nem por acidente. Além disso, devolver o valor
 * do próprio cadastro derrubava a edição de quem tem `role` legado fora da
 * lista aceita pelo servidor (1, 2, 3, 5) — mesmo mudando só o nome.
 */
export function formValuesToUserPayload(data: RegisterUsersFormType) {
  const semValor = (valor?: string) => (valor === '' ? undefined : valor);
  const {
    role: _permissao,
    sensitiveDataConsent: _consentimento,
    consentimentoOriginal: _original,
    ...valores
  } = data;

  return {
    ...valores,
    ...consentimentoParaEnvio(data),
    worker: !!data.worker,
    hypertensive: !!data.hypertensive,
    diabetes: !!data.diabetes,
    cellphone: removeMask(data.cellphone),
    cpf: removeMask(data.cpf),
    emergencyContact: data.emergencyContact
      ? removeMask(data.emergencyContact)
      : undefined,
    // colunas novas e opcionais no servidor: "" gravaria vazio no lugar de
    // nulo, e o relatório não teria como separar "sem CEP" de "nunca perguntamos"
    zipCode: semValor(data.zipCode),
    street: semValor(data.street),
    number: semValor(data.number),
    indicatedBy: semValor(data.indicatedBy),
    religion: semValor(data.religion),
    congregation: semValor(data.congregation),
    pastorName: semValor(data.pastorName),
    guardianName: semValor(data.guardianName),
    notes: semValor(data.notes),
    leadershipPosition:
      data.leadershipPosition === ENUM_OPTION_LEADERSHIP_POSITION.NOT_POSITION
        ? undefined
        : semValor(data.leadershipPosition),
  };
}

/**
 * O consentimento só vai no corpo quando mudou.
 *
 * Mandar sempre o valor da caixa faria de "não marcado" uma revogação: o admin
 * que abrisse um cadastro antigo — com saúde guardada e sem consentimento ainda
 * registrado — para corrigir o telefone apagaria esses dados sem querer. Sem
 * mudança, o servidor mantém o consentimento como está.
 */
export function consentimentoParaEnvio(data: RegisterUsersFormType) {
  const agora = !!data.sensitiveDataConsent;
  return agora === !!data.consentimentoOriginal
    ? {}
    : { sensitiveDataConsent: agora };
}

/** Login travado por senha errada: o fim do bloqueio, se ainda não passou */
export const travadoAte = (user?: User | null) => {
  const ate = user?.loginBloqueadoAte ? new Date(user.loginBloqueadoAte) : null;
  return ate && ate > new Date() ? ate : null;
};

/**
 * Os eventos ativos da pessoa que ainda vão acontecer ou estão acontecendo.
 * Conta o dia, e não a hora — o que termina hoje à tarde ainda aparece de
 * manhã. Compara só a data ("2026-10-12"): o fim vem como meia-noite UTC, e
 * lido no horário de Brasília cairia no dia anterior, sumindo no último dia.
 */
export const eventosEmAberto = (user: User) => {
  const hoje = dayjs().format('YYYY-MM-DD');
  return (user.events ?? [])
    .map(({ event }) => event)
    .filter(
      (event) =>
        event?.status === 'ACTIVE' &&
        (!event.endDate || event.endDate.slice(0, 10) >= hoje)
    );
};

/**
 * O que a coluna Permissão mostra. A permissão só diz metade: é a igreja que
 * decide qual painel a pessoa enxerga, e a mesma pessoa pode ser admin de uma e
 * tesouraria de outra. Sai um item por vínculo — só o super admin vê os de
 * todas as igrejas. Sem vínculo, fica o perfil; perfil desconhecido é Usuário.
 */
export const permissoesDaPessoa = (user: User, isSuperAdmin: boolean) => {
  const nomeDo = (role?: number) =>
    ROLE_LABELS[Number(role)] ?? ROLE_LABELS[Role.USER];
  const vinculos = isSuperAdmin ? (user.churchRoles ?? []) : [];

  return vinculos.length
    ? vinculos.map(({ role, church }) => ({
        role,
        texto: `${nomeDo(role)} · ${church.name}`,
        dica: `${nomeDo(role)} da ${church.name} — enxerga no painel só os eventos e os inscritos dessa igreja`,
      }))
    : [
        {
          role: Number(user.role),
          texto: nomeDo(user.role),
          dica: `Perfil de acesso: ${nomeDo(user.role)}`,
        },
      ];
};
