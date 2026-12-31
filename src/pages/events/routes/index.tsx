import { Navigate, Route } from 'react-router-dom';
import { TemaDoModulo } from '../../../components/temaDoModulo';
import { Events } from '..';
import { EventsDetails } from '../details';
import { Subscribe } from '../subscribe';
import { EventProducts } from '../products';
import { EventPixPayment } from '../pix';
import { EventQuadrante } from '../quadrante';
import { HistoricoDeEventos } from '../historico';

function RoutesEvents() {
  return (
    <>
      {/* a tela de entrada de quem não é da organização: além dos eventos
          abertos, ela traz a faixa de boas-vindas e o mural de notícias, por
          isso mora em /home e não em /eventos */}
      <Route path="/home" element={<Events />} />

      {/* o endereço antigo continua respondendo: era para onde o login levava,
          então tem gente com ele salvo no navegador */}
      <Route path="/eventos" element={<Navigate replace to="/home" />} />

      {/* todos os eventos, com o que já passou — a home só mostra os abertos */}
      <Route element={<TemaDoModulo modulo="eventos" />}>
        <Route path="/historicoEventos" element={<HistoricoDeEventos />} />
      </Route>

      {/* a página do evento (/eventos/:id) abre também sem login: mora em
          `RoutesEventoPublico`, fora do grupo que exige sessão */}
      <Route path="/eventos/:id/inscricao" element={<Subscribe />} />
      {/* compra de produtos depois da inscrição, só para inscritos */}
      <Route path="/eventos/:id/produtos" element={<EventProducts />} />
      {/* o Pix pago aqui dentro (PayPal): o link do checkout aponta para cá */}
      <Route
        path="/eventos/:id/pagamento/pix/:referenceId"
        element={<EventPixPayment />}
      />
      {/* só para inscritos, e só se o evento liberar */}
      <Route path="/eventos/:id/quadrante" element={<EventQuadrante />} />
    </>
  );
}

/**
 * A página do evento, sem exigir login: o link divulgado abre para qualquer
 * um, e só a inscrição pede login ou cadastro. O que o visitante recebe é a
 * versão pública do servidor (`/public/events/:id`).
 */
function RoutesEventoPublico() {
  return <Route path="/eventos/:id" element={<EventsDetails />} />;
}

export { RoutesEvents, RoutesEventoPublico };
