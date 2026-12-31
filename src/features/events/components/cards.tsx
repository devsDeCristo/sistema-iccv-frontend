import { ReactNode, useMemo, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { IconeEventos } from '../../../components/iconeDoModulo';
import { TituloDaSecao } from '../../../components/tituloDaSecao';
import { useRole } from '../../../hooks/useRole';
import { useGetEvents } from '../../admin/events/api/getEvents';
import { emAndamento } from '../../admin/events/utils/eventStatus';
import { Event } from '../../admin/events/types';
import {
  eventosAbertos,
  filtrarPorIgreja,
  igrejasDosEventos,
  lerIgrejaSalva,
  salvarIgreja,
  TODAS_AS_IGREJAS,
} from '../utils';
import { useMinhaSituacao } from '../useMinhaSituacao';
import { ANCORA_DOS_EVENTOS } from './boasVindas';
import { CartazDoEvento, EsqueletoDoCartaz } from './cartazDoEvento';
import { FiltroDeIgreja } from './filtroDeIgreja';
import { MeusIngressos } from './meusIngressos';

function Secao({
  titulo,
  quantidade,
  children,
  id,
}: {
  titulo: string;
  quantidade?: number;
  children: ReactNode;
  id?: string;
}) {
  return (
    <Box component="section" id={id} sx={{ scrollMarginTop: 16 }}>
      <TituloDaSecao
        modulo="eventos"
        lado={
          quantidade !== undefined &&
          (quantidade === 1 ? '1 evento' : `${quantidade} eventos`)
        }
      >
        {titulo}
      </TituloDaSecao>
      <Stack gap={1.5}>{children}</Stack>
    </Box>
  );
}

/**
 * Nenhum evento aberto não é erro: é o estado normal entre dois eventos.
 *
 * Com filtro de igreja ligado o vazio tem outra causa — pode haver evento
 * aberto logo ali, em outra igreja. Aí o texto diz isso e oferece a saída, em
 * vez de mandar a pessoa para as inscrições dela.
 */
function SemEventos({
  igrejaFiltrada,
  onLimparFiltro,
}: {
  /** Nome da igreja escolhida no filtro, quando há uma */
  igrejaFiltrada?: string;
  onLimparFiltro: () => void;
}) {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        px: 3,
        py: 4,
        textAlign: 'center',
        border: '1px dashed',
        borderColor: 'border',
        borderRadius: '14px',
      }}
    >
      <IconeEventos sx={{ fontSize: 48 }} />
      <Typography sx={{ mt: 1, fontSize: 16, fontWeight: 600 }}>
        {igrejaFiltrada
          ? `Nenhum evento aberto em ${igrejaFiltrada}`
          : 'Nenhum evento com inscrições abertas'}
      </Typography>
      <Typography
        sx={{
          mt: 0.5,
          mx: 'auto',
          maxWidth: 440,
          fontSize: 14,
          color: 'text.secondary',
        }}
      >
        {igrejaFiltrada
          ? 'Outras igrejas podem estar com inscrições abertas agora.'
          : 'Assim que um evento novo abrir, ele aparece aqui. Enquanto isso, você pode acompanhar suas inscrições e pagamentos.'}
      </Typography>
      <Button
        variant="outlined"
        sx={{ mt: 2, minHeight: { xs: 44, lg: 36 } }}
        onClick={
          igrejaFiltrada ? onLimparFiltro : () => navigate('/minhasInscricoes')
        }
      >
        {igrejaFiltrada ? 'Ver todas as igrejas' : 'Ver minhas inscrições'}
      </Button>
    </Box>
  );
}

/**
 * A coluna principal da página inicial: o filtro de igreja, os ingressos da
 * pessoa e os eventos com inscrições abertas.
 */
function Cards({ onTrocarIgreja }: { onTrocarIgreja: () => void }) {
  const { data, isLoading } = useGetEvents({});
  const { isAdmin } = useRole();
  const situacaoPorEvento = useMinhaSituacao();

  /**
   * A igreja escolhida volta do storage já no primeiro quadro: quem sempre vê
   * eventos da própria igreja escolhe uma vez, e não toda vez que abre a home.
   */
  const [igrejaEscolhida, setIgrejaEscolhida] = useState(lerIgrejaSalva);
  const igrejas = useMemo(() => igrejasDosEventos(data), [data]);

  /**
   * Igreja salva que não está mais no catálogo (saiu do ar, mudou de nome, a
   * pessoa trocou de conta) não pode esconder a página inteira: vale como
   * "todas" até alguém escolher de novo, e o que está gravado fica quieto.
   */
  const igrejaAtiva = igrejas.some((igreja) => igreja.id === igrejaEscolhida)
    ? igrejaEscolhida
    : TODAS_AS_IGREJAS;
  const nomeDaIgrejaAtiva = igrejas.find(
    (igreja) => igreja.id === igrejaAtiva
  )?.nome;

  const escolherIgreja = (igrejaId: string) => {
    setIgrejaEscolhida(igrejaId);
    salvarIgreja(igrejaId);
    onTrocarIgreja();
  };

  // admin e super admin também enxergam os eventos em teste, marcados na linha
  const abertos = useMemo(() => eventosAbertos(data, isAdmin), [data, isAdmin]);
  const eventos = useMemo(
    () => filtrarPorIgreja(abertos, igrejaAtiva),
    [abertos, igrejaAtiva]
  );

  /**
   * Quantos eventos abertos cada igreja tem. Sai do catálogo inteiro, e não do
   * recorte atual: é justamente para a pessoa ver o que existe do outro lado do
   * filtro em que ela está.
   */
  const contagemPorIgreja = useMemo(() => {
    const mapa: Record<string, number> = { [TODAS_AS_IGREJAS]: abertos.length };
    abertos.forEach(({ church }) => {
      if (church?.id) mapa[church.id] = (mapa[church.id] ?? 0) + 1;
    });
    return mapa;
  }, [abertos]);

  /**
   * O que está acontecendo agora abre a lista, e é o único destaque dela: é o
   * evento em que a pessoa está, ou para onde ela sai hoje. O resto segue do
   * que começa antes para o depois.
   */
  const acontecendo = eventos.filter(emAndamento);
  const proximos = eventos.filter((event) => !acontecendo.includes(event));

  // sem próximos e com algo acontecendo, a seção vazia só ocuparia espaço
  const temProximos =
    isLoading || proximos.length > 0 || acontecendo.length === 0;

  const cartaz = (event: Event) => (
    <CartazDoEvento
      key={event.id}
      event={event}
      minhaSituacao={situacaoPorEvento.get(event.id) ?? null}
    />
  );

  return (
    <Stack gap={3} sx={{ minWidth: 0 }}>
      {igrejas.length > 1 && (
        <FiltroDeIgreja
          igrejas={igrejas}
          valor={igrejaAtiva}
          contagem={contagemPorIgreja}
          onChange={escolherIgreja}
        />
      )}
      <MeusIngressos
        igrejaId={igrejaAtiva}
        igrejaFiltrada={nomeDaIgrejaAtiva}
      />

      {acontecendo.length > 0 && (
        <Secao
          // o "Ver eventos" da saudação cai aqui quando só há o que está rolando
          id={temProximos ? undefined : ANCORA_DOS_EVENTOS}
          titulo="Acontecendo agora"
          quantidade={acontecendo.length}
        >
          {acontecendo.map(cartaz)}
        </Secao>
      )}
      {temProximos && (
        <Secao
          id={ANCORA_DOS_EVENTOS}
          titulo="Próximos eventos"
          quantidade={proximos.length || undefined}
        >
          {isLoading ? (
            <>
              <EsqueletoDoCartaz />
              <EsqueletoDoCartaz />
            </>
          ) : proximos.length > 0 ? (
            proximos.map(cartaz)
          ) : (
            <SemEventos
              igrejaFiltrada={nomeDaIgrejaAtiva}
              onLimparFiltro={() => escolherIgreja(TODAS_AS_IGREJAS)}
            />
          )}
        </Secao>
      )}
    </Stack>
  );
}

export { Cards };
