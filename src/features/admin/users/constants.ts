import { z } from 'zod';
import { calculateAge } from '../../../utils';
export const GET_USERS = 'GET_USERS';

/** Idade a partir da qual o cadastro deixa de exigir dados do responsável */
export const GUARDIAN_REQUIRED_BELOW_AGE = 18;

const DEFAULT_MESSAGE = 'Campo obrigatório';

export enum ENUM_OPTION_LEADERSHIP_POSITION {
  SHEPHERD = 'Pastor',
  PRESBYTER = 'Presbítero',
  DEACON = 'Diácono',
  EVANGELIST = 'Evangelista',
  MEMBER = 'Membro',
  NOT_POSITION = 'Não',
}

/** O campo com asterisco que a pessoa deixou vazio */
const preenchido = () =>
  z.string({ required_error: DEFAULT_MESSAGE }).min(1, DEFAULT_MESSAGE);

const CADASTRO = z.object({
  fullName: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  badgeName: z.string().optional(),
  // obrigatório de verdade: é por ele que chegam a redefinição de senha, o
  // código do vínculo com o Google e os avisos de segurança
  email: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .trim()
    .min(1, DEFAULT_MESSAGE)
    .email('Informe um e-mail válido'),
  cpf: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .min(14, { message: 'CPF deve conter 11 digitos' }),
  cellphone: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .min(15, { message: 'Preencha um número válido' }),
  profession: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .min(2, {
      message: 'Profissão deve conter no mínimo 2 caracteres',
    }),
  notes: z.string().optional(),
  religion: z.string().optional(),
  birthday: z
    .date({
      required_error: DEFAULT_MESSAGE,
    })
    .nullable()
    // sem `.nullable()` depois do refine: ele deixa o null passar direto, e o
    // cadastro saía com 01/01/1970 (adulto, sem termo do responsável). O
    // `: boolean` mantém o tipo do formulário em `Date | null` (o valor
    // inicial é vazio)
    .refine((value): boolean => value !== null, {
      message: DEFAULT_MESSAGE,
    })
    // no celular o seletor abre com hoje marcado, e muita gente confirmava
    // sem escolher: o cadastro saía nascido no dia
    .refine(
      (value): boolean =>
        !value || value < new Date(new Date().setHours(0, 0, 0, 0)),
      { message: 'A data de nascimento não pode ser hoje nem no futuro' }
    ),
  emergencyContact: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .min(15, { message: 'Preencha um número válido' }),
  indicatedBy: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .min(2, {
      message: 'Indicado por deve conter no mínimo 2 caracteres',
    }),
  leadershipPosition: z.string().optional(),
  congregation: z.string().optional(),
  pastorName: z.string().optional(),
  guardianName: z.string().optional(),
  worker: z.number({
    required_error: DEFAULT_MESSAGE,
  }),
  role: z.number().optional(),
  neighborhood: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  // Guardado sem máscara, só os 8 dígitos. O formato é conferido apenas quando
  // há algo digitado: obrigar o CEP no zod travaria a edição de todo cadastro
  // anterior à coluna, que não tem o dado. Campo vazio é barrado pelo
  // `required` do input, como nos outros campos do endereço.
  zipCode: z
    .string({
      required_error: DEFAULT_MESSAGE,
    })
    .refine((valor) => valor === '' || valor.length === 8, {
      message: 'CEP deve conter 8 dígitos',
    }),
  street: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  // texto, e não número: endereço sem número é "s/n", e existe "120-A"
  number: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  city: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  state: z.string({
    required_error: DEFAULT_MESSAGE,
  }),
  // obrigatórios só com o consentimento — ver o `superRefine` abaixo
  diabetes: z.number().optional(),
  hypertensive: z.number().optional(),
  /** o titular autorizou saúde e religião (LGPD, art. 11) */
  sensitiveDataConsent: z.boolean().optional(),
  /** como o consentimento estava ao abrir o formulário: só a mudança é enviada */
  consentimentoOriginal: z.boolean().optional(),
  eventId: z.string().optional(),
});

function regrasDoCadastro(
  values: z.infer<typeof CADASTRO>,
  ctx: z.RefinementCtx
) {
  if (values.sensitiveDataConsent) {
    for (const campo of ['diabetes', 'hypertensive'] as const) {
      if (values[campo] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [campo],
          message: DEFAULT_MESSAGE,
        });
      }
    }
  }

  if (!values.birthday) return;

  const isMinor =
    calculateAge(values.birthday, new Date()) < GUARDIAN_REQUIRED_BELOW_AGE;

  if (!isMinor) return;

  // O telefone do responsável usa `emergencyContact`, que já é obrigatório
  // no schema base para qualquer idade — só falta exigir o nome.
  if (!values.guardianName?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: DEFAULT_MESSAGE,
      path: ['guardianName'],
    });
  }
}

export const REGISTER_USERS_SCHEMA = CADASTRO.superRefine(regrasDoCadastro);

/**
 * O mesmo cadastro com todo campo de asterisco exigido, para as telas que
 * mostram o erro no próprio campo em vez do balão do navegador.
 */
export const CADASTRO_PREENCHIDO_SCHEMA = CADASTRO.extend({
  fullName: preenchido(),
  badgeName: preenchido(),
  cpf: preenchido().min(14, 'CPF deve conter 11 digitos'),
  cellphone: preenchido().min(15, 'Preencha um número válido'),
  emergencyContact: preenchido().min(15, 'Preencha um número válido'),
  profession: preenchido().min(
    2,
    'Profissão deve conter no mínimo 2 caracteres'
  ),
  zipCode: preenchido().length(8, 'CEP deve conter 8 dígitos'),
  street: preenchido(),
  number: preenchido(),
  neighborhood: preenchido(),
  city: preenchido(),
  state: preenchido(),
  indicatedBy: preenchido().min(
    2,
    'Indicado por deve conter no mínimo 2 caracteres'
  ),
}).superRefine(regrasDoCadastro);

export const OPTIONS_BOOLEAN = [
  { value: 0, name: 'Não' },
  { value: 1, name: 'Sim' },
];

export const OPTIONS_WORKER = [
  { value: 0, name: 'Participar (Cursilhista)' },
  { value: 1, name: 'Servir (Cursilheiro)' },
];

export const OPTIONS_LEADERSHIP = [
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.NOT_POSITION,
    name: ENUM_OPTION_LEADERSHIP_POSITION.NOT_POSITION,
  },
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.SHEPHERD,
    name: ENUM_OPTION_LEADERSHIP_POSITION.SHEPHERD,
  },
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.PRESBYTER,
    name: ENUM_OPTION_LEADERSHIP_POSITION.PRESBYTER,
  },
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.DEACON,
    name: ENUM_OPTION_LEADERSHIP_POSITION.DEACON,
  },
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.EVANGELIST,
    name: ENUM_OPTION_LEADERSHIP_POSITION.EVANGELIST,
  },
  {
    value: ENUM_OPTION_LEADERSHIP_POSITION.MEMBER,
    name: ENUM_OPTION_LEADERSHIP_POSITION.MEMBER,
  },
];
