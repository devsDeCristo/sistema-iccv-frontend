import { useEffect, useMemo, useState } from 'react';
import { useBlocker, useParams } from 'react-router-dom';
import { Stack } from '@mui/material';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { PageStyle } from '../../../components/pageStyle';
import { useSearchCheckin } from '../../../features/admin/checkin/api/getCheckin';
import { CheckinStats } from '../../../features/admin/checkin/components/checkinStats';
import { PhotoStation } from '../../../features/admin/checkin/components/photoStation';
import { ReceptionStation } from '../../../features/admin/checkin/components/receptionStation';
import { TopoDoCheckin } from '../../../features/admin/checkin/components/topoDoCheckin';
import {
  CHECKIN_REFETCH_MS,
  Posto,
} from '../../../features/admin/checkin/constants';
import { useCheckinSocket } from '../../../features/admin/checkin/hooks/useCheckinSocket';
import { CheckinStatus } from '../../../features/admin/checkin/types';
import {
  contarCheckin,
  filtrarPorGrupo,
  gruposDosInscritos,
} from '../../../features/admin/checkin/utils';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { EventDetails } from '../../../features/admin/events/types';

function Checkin() {
  const { id: eventId = '' } = useParams();
  const [posto, setPosto] = useState<Posto>('financeiro');
  /** Vazio mostra o evento inteiro */
  const [grupo, setGrupo] = useState('');
  const [situacao, setSituacao] = useState<CheckinStatus | null>(null);
  /** Com o que a lista abre: da recepção, quem falta pagar já vai procurado */
  const [busca, setBusca] = useState('');
  const [painelAberto, setPainelAberto] = useState(false);
  // trocar de aba não é navegação, então tem estado próprio
  const [abaPendente, setAbaPendente] = useState<Posto | null>(null);

  const { connected } = useCheckinSocket(eventId);

  const { data } = useGetEvents({ eventId }, { enabled: !!eventId });
  const evento = data as EventDetails | undefined;

  // a mesma consulta da recepção: o react-query serve as duas telas do mesmo
  // cache, sem uma segunda ida ao servidor
  const { data: inscritos } = useSearchCheckin(eventId, '', {
    enabled: !!eventId,
    refetchInterval: CHECKIN_REFETCH_MS,
  });

  // os contadores acompanham o recorte escolhido — se o check-in de hoje é só
  // de um grupo, o "faltam X" precisa ser o daquele grupo
  const stats = useMemo(
    () => inscritos && contarCheckin(filtrarPorGrupo(inscritos, grupo)),
    [inscritos, grupo]
  );

  // o grupo escolhido pode deixar de existir; sem isto a tela ficaria vazia
  // sem explicação nenhuma
  useEffect(() => {
    if (grupo && inscritos?.length) {
      if (!gruposDosInscritos(inscritos).includes(grupo)) setGrupo('');
    }
  }, [inscritos, grupo]);

  /**
   * Sair desta tela desmonta o posto de foto, e a janela do participante fecha
   * junto. Com ela aberta tem gente do outro lado olhando para a própria ficha,
   * então qualquer saída é confirmada antes de acontecer.
   *
   * O bloqueador cobre toda navegação — menu lateral, voltar, link solto —, de
   * modo que só a troca de aba, que não muda de rota, precisa ser tratada à
   * parte.
   */
  const bloqueioDeRota = useBlocker(
    ({ currentLocation, nextLocation }) =>
      painelAberto && currentLocation.pathname !== nextLocation.pathname
  );

  const irPara = (destino: Posto, buscaInicial = '') => {
    setPosto(destino);
    setSituacao(null);
    setBusca(buscaInicial);
  };

  const trocarPosto = (destino: Posto) => {
    if (destino === posto) return;

    if (posto === 'foto' && painelAberto) {
      setAbaPendente(destino);
      return;
    }

    irPara(destino);
  };

  const avisandoDaSaida = !!abaPendente || bloqueioDeRota.state === 'blocked';

  const cancelarSaida = () => {
    setAbaPendente(null);
    if (bloqueioDeRota.state === 'blocked') bloqueioDeRota.reset();
  };

  const confirmarSaida = () => {
    setPainelAberto(false);

    if (abaPendente) {
      irPara(abaPendente);
      setAbaPendente(null);
    }

    if (bloqueioDeRota.state === 'blocked') bloqueioDeRota.proceed();
  };

  return (
    <PageStyle>
      <Stack gap={1.5}>
        <TopoDoCheckin
          eventId={eventId}
          evento={evento}
          inscritos={inscritos}
          grupo={grupo}
          onGrupo={setGrupo}
          aoVivo={connected}
          posto={posto}
          onPosto={trocarPosto}
        />
        <CheckinStats
          // outro grupo é outra contagem, e não gente mudando de etapa
          key={grupo}
          stats={stats}
          situacao={situacao}
          onSituacao={posto === 'foto' ? undefined : setSituacao}
        />

        {posto !== 'foto' ? (
          // `key`: cada posto tem os próprios filtros e modais
          <ReceptionStation
            key={posto}
            eventId={eventId}
            posto={posto}
            grupo={grupo}
            situacao={situacao}
            onSituacao={setSituacao}
            buscaInicial={busca}
            onFinanceiro={(nome) => irPara('financeiro', nome)}
          />
        ) : (
          <PhotoStation
            eventId={eventId}
            nomeDoEvento={evento?.name}
            painelAberto={painelAberto}
            onPainelAbertoChange={setPainelAberto}
          />
        )}
      </Stack>

      <ConfirmModal
        open={avisandoDaSaida}
        title="Fechar a tela do participante?"
        message="A tela do participante está aberta em outra janela e fecha se você sair daqui. O atendimento em andamento continua na fila e pode ser retomado depois."
        confirmLabel="Sair e fechar"
        cancelLabel="Ficar na aba"
        onClose={cancelarSaida}
        onConfirm={confirmarSaida}
      />
    </PageStyle>
  );
}

export { Checkin };
