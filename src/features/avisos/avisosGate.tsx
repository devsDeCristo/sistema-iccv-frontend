import { Component, ComponentType, ReactNode, Suspense } from 'react';
import { sobDemanda } from '../../utils/sobDemanda';
import { useStatusDosTermos } from '../terms/api';
import { useMarcarAvisoVisto, useStatusDosAvisos } from './api';

interface Aviso {
  /** Nunca reaproveite: é por ele que o servidor sabe quem já viu */
  id: string;
  /** Não aparece antes disto, e conta criada depois não vê */
  publicadoEm: string;
  /** O modal inteiro. Chamar `onClose` marca o aviso como visto */
  Tela: ComponentType<{ onClose: () => void }>;
}

/** Aviso novo entra no fim; para encerrar um, tire da lista */
const AVISOS: Aviso[] = [
  {
    id: 'cara-nova',
    publicadoEm: '2027-01-01T00:00:00-03:00',
    Tela: sobDemanda(() => import('./avisoCaraNova'), 'AvisoCaraNova'),
  },
];

/** Aviso que não baixou ou quebrou some, sem levar a tela junto */
class SemDerrubarATela extends Component<{ children: ReactNode }> {
  state = { quebrou: false };

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  render() {
    return this.state.quebrou ? null : this.props.children;
  }
}

/**
 * Os avisos do sistema, um de cada vez e uma vez por pessoa, em qualquer
 * aparelho. Esperam os Termos de Uso: dois modais juntos, não.
 */
function AvisosGate() {
  const { data: termos } = useStatusDosTermos();
  const termosEmDia = !!termos?.aceito && !termos.precisaDecidirDadosSensiveis;
  const { data: status } = useStatusDosAvisos(termosEmDia);
  const { mutate: marcarVisto } = useMarcarAvisoVisto();

  if (!termosEmDia || !status) return null;

  const contaCriadaEm = new Date(status.contaCriadaEm);
  const aviso = AVISOS.find(({ id, publicadoEm }) => {
    const publicacao = new Date(publicadoEm);
    return (
      !status.vistos.includes(id) &&
      publicacao <= new Date() &&
      contaCriadaEm < publicacao
    );
  });
  if (!aviso) return null;

  return (
    <SemDerrubarATela key={aviso.id}>
      <Suspense fallback={null}>
        <aviso.Tela onClose={() => marcarVisto(aviso.id)} />
      </Suspense>
    </SemDerrubarATela>
  );
}

export { AvisosGate };
