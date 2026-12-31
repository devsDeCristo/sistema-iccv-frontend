import { calculateAge, formatCPF } from '../../utils';
import { GUARDIAN_REQUIRED_BELOW_AGE } from '../admin/users/constants';
import {
  DEFAULT_USER_ROLE,
  formValuesToUserPayload,
} from '../admin/users/utils';
import { CadastroFormType, OUTRA_IGREJA } from './constants';

/** Menor de idade precisa de um responsável */
export const ehMenor = (nascimento: Date | null) =>
  !!nascimento &&
  calculateAge(nascimento, new Date()) < GUARDIAN_REQUIRED_BELOW_AGE;

/**
 * O cadastro vazio, com o que o login já sabe: o CPF digitado lá, ou o e-mail e
 * o nome da conta Google sem cadastro.
 */
export const valoresIniciais = (): CadastroFormType => ({
  fullName: sessionStorage.getItem('cadastro:nome') || '',
  badgeName: '',
  cpf: formatCPF(sessionStorage.getItem('cadastro:cpf') || '') || '',
  birthday: null,
  guardianName: '',
  email: sessionStorage.getItem('cadastro:email') || '',
  cellphone: '',
  emergencyContact: '',
  profession: '',
  zipCode: '',
  number: '',
  street: '',
  neighborhood: '',
  city: '',
  state: '',
  igreja: '',
  outraIgreja: '',
  congregation: '',
  leadershipPosition: '',
  pastorName: '',
  indicatedBy: '',
  sensitiveDataConsent: false,
  consentimentoOriginal: false,
  diabetes: 0,
  hypertensive: 0,
  religion: '',
  notes: '',
  worker: 1,
  password: '',
  confirmPassword: '',
  aceitouTermos: false,
});

/** O corpo do cadastro: os dados pessoais, como na edição, e o que é só daqui */
export function cadastroParaEnvio(
  cadastro: CadastroFormType,
  igrejas: { id: string; name: string }[]
) {
  const {
    password,
    // a confirmação só serve à tela: vai a senha, uma vez
    confirmPassword: _confirmacao,
    aceitouTermos,
    igreja,
    outraIgreja,
    ...dados
  } = cadastro;

  return {
    ...formValuesToUserPayload(dados),
    role: DEFAULT_USER_ROLE,
    acceptedTerms: aceitouTermos,
    // o servidor guarda só o hash
    password,
    // a igreja é um pedido, que ela aceita em Membros; "Outra" vai só o nome. O
    // campo de texto de antes (`congregation`) segue com o nome.
    ...(igreja === OUTRA_IGREJA
      ? {
          otherChurchName: outraIgreja.trim(),
          congregation: outraIgreja.trim(),
        }
      : {
          requestedChurchId: igreja,
          congregation: igrejas.find(({ id }) => id === igreja)?.name,
        }),
  };
}
