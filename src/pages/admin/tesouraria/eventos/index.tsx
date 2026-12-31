import { useState } from 'react';
import { Alert, Button } from '@mui/material';
import {
  CalendarTodayOutlined,
  CelebrationOutlined,
  EventAvailableOutlined,
  Link as LinkIcon,
  LinkOff,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import { IconeNovo } from '../../../../components/iconeNovo';
import { PageStyle } from '../../../../components/pageStyle';
import { FaixaDaTesouraria } from '../../../../features/admin/tesouraria/components/faixaDaTesouraria';
import { ErroAoBuscar } from '../../../../features/admin/tesouraria/components/erroAoBuscar';
import {
  useIgrejaDaTesouraria,
  useTesourarias,
} from '../../../../features/admin/tesouraria/eventosECongregacoes/api';
import { AvisoNaoAlocados } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/avisoNaoAlocados';
import { ListaDeTesourarias } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/listaDeTesourarias';
import { ModalNovaTesouraria } from '../../../../features/admin/tesouraria/eventosECongregacoes/components/modalNovaTesouraria';

/**
 * As tesourarias de evento da igreja. Só existe tesouraria de evento que foi
 * criada aqui — ligada a um evento do sistema ou a um que não está nele, como
 * um jantar.
 *
 * O tesoureiro(a) completo de um evento também entra, e vê só a tesouraria
 * dos eventos dele — sem criar nenhuma.
 */
function TesourariaDeEventos() {
  const navigate = useNavigate();
  // o tesoureiro(a) do evento não escolhe igreja: a API já devolve só as
  // tesourarias dos eventos dele
  const { escopo, churchId, soTesoureiroDeEvento } = useIgrejaDaTesouraria();
  const [criando, setCriando] = useState(false);
  const {
    data: tesourarias,
    isLoading,
    isError,
    refetch,
  } = useTesourarias(churchId, 'EVENT');

  const abrir = (id: string) => navigate(`/admin/tesouraria/eventos/${id}`);

  const lista =
    isError && !tesourarias ? (
      <ErroAoBuscar oQue="as tesourarias" onTentar={() => refetch()} />
    ) : (
      <ListaDeTesourarias
        texto={
          !soTesoureiroDeEvento &&
          'Um evento só tem tesouraria se ela for criada aqui — para um evento do sistema ou para um fora dele, como um jantar.'
        }
        tesourarias={tesourarias?.map((t) => ({
          id: t.id,
          nome: t.nome,
          // evento do sistema e fora dele: ícone e legenda, não só cor
          icone: t.eventoId ? (
            <EventAvailableOutlined />
          ) : (
            <CelebrationOutlined />
          ),
          detalhes: [
            { icone: <CalendarTodayOutlined />, texto: t.periodo },
            t.eventoId
              ? { icone: <LinkIcon />, texto: 'Evento do sistema' }
              : { icone: <LinkOff />, texto: 'Fora do sistema' },
          ],
          fechamento: t.fechamento,
          resumo: t.resumo,
        }))}
        vazio={
          soTesoureiroDeEvento
            ? {
                titulo: 'Nenhuma tesouraria dos seus eventos',
                texto:
                  'Aqui aparecem as tesourarias dos eventos em que você é tesoureiro(a) completo, quando a igreja cria uma para o evento.',
              }
            : {
                titulo: 'Nenhuma tesouraria de evento',
                texto:
                  'Crie a primeira: para um evento do sistema ou para um fora dele, como um jantar de confraternização.',
              }
        }
        onAbrir={abrir}
      />
    );

  return (
    <PageStyle>
      <FaixaDaTesouraria
        titulo="Tesouraria de eventos"
        descricao="Cada evento com a sua tesouraria"
        buscando={isLoading}
        // o tesoureiro(a) do evento não escolhe igreja: os eventos são dele
        escopo={soTesoureiroDeEvento ? undefined : escopo}
        acoes={
          !soTesoureiroDeEvento &&
          escopo.churchId && (
            <Button
              variant="contained"
              size="large"
              startIcon={<IconeNovo />}
              onClick={() => setCriando(true)}
            >
              Nova tesouraria
            </Button>
          )
        }
      />

      {soTesoureiroDeEvento ? (
        lista
      ) : escopo.precisaEscolher ? (
        <Alert severity="info">
          Escolha no topo da página de qual igreja é a tesouraria: cada igreja
          tem a sua.
        </Alert>
      ) : escopo.semIgreja ? (
        <Alert severity="info">
          Você não é admin nem tesouraria de nenhuma igreja. A tesouraria é por
          igreja.
        </Alert>
      ) : (
        <>
          <AvisoNaoAlocados tipo="EVENT" />

          {lista}

          <ModalNovaTesouraria
            open={criando}
            churchId={escopo.churchId}
            onClose={() => setCriando(false)}
            onCriada={() => setCriando(false)}
          />
        </>
      )}
    </PageStyle>
  );
}

export { TesourariaDeEventos };
