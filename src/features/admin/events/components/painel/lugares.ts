import {
  BedOutlined,
  DirectionsBusOutlined,
  GroupsOutlined,
} from '@mui/icons-material';
import { useDeleteBedroom } from '../../api/deleteBedroom';
import { useDeleteTeam } from '../../api/deleteTeam';
import { useDeleteTransport } from '../../api/deleteTransport';
import { useGetBedrooms } from '../../api/getBedrooms';
import { useGetTeams } from '../../api/getTeams';
import { useGetTransports } from '../../api/getTransports';
import { usePostCreateBedroom } from '../../api/postBedroom';
import { usePostCreateTeam } from '../../api/postTeam';
import { usePostCreateTransport } from '../../api/postTransport';
import { usePutBedroom } from '../../api/putBedroom';
import { usePutTeam } from '../../api/putTeam';
import { usePutTransport } from '../../api/putTransport';
import { Bedroom, Team } from '../../types';

/** Um quarto, uma equipe ou um transporte: um nome, as vagas e quem está lá */
export type Lugar = Pick<Bedroom, 'id' | 'name' | 'capacity' | 'note'> &
  Partial<Pick<Bedroom, 'tag' | 'groupTags'>> & {
    users: (Team['users'][number] | Bedroom['users'][number])[];
  };

export const ehLider = (pessoa: Lugar['users'][number]) =>
  'roleTeam' in pessoa && pessoa.roleTeam === 'LEADER';

/** O que muda de um para o outro; a tela e a janela são as mesmas */
export const LUGARES = {
  quartos: {
    um: 'quarto',
    varios: 'quartos',
    artigo: 'o',
    icone: BedOutlined,
    /** a largura mínima do cartão */
    largura: 258,
    ajudaRestrito: 'O check-in só aloca aqui quem for de um desses grupos.',
    ajudaAberto:
      'Sem grupo marcado o quarto é aberto: o check-in usa ele como reserva quando os quartos do grupo lotam.',
    idNaApi: 'bedRoomId',
    useLista: useGetBedrooms,
    useCriar: usePostCreateBedroom,
    useSalvar: usePutBedroom,
    useExcluir: useDeleteBedroom,
  },
  equipes: {
    um: 'equipe',
    varios: 'equipes',
    artigo: 'a',
    icone: GroupsOutlined,
    largura: 258,
    ajudaRestrito: '',
    ajudaAberto: '',
    idNaApi: 'teamId',
    useLista: useGetTeams,
    useCriar: usePostCreateTeam,
    useSalvar: usePutTeam,
    useExcluir: useDeleteTeam,
  },
  transporte: {
    um: 'transporte',
    varios: 'transportes',
    artigo: 'o',
    icone: DirectionsBusOutlined,
    largura: 330,
    ajudaRestrito: 'Só ocupa um lugar quem for de um desses grupos.',
    ajudaAberto:
      'Sem grupo marcado o transporte é aberto: qualquer inscrito pode ocupar um lugar.',
    idNaApi: 'transportId',
    useLista: useGetTransports,
    useCriar: usePostCreateTransport,
    useSalvar: usePutTransport,
    useExcluir: useDeleteTransport,
  },
} as const;

export type TipoDeLugar = keyof typeof LUGARES;
