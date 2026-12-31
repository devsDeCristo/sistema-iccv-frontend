import { Header } from '../../../components/header';
import { Buscando } from '../../../components/loading';
import { PageStyle } from '../../../components/pageStyle';
import { useGetEvents } from '../../../features/admin/events/api/getEvents';
import { Event } from '../../../features/admin/events/types';
import { Historico } from '../../../features/events/components/historico';

/** Fora do componente: uma lista nova a cada quadro refaria os grupos */
const NENHUM: Event[] = [];

/** Todos os eventos, com o que já passou — a home só mostra os abertos */
function HistoricoDeEventos() {
  const { data, isLoading } = useGetEvents({});

  return (
    <PageStyle>
      <Header
        modulo="eventos"
        title="Eventos"
        description={
          isLoading ? (
            <Buscando>Buscando os eventos</Buscando>
          ) : (
            'O que vem e o que já passou'
          )
        }
      />
      <Historico
        eventos={Array.isArray(data) ? (data as Event[]) : NENHUM}
        carregando={isLoading}
      />
    </PageStyle>
  );
}

export { HistoricoDeEventos };
