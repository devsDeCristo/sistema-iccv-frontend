import { useState } from 'react';
import { Box, Button } from '@mui/material';
import { CaixaDoModulo } from '../../../components/caixaDoModulo';
import type { Figura } from '../../../components/coroa/figuras';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Header } from '../../../components/header';
import { PageStyle } from '../../../components/pageStyle';
import {
  SeletorDeIgreja,
  TODAS_AS_IGREJAS,
} from '../../../components/seletorDeIgreja';
import { ChaveDoModulo } from '../../../constants/identidadeDosModulos';
import { useIgrejaEscolhida } from '../../../hooks/useIgrejaEscolhida';
import { useRole } from '../../../hooks/useRole';
import { useGetDashboard } from './api/getDashboard';
import { ChurchBreakdown } from './components/churchBreakdown';
import { EsqueletoDaHome } from './components/esqueletoDaHome';
import { EventEarnings } from './components/eventEarnings';
import { EventsList } from './components/eventsList';
import { Hero } from './components/hero';
import { ModulosDaIgreja } from './components/modulosDaIgreja';
import { NewsBoard } from './components/newsBoard';
import { PendingActions } from './components/pendingActions';
import { SystemInsights } from './components/systemInsights';
import { TreasuryKpis } from './components/treasuryKpis';

/** Em que a figura da faixa se transforma com o mouse em cima do card */
const FIGURA_DO_MODULO: Partial<Record<ChaveDoModulo, Figura>> = {
  membros: 'comunidade',
  eventos: 'ingresso',
  noticias: 'megafone',
  tesouraria: 'financeiro',
  solicitacoes: 'folha',
  oportunidades: 'cracha',
};

interface HomeProps {
  /**
   * Qual igreja abrir. Ausente é "a de quem entrou", que é o caso do
   * `/admin/inicio`. Preenchido troca a faixa de saudação pelo nome da igreja,
   * porque aí a página é sobre ela, e não sobre quem está olhando.
   */
  churchId?: string;
}

/**
 * Tela de abertura do painel.
 *
 * A página se lê de cima para baixo como uma resposta, e a resposta muda com
 * quem pergunta:
 *
 * - admin e tesouraria abrem na igreja deles — eventos, inscritos e caixa;
 * - o super admin escolhe uma igreja e vê o que o admin dela vê;
 * - o dev, sem igreja escolhida, nos indicadores de funcionamento.
 *
 * Números de evento para quem toca evento; totais do sistema para quem
 * responde pelo sistema. O mesmo total na tela errada não significa nada — foi
 * o que os primeiros cortes desta tela ensinaram.
 *
 * Nenhum bloco é decidido por `role`: a tela desenha o que a API mandou
 * preenchido. O recorte mora num lugar só, no serviço, e é o mesmo que barra a
 * consulta — assim não existe seção que apareça sem dado por trás nem dado que
 * chegue sem seção.
 *
 * É a mesma página nas duas portas da home da igreja. Ela não é a home de um
 * perfil, e sim a da igreja: o admin cai nela ao entrar, e o super admin chega
 * na de qualquer uma pela lista de igrejas, passando `churchId`. Duplicar a
 * tela para a segunda porta significaria manter dois desenhos dos mesmos
 * blocos, e é assim que um deles fica para trás.
 */
export function Home({ churchId }: HomeProps = {}) {
  /**
   * Multitenant: no `/admin/inicio`, a home é sempre de uma igreja, a
   * escolhida — a mesma em todos os módulos (`useIgrejaEscolhida`) —, e
   * mostra o que o admin dela vê. A exceção é a visão **DEV** (`'all'`), o
   * sistema, que só o dev tem (e é o padrão dele). O super admin também
   * escolhe uma igreja: até 07/11/2026 ele tinha uma home do sistema própria.
   * Aberta pela lista de igrejas, a home já vem com a igreja e não mostra o
   * seletor.
   */
  const { isDev } = useRole();
  const [escolhida, setEscolhida] = useIgrejaEscolhida();
  const visaoDev = isDev && escolhida === TODAS_AS_IGREJAS;
  const igrejaDaTela =
    churchId ??
    (escolhida && escolhida !== TODAS_AS_IGREJAS ? escolhida : undefined);
  // sem igreja e sem a visão DEV: a home pede a escolha, e não consulta nada
  const escolheuAlgo = !!churchId || visaoDev || !!igrejaDaTela;

  const { data, isError, refetch } = useGetDashboard(igrejaDaTela, {
    enabled: escolheuAlgo,
  });
  const [apontado, setApontado] = useState<ChaveDoModulo | null>(null);

  /**
   * A igreja aberta vem da própria resposta, e não da lista de igrejas: assim
   * o título não depende de a pessoa ter passado pela lista antes — um link
   * colado na barra de endereço abre com o nome certo do mesmo jeito.
   */
  const igreja = data?.churches?.[0];

  // quem vê várias igrejas precisa saber de qual é cada tarefa — o dev na
  // visão DEV
  const varias = data?.scope === 'system' || (data?.churches?.length ?? 0) > 1;
  // a da tesouraria é só dinheiro: a lista de eventos dela é "ganhos por evento"
  const eventos = !data?.treasury && data?.events;

  return (
    <PageStyle>
      <Box sx={{ display: 'grid', gap: { xs: 2, sm: 2.5 } }}>
        {/*
          A saudação é da home de quem entrou. Na home de uma igreja aberta
          pela lista quem manda no topo é o nome dela.
        */}
        {churchId ? (
          <Header
            title={igreja?.name ?? 'Início da igreja'}
            description="A mesma tela que o admin dela abre ao entrar"
            buttonBack
            pageBack="/admin/igrejas"
          />
        ) : (
          <>
            {/* a home é também da tesouraria, então entram as igrejas dela */}
            <SeletorDeIgreja value={escolhida} onChange={setEscolhida} />
            <Hero
              churches={data?.churches}
              role={data?.role}
              semResposta={!escolheuAlgo || isError}
              figura={apontado ? FIGURA_DO_MODULO[apontado] : undefined}
            />
          </>
        )}

        {!escolheuAlgo && (
          <EstadoVazio modulo="igrejas" titulo="De qual igreja é o painel?">
            Escolha a igreja no topo da página.
          </EstadoVazio>
        )}
        {isError && !data && (
          <EstadoVazio
            titulo="Não deu para buscar o painel"
            acao={
              <Button variant="outlined" size="large" onClick={() => refetch()}>
                Tentar de novo
              </Button>
            }
          >
            Confira a conexão e tente outra vez.
          </EstadoVazio>
        )}
        {escolheuAlgo && !data && !isError && (
          <EsqueletoDaHome sistema={visaoDev} />
        )}

        {data?.resumo && (
          <ModulosDaIgreja
            resumo={data.resumo}
            churchId={igrejaDaTela}
            onApontar={setApontado}
          />
        )}

        {data?.events && data.treasury && (
          <TreasuryKpis events={data.events} treasury={data.treasury} />
        )}

        {/* abrem a home do dev: é o panorama que ele veio ver */}
        {data?.insights && <SystemInsights insights={data.insights} />}

        {data && <PendingActions pending={data.pending} showChurch={varias} />}

        {/* lado a lado na tela larga; sem um dos dois, o outro ocupa a linha */}
        {(eventos || data?.news) && (
          <Box
            sx={{
              display: 'grid',
              gap: 2.5,
              alignItems: 'start',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                lg:
                  eventos && data?.news
                    ? 'minmax(0, 1fr) 352px'
                    : 'minmax(0, 1fr)',
              },
            }}
          >
            {eventos && (
              <CaixaDoModulo modulo="eventos" titulo="Acontecendo e a caminho">
                <EventsList events={eventos} />
              </CaixaDoModulo>
            )}
            {data?.news && <NewsBoard news={data.news} />}
          </Box>
        )}

        {data?.treasury && data.events && (
          <EventEarnings events={data.events} />
        )}

        {data?.byChurch && <ChurchBreakdown churches={data.byChurch} />}
      </Box>
    </PageStyle>
  );
}
