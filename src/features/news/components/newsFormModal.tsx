import {
  alpha,
  Box,
  Button,
  Stack,
  Switch,
  Typography,
  useTheme,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { useIgrejasDoSeletor } from '../../../hooks/useIgrejasDoSeletor';
import { useGetEvents } from '../../admin/events/api/getEvents';
import { useWhatsappConectado } from '../../settings/whatsapp/useWhatsappConectado';
import { useGetNewsWhatsappGroups } from '../api/getWhatsappGroups';
import { useSaveNews } from '../api/saveNews';
import { useSaveNewsSchedules } from '../api/saveNewsSchedules';
import { News, NewsSchedule, WhatsappTargetGroup } from '../types';
import { problemaDoAgendamento, quantos } from '../utils';
import { PassoAgendamento } from './passoAgendamento';
import { PassoConteudo } from './passoConteudo';
import { PassoDisparadores } from './passoDisparadores';
import { PreviaDaNoticia } from './previaDaNoticia';
import { TrilhaDePassos } from './trilhaDePassos';

/**
 * Os passos do formulário. Era uma página só, longa, e o que mais pesa — os
 * grupos e os agendamentos do WhatsApp — ficava no fim, depois do editor.
 */
const PASSOS = ['Conteúdo', 'Disparadores', 'Agendamento', 'Publicação'];

interface NewsFormModalProps {
  open: boolean;
  /** Notícia em edição; ausente é criação */
  news?: News | null;
  onClose: () => void;
}

/**
 * Agendamentos que ainda vão disparar — os editáveis. O "uma vez" que já
 * passou fica com `nextRunAt` nulo: aparece desabilitado, como histórico, e
 * fica fora da validação e do salvar. Validado, cobraria "data futura" de um
 * horário que já passou e travaria a edição da notícia.
 */
const pendentes = (agendamentos?: NewsSchedule[]) =>
  (agendamentos ?? []).filter(
    (agendamento) => agendamento.kind !== 'ONCE' || !!agendamento.nextRunAt
  );

function NewsFormModal({ open, news, onClose }: NewsFormModalProps) {
  const certo = useTheme().palette.success.main;

  const [titulo, setTitulo] = useState('');
  const [chamada, setChamada] = useState('');
  const [texto, setTexto] = useState('');
  const [publicada, setPublicada] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [imagemAtual, setImagemAtual] = useState<string | null>(null);
  const [removerImagem, setRemoverImagem] = useState(false);
  const [destinos, setDestinos] = useState<WhatsappTargetGroup[]>([]);
  /** vazio = aviso para todos; com evento, só quem está nele vê */
  const [eventoDoAnuncio, setEventoDoAnuncio] = useState('');
  const [agendamentos, setAgendamentos] = useState<NewsSchedule[]>([]);
  /** links de convite de grupos que não são de inscrição de evento */
  const [links, setLinks] = useState<string[]>([]);
  /** o WhatsApp é um disparador opcional; o mural (sistema) sempre vale */
  const [usaWhatsapp, setUsaWhatsapp] = useState(false);
  /** igreja da notícia na criação — quem administra mais de uma escolhe */
  const [igrejaEscolhida, setIgrejaEscolhida] = useState('');
  // super admin e dev escolhem entre todas; quem administra, entre as suas
  const { igrejas, mostraSeletor } = useIgrejasDoSeletor();
  // com uma igreja só não há pergunta: é ela. String, e não o array (novo a
  // cada render), porque é dependência do efeito que recarrega o formulário
  const unicaIgreja = mostraSeletor ? '' : (igrejas[0]?.id ?? '');
  /** publicar ao salvar ou no primeiro horário agendado */
  const [modo, setModo] = useState<'agora' | 'agendar'>('agora');
  const [passo, setPasso] = useState(0);
  const [erros, setErros] = useState<{
    igreja?: boolean;
    titulo?: boolean;
    texto?: boolean;
    agendamentos?: boolean;
  }>({});

  // a lista só é buscada com o modal aberto: é tela de admin, não vale manter
  // consulta viva atrás dela
  const { data: grupos } = useGetNewsWhatsappGroups({ enabled: open });

  // eventos da igreja de quem está logado — é o backend que faz esse recorte
  const { data: eventos } = useGetEvents({ painel: true }, { enabled: open });

  const todosOsEventos = useMemo(
    () => (Array.isArray(eventos) ? eventos : []),
    [eventos]
  );

  /**
   * A igreja da notícia, que define por qual número de WhatsApp ela sai. Na
   * edição é a gravada; na criação, a mesma conta do backend
   * (`igrejaDaPublicacao`): a do evento escolhido, se for uma das que a pessoa
   * administra, senão a primeira delas. Sem nenhuma (super admin sem vínculo),
   * a notícia fica sem igreja e não sai no WhatsApp.
   */
  const igrejaDaNoticia = igrejaEscolhida || null;
  const nomeDaIgreja =
    igrejas.find((igreja) => igreja.id === igrejaEscolhida)?.name ??
    (igrejaEscolhida === news?.churchId ? news?.church?.name : undefined);

  // Multitenant: o formulário só oferece o que é da igreja da notícia — os
  // eventos do público e os grupos de WhatsApp. O backend confere de novo.
  const listaEventos = useMemo(
    () =>
      igrejaDaNoticia
        ? todosOsEventos.filter(
            (evento) => evento.church?.id === igrejaDaNoticia
          )
        : todosOsEventos,
    [todosOsEventos, igrejaDaNoticia]
  );
  const listaGrupos = useMemo(
    () =>
      (grupos ?? []).filter(
        (grupo) => grupo.event.churchId === igrejaDaNoticia
      ),
    [grupos, igrejaDaNoticia]
  );

  // a situação do número **desta** igreja — sem passar a igreja, o gancho só
  // responde para quem administra exatamente uma, e o aviso sumia para o
  // super admin e para quem administra várias
  const { semNumero } = useWhatsappConectado(igrejaDaNoticia);

  // reabrir o modal precisa recarregar o formulário: sem isto a segunda edição
  // abriria com os dados da primeira
  useEffect(() => {
    if (!open) return;

    setTitulo(news?.title || '');
    setChamada(news?.summary || '');
    setTexto(news?.content || '');
    setPublicada(!!news?.isPublished);
    setImagemAtual(news?.imageUrl || null);
    setArquivo(null);
    setRemoverImagem(false);
    setEventoDoAnuncio(news?.event?.id || '');
    setAgendamentos(pendentes(news?.schedules));
    setLinks(news?.groupLinks?.map((destino) => destino.link) ?? []);
    setUsaWhatsapp(!!(news?.groups?.length || news?.groupLinks?.length));
    setModo(news?.schedules?.length ? 'agendar' : 'agora');
    setIgrejaEscolhida(news ? (news.churchId ?? unicaIgreja) : unicaIgreja);
    setErros({});
    setPasso(0);
  }, [open, news, unicaIgreja]);

  // os destinos só podem ser marcados depois que a lista de grupos chega
  useEffect(() => {
    if (!open) return;

    const marcados = news?.groups?.map((destino) => destino.groupRoleId) ?? [];

    setDestinos(listaGrupos.filter((grupo) => marcados.includes(grupo.id)));
  }, [open, news, listaGrupos]);

  // a prévia do arquivo escolhido é um endereço temporário do navegador, e
  // precisa ser devolvido: criar um por render vazava um a cada tecla digitada
  const [previaLocal, setPreviaLocal] = useState<string | null>(null);
  useEffect(() => {
    if (!arquivo) {
      setPreviaLocal(null);
      return undefined;
    }

    const endereco = URL.createObjectURL(arquivo);
    setPreviaLocal(endereco);

    return () => URL.revokeObjectURL(endereco);
  }, [arquivo]);

  const { mutateAsync: salvar, isLoading } = useSaveNews();
  const { mutateAsync: salvarAgendamentos, isLoading: agendando } =
    useSaveNewsSchedules();

  const previa = previaLocal ?? imagemAtual;

  // o texto do editor vem como HTML: vazio ainda é "<p><br></p>"
  const textoVazio = !texto.replace(/<(.|\n)*?>/g, '').trim();

  // "uma vez" que já passou: aparece desabilitado, como histórico
  const disparados = (news?.schedules ?? []).filter(
    (agendamento) => !pendentes([agendamento]).length
  );

  // com o WhatsApp desligado, os grupos marcados não valem
  const totalDeDestinos = usaWhatsapp ? destinos.length + links.length : 0;

  /**
   * O que acontece ao salvar. Fica no rodapé porque junta escolhas de passos
   * diferentes — disparadores, quando e rascunho.
   */
  const resumoDoEnvio = () => {
    if (!publicada) return 'Rascunho: nada é publicado nem enviado.';

    const whatsapp =
      !totalDeDestinos || semNumero
        ? ''
        : ` e envia para ${quantos(totalDeDestinos, 'grupo', 'grupos')}`;

    // já no ar: publicada e com data (a agendada fica sem data até sair)
    const noAr = !!news?.isPublished && !!news.publishedAt;

    if (modo === 'agendar') {
      return noAr
        ? `Já no mural. Em cada horário agendado, volta ao topo${whatsapp}.`
        : `Publica no mural${whatsapp} no primeiro horário agendado.`;
    }

    if (noAr) {
      return 'Já publicada: salvar não reenvia. Use o Reenviar na lista.';
    }

    return `Ao salvar, publica no mural${whatsapp}.`;
  };

  /** O que falta em cada passo; vazio quando o passo está pronto */
  const problemasDoPasso = (indice: number) => {
    if (indice === 0) {
      return {
        igreja: !igrejaDaNoticia,
        titulo: !titulo.trim(),
        texto: textoVazio,
      };
    }
    if (indice === 2 && modo === 'agendar') {
      // conferido antes de salvar a notícia: se só os agendamentos falhassem,
      // a notícia nova ficaria gravada e salvar de novo criaria outra
      return {
        // só histórico (horários já disparados) também vale: nada a cobrar
        agendamentos:
          (!agendamentos.length && !disparados.length) ||
          agendamentos.some(problemaDoAgendamento),
      };
    }
    return {};
  };

  const passoComProblema = (indice: number) =>
    Object.values(problemasDoPasso(indice)).some(Boolean);

  /** Só avança com o passo atual pronto; o que falta fica marcado nele */
  const avancar = () => {
    if (passoComProblema(passo)) {
      setErros((atual) => ({ ...atual, ...problemasDoPasso(passo) }));
      return;
    }
    setPasso((atual) => atual + 1);
  };

  const enviar = async () => {
    // na edição dá para pular de passo, então o salvar confere todos e volta
    // para o primeiro que tem problema
    const comProblema = PASSOS.findIndex((_, indice) =>
      passoComProblema(indice)
    );
    if (comProblema >= 0) {
      setErros((atual) => ({ ...atual, ...problemasDoPasso(comProblema) }));
      setPasso(comProblema);
      return;
    }

    const salva = await salvar({
      id: news?.id,
      data: {
        title: titulo.trim(),
        summary: chamada.trim() || undefined,
        content: texto,
        isPublished: publicada,
        imageFile: arquivo,
        removeImage: removerImagem,
        eventId: eventoDoAnuncio || null,
        groupRoleIds: usaWhatsapp ? destinos.map((grupo) => grupo.id) : [],
        groupLinks: usaWhatsapp ? links : [],
        scheduled: modo === 'agendar',
        churchId: igrejaDaNoticia,
      },
    });

    // só quando há o que gravar: notícia sem agendamento, antes e depois, não
    // precisa de mais uma chamada
    // "Imediatamente" apaga os horários que a notícia tinha
    const horarios = modo === 'agendar' ? agendamentos : [];
    if (salva?.id && (horarios.length || news?.schedules?.length)) {
      await salvarAgendamentos({ newsId: salva.id, schedules: horarios });
    }

    onClose();
  };

  const eventoDaNoticia = listaEventos.find(
    ({ id }) => id === eventoDoAnuncio
  )?.name;

  const previaDaNoticia = (
    <PreviaDaNoticia
      titulo={titulo.trim()}
      chamada={chamada.trim()}
      texto={texto}
      imagem={previa}
      evento={eventoDaNoticia}
      usaWhatsapp={usaWhatsapp}
    />
  );

  const resumo = [
    ['Título', titulo.trim()],
    ['Imagem', previa ? 'Com imagem' : 'Sem imagem'],
    [
      'Mural',
      eventoDoAnuncio
        ? `Só quem está em ${eventoDaNoticia ?? 'um evento'}`
        : 'Todos os usuários',
    ],
    [
      'WhatsApp',
      !usaWhatsapp
        ? 'Desligado'
        : totalDeDestinos
          ? quantos(totalDeDestinos, 'grupo', 'grupos')
          : 'Nenhum grupo',
    ],
    [
      'Quando',
      modo === 'agendar'
        ? quantos(agendamentos.length, 'horário agendado', 'horários agendados')
        : 'Imediatamente',
    ],
  ];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={news ? 'Editar notícia' : 'Nova notícia'}
      subtitulo="Aparece no mural de todos os usuários, ou só de um evento, se você escolher. Se marcar grupos, também no WhatsApp."
      // altura fixa: sem ela a janela muda de tamanho a cada passo
      sx={{
        '& .MuiDialog-paper': {
          height: { xs: '90dvh', sm: 'min(720px, 90dvh)' },
        },
      }}
      actions={
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            gap: 1,
            '& .MuiButton-root': { flex: { xs: 1, sm: 'none' } },
          }}
        >
          <Typography
            aria-live="polite"
            sx={{
              flex: { xs: '1 0 100%', sm: 1 },
              fontSize: 13,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            {resumoDoEnvio()}
          </Typography>
          <Button
            size="large"
            onClick={passo === 0 ? onClose : () => setPasso(passo - 1)}
          >
            {passo === 0 ? 'Cancelar' : 'Voltar'}
          </Button>
          {/* na edição o salvar fica sempre à mão: mudar só o título não
              obriga a percorrer os quatro passos */}
          {passo < PASSOS.length - 1 && (
            <Button
              size="large"
              variant={news ? 'outlined' : 'contained'}
              onClick={avancar}
            >
              Próximo
            </Button>
          )}
          {(news || passo === PASSOS.length - 1) && (
            <Button
              size="large"
              variant="contained"
              disabled={isLoading || agendando}
              onClick={() => {
                // o erro já virou aviso na tela (`handleResponseThrowError`); a
                // janela fica aberta para corrigir
                enviar().catch(() => undefined);
              }}
            >
              {news ? 'Salvar' : 'Criar notícia'}
            </Button>
          )}
        </Box>
      }
    >
      <TrilhaDePassos
        passos={PASSOS}
        atual={passo}
        // na edição tudo já está preenchido e dá para ir direto ao passo; na
        // criação, só voltar aos que já passaram
        livre={!!news}
        comErro={(indice) =>
          (indice === 0 && !!(erros.igreja || erros.titulo || erros.texto)) ||
          (indice === 2 && !!erros.agendamentos)
        }
        onPasso={setPasso}
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 1fr) 264px',
          },
          alignItems: 'start',
          gap: 2.5,
        }}
      >
        <Stack
          key={passo}
          gap={2}
          sx={{
            minWidth: 0,
            '@keyframes chegaOPasso': {
              from: { opacity: 0, transform: 'translateX(14px)' },
            },
            animation: 'chegaOPasso .3s cubic-bezier(.2, .7, .2, 1)',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          {passo === 0 && (
            <PassoConteudo
              igrejas={igrejas}
              igreja={igrejaEscolhida}
              onIgreja={(id) => {
                setIgrejaEscolhida(id);
                // evento e grupos eram da igreja anterior
                setEventoDoAnuncio('');
                setDestinos([]);
                setErros((atual) => ({ ...atual, igreja: false }));
              }}
              titulo={titulo}
              onTitulo={(novo) => {
                setTitulo(novo);
                if (erros.titulo)
                  setErros((atual) => ({ ...atual, titulo: false }));
              }}
              chamada={chamada}
              onChamada={setChamada}
              texto={texto}
              onTexto={(novo) => {
                setTexto(novo);
                if (erros.texto)
                  setErros((atual) => ({ ...atual, texto: false }));
              }}
              erros={erros}
              imagem={previa}
              onImagem={(novo) => {
                setArquivo(novo);
                setRemoverImagem(!novo);
                if (!novo) setImagemAtual(null);
              }}
            />
          )}

          {passo === 1 && (
            <PassoDisparadores
              nomeDaIgreja={nomeDaIgreja}
              eventos={listaEventos}
              evento={eventoDoAnuncio}
              onEvento={setEventoDoAnuncio}
              usaWhatsapp={usaWhatsapp}
              onUsaWhatsapp={setUsaWhatsapp}
              semIgreja={!igrejaDaNoticia}
              semNumero={semNumero}
              grupos={listaGrupos}
              destinos={destinos}
              onDestinos={setDestinos}
              links={links}
              onLinks={setLinks}
              onFechar={onClose}
            />
          )}

          {passo === 2 && (
            <PassoAgendamento
              modo={modo}
              onModo={(novo) => {
                setModo(novo);
                setErros((atual) => ({ ...atual, agendamentos: false }));
              }}
              agendamentos={agendamentos}
              disparados={disparados}
              mostrarProblemas={!!erros.agendamentos}
              onAgendamentos={(lista) => {
                setAgendamentos(lista);
                if (erros.agendamentos && !lista.some(problemaDoAgendamento))
                  setErros((atual) => ({ ...atual, agendamentos: false }));
              }}
            />
          )}

          {passo === 3 && (
            <>
              <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
                Resumo
              </Typography>
              <Box
                component="dl"
                sx={{
                  m: 0,
                  px: 2,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'border',
                }}
              >
                {resumo.map(([rotulo, valor]) => (
                  <Stack
                    key={rotulo}
                    direction="row"
                    justifyContent="space-between"
                    gap={2}
                    sx={{
                      py: 1,
                      fontSize: 14,
                      '& + &': {
                        borderTop: '1px solid',
                        borderColor: 'divider',
                      },
                      '& dt': { color: 'text.secondary' },
                      '& dd': {
                        m: 0,
                        minWidth: 0,
                        fontWeight: 600,
                        textAlign: 'right',
                        overflowWrap: 'anywhere',
                      },
                    }}
                  >
                    <dt>{rotulo}</dt>
                    <dd>{valor}</dd>
                  </Stack>
                ))}
              </Box>

              <Stack
                direction="row"
                alignItems="center"
                gap={1}
                component="label"
                sx={{
                  px: 1.5,
                  py: 1.5,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: publicada ? alpha(certo, 0.46) : 'border',
                  backgroundColor: publicada
                    ? alpha(certo, 0.08)
                    : 'transparent',
                  cursor: 'pointer',
                }}
              >
                <Switch
                  color="success"
                  checked={publicada}
                  onChange={(evento) => setPublicada(evento.target.checked)}
                />
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                    {publicada ? 'Pronta para publicar' : 'Rascunho'}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 13,
                      lineHeight: 1.4,
                      color: 'text.secondary',
                    }}
                  >
                    {!publicada
                      ? 'Só o admin vê. Nada é publicado nem enviado, nem nos horários agendados.'
                      : modo === 'agendar'
                        ? 'Entra no mural no primeiro horário agendado.'
                        : 'Aparece no mural assim que você salvar.'}
                  </Typography>
                </Box>
              </Stack>

              {/* sem coluna ao lado, a prévia fica no fim do último passo */}
              <Box sx={{ display: { md: 'none' } }}>{previaDaNoticia}</Box>
            </>
          )}
        </Stack>
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'sticky',
            top: 88,
          }}
        >
          {previaDaNoticia}
        </Box>
      </Box>
    </ResponsiveModal>
  );
}

export { NewsFormModal };
