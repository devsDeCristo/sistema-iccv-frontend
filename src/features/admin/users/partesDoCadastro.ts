import {
  ChurchOutlined,
  FavoriteBorder,
  MailOutline,
  PersonOutline,
  PlaceOutlined,
} from '@mui/icons-material';
import { RegisterUsersFormType } from '../../../types/user';

type Parte = {
  id: string;
  nome: string;
  Icone: typeof PersonOutline;
  /** O que ela pergunta, para marcar a parte que tem campo para conferir */
  campos: (keyof RegisterUsersFormType)[];
};

const parte = (
  id: string,
  nome: string,
  Icone: Parte['Icone'],
  campos: Parte['campos']
): Parte => ({ id, nome, Icone, campos });

/** As partes do cadastro de uma pessoa, na ordem em que aparecem */
export const PARTES_DO_CADASTRO = {
  pessoais: parte('dados-pessoais', 'Dados pessoais', PersonOutline, [
    'fullName',
    'badgeName',
    'cpf',
    'birthday',
    'cellphone',
    'emergencyContact',
    'email',
    'profession',
    'guardianName',
  ]),
  endereco: parte('endereco', 'Endereço', PlaceOutlined, [
    'zipCode',
    'street',
    'number',
    'neighborhood',
    'city',
    'state',
  ]),
  saude: parte('dados-de-saude', 'Dados de saúde', FavoriteBorder, [
    'diabetes',
    'hypertensive',
    'notes',
  ]),
  congregacao: parte('congregacao', 'Congregação', ChurchOutlined, [
    'religion',
    'congregation',
    'leadershipPosition',
    'pastorName',
  ]),
  convite: parte('convite', 'Quem fez o convite?', MailOutline, [
    'indicatedBy',
  ]),
};
