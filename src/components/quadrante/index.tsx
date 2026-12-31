import { ComponentType, useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import {
  Box,
  Button,
  GlobalStyles,
  Skeleton,
  SvgIconProps,
  useTheme,
} from '@mui/material';
import {
  Download,
  FlagOutlined,
  GroupsOutlined,
  LockOutlined,
  PersonOutline,
} from '@mui/icons-material';

import { useGetEvents } from '../../features/admin/events/api/getEvents';
import { useGetQuadrante } from '../../features/admin/events/api/getQuadrante';
import { EventDetails } from '../../features/admin/events/types';
import { BotaoEnviando } from '../../features/events/components/botaoEnviando';
import { FaixaDoEvento } from '../../features/events/components/faixaDoEvento';
import { coresDaInscricao, tom } from '../../features/events/coresDaPagina';
import { EventoNoTopo } from '../../features/events/eventoNoTopo';
import { baixarPdfNaFila } from '../../utils/pdfNaFila';
import { CampoDeBusca } from '../campoDeBusca';
import { EstadoVazio } from '../estadoVazio';
import { Loading } from '../loading';
import { PageStyle } from '../pageStyle';
import { PastaDaEquipe } from './equipe';
import { ESTILOS_DE_IMPRESSAO, folhaDoQuadrante } from './folhaDoQuadrante';
import { IndiceDasEquipes } from './indiceDasEquipes';
import { JanelaDaPessoa, PessoaAberta } from './janelaDaPessoa';
import { MosaicoDeRostos } from './mosaicoDeRostos';
import { aniversarioNoEvento, buscarNasEquipes, quantas } from './pessoas';

/** Três fotos por colar, no lugar das equipes que não estão aqui */
const FotosPorColar = ({ Icone }: { Icone: ComponentType<SvgIconProps> }) => (
  <Box sx={{ display: 'flex', height: 88 }}>
    {[-1, 0, 1].map((lado) => (
      <Box
        key={lado}
        sx={{
          position: 'relative',
          zIndex: lado ? 0 : 1,
          display: 'grid',
          placeItems: 'center',
          width: 66,
          height: 78,
          mx: '-7px',
          borderRadius: '12px',
          border: '2px dashed',
          borderColor: 'border',
          backgroundColor: 'background.paper',
          color: 'border',
          rotate: `${lado * 9}deg`,
          translate: `0 ${lado * lado * 7}px`,
          '&& svg': { fontSize: 34 },
        }}
      >
        {!lado && <Icone />}
      </Box>
    ))}
  </Box>
);

interface QuadrantePageProps {
  eventId: string;
  /** para onde o botão de voltar leva: o painel ou a página do evento */
  pageBack: string;
}

/**
 * Tela do quadrante: o álbum das equipes. Não copia o PDF, que sai pronto do
 * servidor: aproveita o que a tela tem e o papel não (busca, contato com um
 * toque, modo escuro). Serve o painel e a área do usuário; quem pode abrir é o
 * servidor que decide.
 */
function QuadrantePage({ eventId, pageBack }: QuadrantePageProps) {
  const navigate = useNavigate();
  const theme = useTheme();
  const noPainel = pageBack.startsWith('/admin');
  const [baixando, setBaixando] = useState(false);
  const [busca, setBusca] = useState('');
  /** A posição da pessoa aberta entre as que estão na tela */
  const [aberta, setAberta] = useState<number | null>(null);

  const { data, isLoading, error } = useGetQuadrante(
    { eventId },
    { enabled: !!eventId, retry: false }
  );
  // a capa enquanto o quadrante não chega, ou quando ele não abre
  const { data: dadosDoEvento } = useGetEvents(
    { eventId },
    { enabled: !!eventId }
  );
  const evento = dadosDoEvento as EventDetails | undefined;

  const naCapa: EventoNoTopo | undefined = useMemo(() => {
    if (!data) return evento;
    const { name, startDate, endDate, ...visual } = data.event;
    return {
      name,
      startDate,
      endDate,
      data: visual as EventoNoTopo['data'],
    };
  }, [data, evento]);
  const cores = coresDaInscricao(
    naCapa?.data?.colors,
    theme.palette.mode === 'dark'
  );

  const equipes = useMemo(
    () => buscarNasEquipes(data?.teams ?? [], busca),
    [data, busca]
  );
  const pessoas = useMemo(
    () =>
      equipes.flatMap(({ equipe, indice }) =>
        equipe.users.map((pessoa) => ({ pessoa, indice, equipe: equipe.name }))
      ),
    [equipes]
  );
  const total = pessoas.length;

  const abrir = useCallback(
    (indice: number, id: string) =>
      setAberta(
        pessoas.findIndex((p) => p.indice === indice && p.pessoa.id === id)
      ),
    [pessoas]
  );
  const folhear = useCallback(
    (passo: number) =>
      setAberta((atual) => ((atual ?? 0) + passo + total) % total),
    [total]
  );

  const daVez = aberta === null ? undefined : pessoas[aberta];
  const pessoaAberta: PessoaAberta | null = daVez
    ? {
        ...daVez,
        posicao: aberta!,
        noEvento: aniversarioNoEvento(daVez.pessoa, data!.event),
      }
    : null;

  const temEquipes = !!data?.teams.length;

  const baixarPdf = async () => {
    setBaixando(true);
    // o servidor gera um PDF por vez: o aviso mostra a posição na fila
    await baixarPdfNaFila(`/events/${eventId}/quadrante/pdf`, 'quadrante.pdf');
    setBaixando(false);
  };

  const capa = naCapa ? (
    <FaixaDoEvento
      event={naCapa}
      rotulo="Quadrante"
      textoVoltar={noPainel ? 'Equipes do evento' : 'Página do evento'}
      onVoltar={() => navigate(pageBack)}
      fichas={
        temEquipes && (
          <>
            <span>
              <FlagOutlined />
              {quantas(data.teams.length, 'equipe', 'equipes')}
            </span>
            <span>
              <GroupsOutlined />
              {quantas(
                data.teams.reduce((soma, { users }) => soma + users.length, 0),
                'pessoa',
                'pessoas'
              )}
            </span>
          </>
        )
      }
      aoLado={temEquipes ? <MosaicoDeRostos equipes={data.teams} /> : undefined}
    >
      {temEquipes && (
        <BotaoEnviando
          enviando={baixando}
          frase="Gerando PDF..."
          startIcon={<Download />}
          onClick={baixarPdf}
          sx={{
            mt: 2,
            width: { xs: '100%', sm: 'auto' },
            minHeight: { xs: 44, lg: 36 },
          }}
        >
          Baixar PDF
        </BotaoEnviando>
      )}
    </FaixaDoEvento>
  ) : (
    <Skeleton variant="rounded" height={180} sx={{ borderRadius: '16px' }} />
  );

  if (!data) {
    // o servidor diz por que não abriu: não liberado, antes do dia, sem vaga
    const motivo = (error as AxiosError<{ message?: string }> | null)?.response
      ?.data?.message;
    return (
      <PageStyle sx={cores}>
        {capa}
        <Box sx={{ mt: 3 }}>
          {isLoading ? (
            <>
              <Loading frase="Abrindo o quadrante" height={130} />
              <Box
                aria-hidden
                sx={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                  gap: 1.5,
                }}
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <Skeleton
                    key={i}
                    variant="rounded"
                    height={116}
                    sx={{ borderRadius: '14px' }}
                  />
                ))}
              </Box>
            </>
          ) : (
            <EstadoVazio
              solto
              desenho={<FotosPorColar Icone={LockOutlined} />}
              titulo="O quadrante deste evento não está disponível"
            >
              {motivo}
            </EstadoVazio>
          )}
        </Box>
      </PageStyle>
    );
  }

  return (
    <PageStyle sx={cores}>
      <GlobalStyles styles={ESTILOS_DE_IMPRESSAO} />
      <Box id="quadrante-impressao" sx={folhaDoQuadrante}>
        <div className="q-sem-impressao">{capa}</div>
        {/* no papel a capa não sai: o nome e o período vão no topo */}
        <div className="q-so-impressao">
          <h1>{data.event.name}</h1>
          <p>{data.event.periodo}</p>
        </div>

        {!temEquipes ? (
          <EstadoVazio
            solto
            desenho={<FotosPorColar Icone={PersonOutline} />}
            titulo="As equipes ainda não foram montadas"
          >
            {noPainel
              ? 'Quando houver equipes com pessoas, o quadrante se monta sozinho.'
              : 'Volte mais perto do evento. O quadrante aparece aqui assim que a organização montar as equipes.'}
          </EstadoVazio>
        ) : (
          <>
            <Box
              className="q-sem-impressao"
              sx={{
                position: 'sticky',
                zIndex: 3,
                top: { xs: 60, lg: 76 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'stretch', sm: 'center' },
                gap: { xs: 1, sm: 2 },
                mx: { xs: -2, sm: -1 },
                px: { xs: 2, sm: 1 },
                py: 1.5,
                backgroundColor: 'background.default',
              }}
            >
              <CampoDeBusca
                valor={busca}
                onChange={setBusca}
                exemplo="Nome, e-mail ou celular"
                rotulo="Buscar por nome, e-mail ou celular"
                sx={{ flex: { xs: 'none', sm: '0 0 264px', lg: '0 0 312px' } }}
              />
              {equipes.length > 1 && <IndiceDasEquipes equipes={equipes} />}
            </Box>

            {equipes.length ? (
              <Box sx={{ display: 'grid', gap: 2.5, pt: 0.5 }}>
                {equipes.map(({ equipe, indice }) => (
                  <PastaDaEquipe
                    key={equipe.id}
                    equipe={equipe}
                    indice={indice}
                    evento={data.event}
                    buscando={!!busca.trim()}
                    onAbrir={abrir}
                  />
                ))}
              </Box>
            ) : (
              <EstadoVazio
                solto
                titulo="Ninguém encontrado"
                acao={
                  <Button variant="outlined" onClick={() => setBusca('')}>
                    Limpar a busca
                  </Button>
                }
              >
                Não há “{busca}” em nenhuma equipe. Confira o nome, o e-mail ou
                o celular.
              </EstadoVazio>
            )}
          </>
        )}
      </Box>

      <JanelaDaPessoa
        aberta={pessoaAberta}
        total={total}
        onFolhear={folhear}
        onClose={() => setAberta(null)}
        sx={{ ...cores, ...tom(daVez?.indice ?? 0) }}
      />
    </PageStyle>
  );
}

export { QuadrantePage };
