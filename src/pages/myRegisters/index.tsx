import { useTheme } from '@mui/material';
import { Header } from '../../components/header';
import { IconeIngresso } from '../../components/iconeDoModulo';
import { Buscando } from '../../components/loading';
import { PageStyle } from '../../components/pageStyle';
import { useGetEvents } from '../../features/admin/events/api/getEvents';
import { Event } from '../../features/admin/events/types';
import { useGetPayments } from '../../features/myRegisters/api/getPaymentByUser';
import { Cards } from '../../features/myRegisters/components/cards';
import { fundoDeIngressos } from '../../features/myRegisters/fundoDeIngressos';
import { InscricaoNoEvento } from '../../features/myRegisters/types';

/** Fora do componente: uma lista nova a cada quadro refaria a trilha inteira */
const NENHUMA: InscricaoNoEvento[] = [];

function MyRegisters() {
  const theme = useTheme();
  const { id } = JSON.parse(localStorage.getItem('user') || '{}');
  // o pagamento acontece em outra aba (o gateway): voltar para esta precisa
  // mostrar o status de agora, e não o de antes de pagar
  const { data, isLoading } = useGetPayments(
    { userId: id || '' },
    { refetchOnWindowFocus: true }
  );
  const { data: catalogo, isLoading: carregandoEventos } = useGetEvents({});

  const inscricoes = (data as InscricaoNoEvento[] | undefined) ?? NENHUMA;
  const carregando = isLoading || carregandoEventos;

  return (
    <PageStyle sx={{ minHeight: '100%', ...fundoDeIngressos(theme) }}>
      <Header
        modulo="eventos"
        Icone={IconeIngresso}
        title="Minhas inscrições"
        description={
          carregando ? (
            <Buscando>Buscando suas inscrições</Buscando>
          ) : inscricoes.length ? (
            'Role para desenrolar o seu histórico'
          ) : (
            'Seus eventos e o seu histórico'
          )
        }
      />
      <Cards
        inscricoes={inscricoes}
        catalogo={Array.isArray(catalogo) ? (catalogo as Event[]) : undefined}
        carregando={carregando}
      />
    </PageStyle>
  );
}

export { MyRegisters };
