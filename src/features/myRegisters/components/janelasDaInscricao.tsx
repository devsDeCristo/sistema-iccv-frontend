import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { InscricaoNoEvento } from '../types';
import { itensDoPagamento, localDoEvento } from '../utils';
import { formatarPeriodo } from '../../events/utils';
import { ModalDoTermo } from './modalDoTermo';
import { ModalIngresso } from './modalIngresso';
import { ModalPayment } from './modalPayment';

/** Quando o evento acontece. A inscrição não traz a data; o catálogo, sim */
export type Periodo = { startDate: string | Date; endDate?: string | Date };

interface JanelasDaInscricaoProps {
  inscricao: InscricaoNoEvento;
  periodo?: Periodo;
  aberta: boolean;
  onClose: () => void;
}

/**
 * O ingresso aberto e o que sai dele: pagar e anexar o termo. Uma janela por
 * vez — o termo volta para o ingresso, que mostra a situação nova.
 */
function JanelasDaInscricao({
  inscricao,
  periodo,
  aberta,
  onClose,
}: JanelasDaInscricaoProps) {
  const navigate = useNavigate();
  const [janela, setJanela] = useState<'ingresso' | 'pagamento' | 'termo'>(
    'ingresso'
  );
  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id || '';
  const itens = useMemo(() => itensDoPagamento(inscricao), [inscricao]);

  const fechar = () => {
    onClose();
    setJanela('ingresso');
  };

  return (
    <>
      <ModalIngresso
        open={aberta && janela === 'ingresso'}
        onClose={fechar}
        payment={inscricao}
        subtitulo={
          periodo
            ? formatarPeriodo(periodo.startDate, periodo.endDate, {
                comAno: true,
              })
            : localDoEvento(inscricao.data)
        }
        onVerEvento={() => navigate(`/eventos/${inscricao.eventId}`)}
        onPagar={() => setJanela('pagamento')}
        onAnexarTermo={() => setJanela('termo')}
      />
      {inscricao.modulePayment && (
        <ModalPayment
          open={aberta && janela === 'pagamento'}
          handleClose={fechar}
          payments={itens}
          eventName={inscricao.eventName}
          cor={inscricao.data?.colors?.primary}
          taxaDeServico={inscricao.serviceFee}
          eventId={inscricao.eventId}
          userId={userId}
        />
      )}
      <ModalDoTermo
        open={aberta && janela === 'termo'}
        eventId={inscricao.eventId}
        userId={userId}
        onClose={() => setJanela('ingresso')}
      />
    </>
  );
}

export { JanelasDaInscricao };
