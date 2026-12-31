import {
  EstadoDoGrupo,
  estadoDoGrupo,
  quandoDoGrupo,
  useAgoraDosGrupos,
} from '../admin/events/groups';
import { EventDetails, GroupRole } from '../admin/events/types';
import { jaAcabou, ocupacao } from './utils';

export interface IngressoDoEvento {
  id: string;
  nome: string;
  estado: EstadoDoGrupo;
  /** "Abre 12/10 às 08:00", "Lista de espera", "38 vagas" */
  situacao: string;
  /** O número grande, quando a situação é a quantidade de vagas */
  vagas?: number;
  /** Quanto já foi tomado, de 0 a 100; sem ele, a barra não aparece */
  tomado?: number;
}

/** Vagas que sobram a partir de onde a página avisa que está acabando */
const ULTIMAS_VAGAS = 5;

/** Grupo antigo, de antes do limite ser obrigatório: o servidor aceita todos */
const semLimite = (grupo: GroupRole) => grupo.capacity == null;

function montar(
  grupo: GroupRole,
  estado: EstadoDoGrupo,
  ocultarVagas: boolean
): IngressoDoEvento {
  const base = { id: grupo.id ?? grupo.name, nome: grupo.name, estado };
  if (estado === 'agendado') {
    return { ...base, situacao: `Abre ${quandoDoGrupo(grupo.opensAt!)}` };
  }
  if (estado !== 'aberto') return { ...base, situacao: 'Encerrado' };
  // sem dizer nem que está lotado: o visitante não recebe essa conta
  if (ocultarVagas || semLimite(grupo)) return { ...base, situacao: 'Aberto' };

  const inscritos = grupo.roles.reduce(
    (soma, role) => soma + (role?.registered || 0),
    0
  );
  const { percentual, restantes } = ocupacao(inscritos, grupo.capacity);
  if (!restantes) return { ...base, situacao: 'Lista de espera', tomado: 100 };
  return {
    ...base,
    situacao: restantes === 1 ? 'vaga' : 'vagas',
    vagas: restantes,
    tomado: percentual,
  };
}

/**
 * Os ingressos (grupos) do evento e o que dá para fazer com eles agora. O
 * grupo agendado libera sozinho na hora, sem recarregar a página.
 */
export function useIngressosDoEvento(event?: EventDetails) {
  const agora = useAgoraDosGrupos(event?.groupRoles, event?.endDate);
  const ocultarVagas = !!event?.data?.hideVacancies;

  const grupos = (event?.groupRoles ?? []).map((grupo) => ({
    grupo,
    estado: estadoDoGrupo(grupo, agora, event?.endDate),
  }));
  // desligado não aparece para o inscrito
  const visiveis = grupos.filter(({ estado }) => estado !== 'inativo');
  const ingressos = visiveis.map(({ grupo, estado }) =>
    montar(grupo, estado, ocultarVagas)
  );
  const abertos = ingressos.filter(({ estado }) => estado === 'aberto');
  const abertura = visiveis
    .filter(({ estado }) => estado === 'agendado')
    .map(({ grupo }) => grupo.opensAt!)
    .sort()[0];

  const acabou = !!event && jaAcabou(event);
  const podeSeInscrever = abertos.length > 0 && !acabou;
  const vagas = abertos.reduce((soma, { vagas }) => soma + (vagas ?? 0), 0);

  /** Por que não dá para se inscrever; vazio quando dá */
  let motivo = '';
  if (!podeSeInscrever) {
    if (acabou) motivo = 'Evento encerrado';
    else if (abertura) motivo = `Inscrições abrem ${quandoDoGrupo(abertura)}`;
    else if (ingressos.length) motivo = 'Inscrições encerradas';
    else motivo = 'Inscrições em breve';
  }

  const [acabando] = abertos
    .filter(({ vagas }) => vagas && vagas <= ULTIMAS_VAGAS)
    .sort((a, b) => a.vagas! - b.vagas!);

  /** A situação numa frase curta: a ficha dos ingressos */
  let situacao = motivo;
  /** O convite que passa na fita e na barra de baixo */
  let convite = motivo;
  if (podeSeInscrever) {
    if (
      ocultarVagas ||
      visiveis.some((g) => g.estado === 'aberto' && semLimite(g.grupo))
    ) {
      situacao = 'Inscrições abertas';
      convite = 'Garanta o seu lugar';
    } else {
      const quantas = `${vagas} ${vagas === 1 ? 'vaga aberta' : 'vagas abertas'}`;
      situacao = vagas ? quantas : 'Lista de espera';
      convite = !acabando
        ? situacao
        : acabando.vagas === 1
          ? `Última vaga: ${acabando.nome}`
          : `Últimas ${acabando.vagas} vagas: ${acabando.nome}`;
    }
  }

  return {
    ingressos,
    acabou,
    podeSeInscrever,
    /** Quando abre o próximo grupo, se nenhum está aberto */
    abertura: podeSeInscrever || acabou ? undefined : abertura,
    motivo,
    situacao,
    convite,
    /** A cor da bolinha da situação */
    sinal: !podeSeInscrever
      ? ('fechado' as const)
      : ocultarVagas || vagas > 0
        ? ('aberto' as const)
        : ('espera' as const),
  };
}

export type SituacaoDosIngressos = ReturnType<typeof useIngressosDoEvento>;
