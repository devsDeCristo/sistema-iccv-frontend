import { z } from 'zod';
import { REGISTER_USERS_SCHEMA } from '../admin/users/constants';
import { NEW_PASSWORD_SCHEMA } from '../login/constants';

const CAMPO_OBRIGATORIO = 'Campo obrigatório';

/** "Outra" no select: a igreja não está no sistema */
export const OUTRA_IGREJA = 'OUTRA';

/**
 * O cadastro público: os dados pessoais, a senha com que a pessoa vai entrar
 * (as regras são as da redefinição, pelo mesmo schema), a igreja e o aceite dos
 * termos.
 */
export const CADASTRO_SCHEMA = REGISTER_USERS_SCHEMA.and(NEW_PASSWORD_SCHEMA)
  .and(
    z.object({
      igreja: z.string().min(1, 'Escolha a sua igreja'),
      outraIgreja: z.string(),
      aceitouTermos: z.boolean().refine((aceitou) => aceitou, {
        message: 'É preciso aceitar os Termos de Uso para criar o cadastro.',
      }),
    })
  )
  .superRefine((valores, ctx) => {
    // no schema dos dados pessoais eles podem vir vazios, por causa dos
    // cadastros antigos; no cadastro novo, não
    for (const campo of [
      'fullName',
      'badgeName',
      'zipCode',
      'number',
      'street',
      'neighborhood',
      'city',
      'state',
    ] as const) {
      if (!valores[campo]?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: [campo],
          message: CAMPO_OBRIGATORIO,
        });
      }
    }

    if (valores.igreja === OUTRA_IGREJA && !valores.outraIgreja.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['outraIgreja'],
        message: 'Escreva o nome da igreja',
      });
    }
  });

export type CadastroFormType = z.infer<typeof CADASTRO_SCHEMA>;

export enum Passo {
  VOCE,
  CONTATO,
  ENDERECO,
  IGREJA,
  CUIDADO,
  ACESSO,
}

/** O nome de cada passo e os campos que ele confere antes de seguir */
export const PASSOS: { nome: string; campos: (keyof CadastroFormType)[] }[] = [
  {
    nome: 'Você',
    campos: ['fullName', 'badgeName', 'cpf', 'birthday', 'guardianName'],
  },
  {
    nome: 'Contato',
    campos: ['email', 'cellphone', 'emergencyContact', 'profession'],
  },
  {
    nome: 'Endereço',
    campos: ['zipCode', 'number', 'street', 'neighborhood', 'city', 'state'],
  },
  {
    nome: 'Igreja',
    campos: [
      'igreja',
      'outraIgreja',
      'leadershipPosition',
      'pastorName',
      'indicatedBy',
    ],
  },
  {
    nome: 'Cuidado',
    campos: [
      'sensitiveDataConsent',
      'diabetes',
      'hypertensive',
      'religion',
      'notes',
    ],
  },
  {
    nome: 'Acesso',
    campos: ['password', 'confirmPassword', 'aceitouTermos'],
  },
];
