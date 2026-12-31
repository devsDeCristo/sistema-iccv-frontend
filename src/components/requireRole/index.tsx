import { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useRole } from '../../hooks/useRole';
import { useEventRole } from '../../hooks/useEventRole';
import { useGetEvents } from '../../features/admin/events/api/getEvents';
import { EventDetails } from '../../features/admin/events/types';
import { useModulos } from '../../hooks/useModulos';
import { useIgrejaEscolhida } from '../../hooks/useIgrejaEscolhida';
import { ModuloDaIgreja } from '../../constants/modulos';
import { ForaDoPlano } from '../foraDoPlano';

const Carregando = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
    <CircularProgress />
  </Box>
);

type RequireRoleProps = {
  /** Perfis com acesso à rota */
  allowedRoles: number[];
  children: ReactNode;
  /** Para onde mandar quem não tem permissão */
  redirectTo?: string;
  /**
   * O módulo do plano que a tela é: sem nenhuma igreja da pessoa com ele no
   * plano, a tela diz que está fora do plano
   */
  modulo?: ModuloDaIgreja;
  /**
   * A rota também é do tesoureiro(a) de evento: `BASICO` aceita qualquer
   * vínculo, `COMPLETO` só quem é completo em algum evento. O plano conta
   * pelas igrejas dos eventos dele.
   */
  aceitaTesoureiro?: 'BASICO' | 'COMPLETO';
  /** A rota também é do admin de evento (de algum evento; a API cobra qual) */
  aceitaAdminDeEvento?: boolean;
};

/**
 * Esconde uma rota de quem não tem o perfil necessário.
 * É apenas usabilidade — quem garante a restrição é o RolesGuard da API.
 */
function RequireRole({
  allowedRoles,
  children,
  redirectTo = '/admin/inicio',
  modulo,
  aceitaTesoureiro,
  aceitaAdminDeEvento,
}: RequireRoleProps) {
  const {
    role,
    eventTreasurers,
    eventAdmins,
    temTesoureiroCompleto,
    isSuperAdmin,
    perfilNaIgreja,
  } = useRole();
  const { temModulo, planoDaIgreja } = useModulos();
  // a igreja do seletor, a mesma em todas as telas
  const [escolhida] = useIgrejaEscolhida();

  if (role === null || !allowedRoles.includes(role)) {
    const comoTesoureiro =
      aceitaTesoureiro === 'COMPLETO'
        ? temTesoureiroCompleto
        : aceitaTesoureiro === 'BASICO' && eventTreasurers.length > 0;
    const comoAdminDeEvento = !!aceitaAdminDeEvento && eventAdmins.length > 0;
    if (!comoTesoureiro && !comoAdminDeEvento) {
      return <Navigate to={redirectTo} replace />;
    }
  }

  // tesoureiro(a) e admin de evento também: a sessão traz o plano da igreja
  // do evento
  if (modulo && !temModulo(modulo)) return <ForaDoPlano modulo={modulo} />;

  /**
   * A igreja escolhida no seletor não tem o módulo: a tela diz isso, com o
   * seletor para trocar. Só conta igreja em que a pessoa tem o perfil da
   * rota: uma escolhida em outra tela (onde ela é só tesouraria, por
   * exemplo) nem entra na lista desta.
   *
   * Vale para dev e super admin também: a tela aberta daria a falsa ideia de
   * que a igreja tem o módulo. Só o aviso; a API continua liberando os dois.
   */
  const perfilAqui = perfilNaIgreja(escolhida);
  const escolhidaVale =
    isSuperAdmin || (perfilAqui !== null && allowedRoles.includes(perfilAqui));
  const plano = modulo && escolhidaVale ? planoDaIgreja(escolhida) : undefined;
  if (modulo && plano && !plano.includes(modulo)) {
    return <ForaDoPlano modulo={modulo} churchId={escolhida} />;
  }

  return <>{children}</>;
}

export { RequireRole };

/**
 * Rota que exige administrar a igreja *deste* evento.
 *
 * `RequireRole` pergunta pelo perfil efetivo, que é o mais alto entre os
 * vínculos. Quem é admin numa igreja passa por ele em qualquer evento — e
 * chega numa tela de edição ou num check-in que a API recusa. Aqui a igreja do
 * evento entra na conta.
 */
function RequireEventRole({
  children,
  redirectTo = '/admin/inicio',
  carregando = <Carregando />,
}: Omit<RequireRoleProps, 'allowedRoles'> & {
  /** O que aparece até o evento chegar */
  carregando?: ReactNode;
}) {
  const { id } = useParams();
  const { data, isError } = useGetEvents(
    { eventId: id, painel: true },
    { enabled: !!id }
  );
  const event = data as EventDetails;
  const { isAdminDoEvento, resolvido } = useEventRole(event?.churchId, id);
  const modulos = useModulos();

  // evento de outra igreja nem chega a existir para o painel: a resposta é 404
  if (isError) return <Navigate to={redirectTo} replace />;

  // sem a igreja não dá para decidir, e chutar aqui é redirecionar quem tem
  // permissão ou piscar a tela para quem não tem. O super admin sai
  // "resolvido" antes de o evento chegar: o plano abaixo precisa dele
  if (!resolvido || !event) return <>{carregando}</>;

  if (!isAdminDoEvento) return <Navigate to={redirectTo} replace />;

  // a igreja deste evento precisa ter Eventos no plano (a API recusa sem)
  if (!modulos.igrejaTem(event.churchId, 'EVENTS')) {
    return <ForaDoPlano modulo="EVENTS" />;
  }

  return <>{children}</>;
}

export { RequireEventRole };
