import {
  Check,
  LocalMallOutlined,
  ReceiptLongOutlined,
} from '@mui/icons-material';
import { JanelaDeAviso } from './janelaDeAviso';
import { ListaComIcones } from './listaComIcones';

interface ExitProductOfferDialogProps {
  open: boolean;
  /** ficar na oferta — também é o que acontece com Esc e clique fora */
  onStay: () => void;
  onLeave: () => void;
  /**
   * Inscrição só com pagamento: ainda não há inscrição — ela sai com o
   * pagamento. Sair aqui é desistir dela, e o diálogo diz isso.
   */
  semInscricaoAinda?: boolean;
}

const garantias = [
  { Icone: Check, texto: 'Sua inscrição continua confirmada.' },
  {
    Icone: LocalMallOutlined,
    texto:
      'Você pode comprar os produtos depois, pela página do evento, em um pagamento separado.',
  },
  {
    Icone: ReceiptLongOutlined,
    texto: 'O pagamento da inscrição fica em Minhas inscrições.',
  },
];

/**
 * Aviso ao sair da oferta de produtos antes de seguir para o pagamento.
 *
 * Quem chega aqui tende a achar que perde a inscrição ao sair — e não perde.
 * Então a lista começa pelo que está garantido e só depois diz o que muda.
 */
function ExitProductOfferDialog({
  open,
  onStay,
  onLeave,
  semInscricaoAinda = false,
}: ExitProductOfferDialogProps) {
  const textos = semInscricaoAinda
    ? {
        titulo: 'Sair sem se inscrever?',
        texto:
          'Nesta igreja a vaga só é garantida com o pagamento. Saindo agora, a inscrição não é feita e a vaga não fica reservada.',
      }
    : {
        titulo: 'Sair sem os produtos?',
        texto:
          'Os itens escolhidos aqui não vão para o pagamento da sua inscrição.',
      };

  return (
    <JanelaDeAviso
      open={open}
      {...textos}
      confirmar="Continuar escolhendo"
      recusar="Sair mesmo assim"
      onConfirmar={onStay}
      // só o botão sai: Esc e clique fora ficam
      onRecusar={onLeave}
      onDispensar={onStay}
      detalhes={!semInscricaoAinda && <ListaComIcones itens={garantias} />}
    />
  );
}

export { ExitProductOfferDialog };
