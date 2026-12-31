import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  AccessTime,
  CampaignOutlined,
  Check,
  EditOutlined,
  ErrorOutline,
  FileUploadOutlined,
  HourglassEmpty,
  MonitorOutlined,
  PersonOutline,
  PhotoCameraOutlined,
  Undo,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useGetCheckinQueue } from '../api/getCheckin';
import {
  useCallNext,
  useCallParticipant,
  useCompleteCheckin,
  useUndoCheckin,
  useUploadProfilePhoto,
} from '../api/postCheckin';
import { ParticipantSummary } from './participantSummary';
import { ParticipantDisplay } from './participantDisplay';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { ExternalWindow } from '../../../../components/externalWindow';
import { UserAvatar } from '../../../../components/userAvatar';
import { UserDataForm } from '../../users/components/userDataForm';
import { WebcamModal } from '../../users/components/webcamModal';
import {
  CHECKIN_REFETCH_MS,
  ESPERA_LONGA_MIN,
  esperaEmMinutos,
  horaCurta,
} from '../constants';
import { CheckinParticipant } from '../types';

interface PhotoStationProps {
  eventId: string;
  /** No canto da tela do participante */
  nomeDoEvento?: string;
  /**
   * A janela do participante é controlada pela página: sair desta aba desmonta
   * o posto e leva a janela junto, e é a página que avisa antes disso.
   */
  painelAberto: boolean;
  onPainelAbertoChange: (aberto: boolean) => void;
}

const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;

const cartaoSx = { borderRadius: 4, overflow: 'hidden' };

/** O degradê do crachá, atrás de quem é a vez */
const VEU_DO_CRACHA =
  'linear-gradient(110deg, rgba(186, 160, 233, .42), rgba(237, 170, 59, .24) 58%, rgba(242, 107, 74, .28))';

const quemE = ({ badgeName, registrationNumber, groups }: CheckinParticipant) =>
  [badgeName, `nº ${registrationNumber}`, ...groups].filter(Boolean).join(', ');

/** Passo numerado do atendimento, na ordem em que o operador executa. */
function Etapa({
  numero,
  titulo,
  descricao,
  feita = false,
  acao,
  children,
}: {
  numero: number;
  titulo: string;
  descricao: string;
  feita?: boolean;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box component="section" sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" gap={1.5} mb={1.5}>
        <Avatar
          sx={{
            width: 30,
            height: 30,
            fontSize: 14,
            fontWeight: 700,
            color: feita ? 'background.paper' : 'primary.contrastText',
            backgroundColor: feita ? 'success.main' : 'primary.main',
          }}
        >
          {feita ? <Check sx={{ fontSize: 18 }} /> : numero}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25 }}
          >
            {titulo}
          </Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {descricao}
          </Typography>
        </Box>
        {acao}
      </Stack>
      {children}
    </Box>
  );
}

/** Há quanto tempo espera; quem espera demais ganha cor */
function Espera({ desde, longa }: { desde: string | null; longa?: boolean }) {
  const minutos = esperaEmMinutos(desde);
  if (minutos === null) return null;
  const demais = minutos >= ESPERA_LONGA_MIN;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        fontSize: 14,
        fontWeight: demais ? 600 : 400,
        whiteSpace: 'nowrap',
        color: demais ? 'warning.main' : 'text.secondary',
      }}
    >
      <AccessTime sx={{ fontSize: 16 }} />
      {longa
        ? minutos
          ? `Espera há ${minutos} min`
          : 'Chegou agora'
        : minutos
          ? `${minutos} min`
          : 'agora'}
    </Box>
  );
}

function TituloDaFila({ children }: { children: string }) {
  return (
    <Typography
      component="h3"
      sx={{
        px: 1,
        pt: 1,
        pb: 0.5,
        fontSize: 14,
        fontWeight: 600,
        color: 'text.secondary',
      }}
    >
      {children}
    </Typography>
  );
}

function ItemDaFila({
  participante,
  posicao,
  detalhe,
  acao,
}: {
  participante: CheckinParticipant;
  posicao?: number;
  detalhe: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <Stack
      component="li"
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{
        minHeight: 52,
        px: 1,
        py: 0.75,
        borderRadius: 3,
        '&:hover': { backgroundColor: 'background.hover' },
      }}
    >
      {posicao !== undefined && (
        <Avatar
          sx={{
            width: 28,
            height: 28,
            fontSize: 13,
            fontWeight: 700,
            color: 'text.secondary',
            backgroundColor: 'action.selected',
          }}
        >
          {posicao}
        </Avatar>
      )}
      <UserAvatar
        name={participante.fullName}
        photoUrl={participante.profilePhotoUrl}
        sx={{ width: 36, height: 36, fontSize: 13 }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1.25,
            overflowWrap: 'anywhere',
          }}
        >
          {participante.fullName}
        </Typography>
        <Typography
          component="div"
          sx={{ fontSize: 13, lineHeight: 1.35, color: 'text.secondary' }}
        >
          {detalhe}
        </Typography>
      </Box>
      {acao}
    </Stack>
  );
}

/**
 * Posto 3 — conferência dos dados e foto.
 *
 * Quem está sendo atendido fica em estado local, não derivado da fila: com dois
 * operadores no mesmo posto, cada tela precisa lembrar do participante que ela
 * chamou. A lista de "em atendimento" do servidor serve para os dois se
 * enxergarem e para retomar um atendimento depois de recarregar a página.
 *
 * O atendimento ocupa a tela inteira quando começa, porque o segundo monitor —
 * espelhado e virado para o inscrito — mostra exatamente isto: ele confere os
 * próprios dados, o operador corrige o que estiver errado e só então a foto é
 * tirada, na mesma webcam usada no cadastro de usuário.
 */
function PhotoStation({
  eventId,
  nomeDoEvento,
  painelAberto,
  onPainelAbertoChange,
}: PhotoStationProps) {
  const [emAtendimento, setEmAtendimento] = useState<CheckinParticipant | null>(
    null
  );
  const [observacoes, setObservacoes] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  /** Quem acabou de sair, para a tela dele dizer que deu tudo certo */
  const [concluido, setConcluido] = useState<{
    nome: string;
    foto?: string | null;
  } | null>(null);
  const [webcamAberta, setWebcamAberta] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // a janela do participante vive na mesma árvore React, então acompanha o
  // atendimento sozinha e usa o mesmo stream da webcam, sem abrir a câmera duas
  // vezes
  const [streamCamera, setStreamCamera] = useState<MediaStream | null>(null);
  const [capturaCamera, setCapturaCamera] = useState<File | null>(null);
  const theme = useTheme();
  const atendimento = useRef<HTMLDivElement>(null);

  const {
    data: fila,
    isError,
    refetch,
  } = useGetCheckinQueue(eventId, {
    enabled: !!eventId,
    refetchInterval: CHECKIN_REFETCH_MS,
  });

  const aguardando = fila?.waiting || [];
  const emAtendimentoNoEvento = fila?.inProgress || [];

  // libera a URL do preview para não vazar memória a cada participante
  useEffect(() => {
    if (!foto) {
      setPreviewFoto(null);
      return;
    }

    const url = URL.createObjectURL(foto);
    setPreviewFoto(url);

    return () => URL.revokeObjectURL(url);
  }, [foto]);

  // o endereço da foto nova é próprio: o do preview é revogado ao concluir
  useEffect(() => {
    if (!concluido) return;
    const relogio = setTimeout(() => setConcluido(null), 5000);
    return () => {
      clearTimeout(relogio);
      if (concluido.foto?.startsWith('blob:'))
        URL.revokeObjectURL(concluido.foto);
    };
  }, [concluido]);

  const fecharWebcam = () => {
    setWebcamAberta(false);
    setStreamCamera(null);
    setCapturaCamera(null);
  };

  const limparAtendimento = () => {
    setEmAtendimento(null);
    setObservacoes('');
    setFoto(null);
    setEditando(false);
    fecharWebcam();
  };

  /**
   * A pessoa em atendimento pode mudar de etapa em outro posto: a recepção
   * reverte o crachá, outro operador conclui ou devolve à fila. Aqui ela
   * continuaria na tela, com "Concluir" e "Devolver à fila" recusados pelo
   * servidor e "Chamar próximo" bloqueado — o posto travado até recarregar a
   * página. Saiu da fila e do atendimento, o posto solta e avisa.
   */
  useEffect(() => {
    if (!emAtendimento || !fila || salvando) return;
    const naFila = [...fila.waiting, ...fila.inProgress].some(
      (p) => p.userId === emAtendimento.userId
    );
    if (naFila) return;
    toast.info(
      `${emAtendimento.fullName} mudou de etapa em outro posto e saiu deste atendimento.`
    );
    limparAtendimento();
    // limparAtendimento só troca estado: entrar nas dependências refaria o efeito a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fila, emAtendimento, salvando]);

  const iniciarAtendimento = (participante: CheckinParticipant) => {
    setEmAtendimento(participante);
    setObservacoes(participante.notes || '');
    setFoto(null);
    setEditando(false);
    setConcluido(null);
  };

  // no celular, quem chamou alguém do fim da fila vai para o alto do atendimento
  const atendendo = emAtendimento?.userId;
  useEffect(() => {
    if (atendendo)
      atendimento.current?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
  }, [atendendo]);

  const { mutate: chamarProximo, isLoading: chamando } = useCallNext({
    onSuccess: (participante) => {
      iniciarAtendimento(participante);
      toast.info(`Chame ${participante.fullName}`);
    },
  });

  const { mutate: chamarParticipante, isLoading: chamandoEspecifico } =
    useCallParticipant({
      onSuccess: (participante) => {
        iniciarAtendimento(participante);
        toast.info(`Chame ${participante.fullName}`);
      },
    });

  const { mutateAsync: enviarFoto } = useUploadProfilePhoto();
  const { mutateAsync: concluir } = useCompleteCheckin();
  const { mutate: desfazer, isLoading: desfazendo } = useUndoCheckin({
    onSuccess: () => {
      toast.success('Atendimento devolvido para a fila');
      limparAtendimento();
    },
  });

  /** Devolve se a foto foi aceita — a webcam só fecha quando foi. */
  const selecionarFoto = (arquivo?: File | null) => {
    if (!arquivo) return false;

    if (!arquivo.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem válido.');
      return false;
    }

    if (arquivo.size > TAMANHO_MAXIMO_FOTO) {
      toast.error('A foto deve ter no máximo 5MB.');
      return false;
    }

    setFoto(arquivo);
    return true;
  };

  const concluirCheckin = async () => {
    if (!emAtendimento) return;

    setSalvando(true);
    try {
      // a foto sobe primeiro: se o upload falhar, o check-in não é dado como
      // concluído e o participante continua no posto
      if (foto) {
        await enviarFoto({ userId: emAtendimento.userId, file: foto });
      }

      await concluir({
        eventId,
        userId: emAtendimento.userId,
        notes: observacoes.trim() || undefined,
      });

      toast.success(`Check-in de ${emAtendimento.fullName} concluído!`);
      setConcluido({
        nome: emAtendimento.badgeName || emAtendimento.fullName,
        foto: foto ? URL.createObjectURL(foto) : emAtendimento.profilePhotoUrl,
      });
      limparAtendimento();
    } catch {
      // o interceptor da API já exibe o motivo em toast
    } finally {
      setSalvando(false);
    }
  };

  /**
   * A tela do participante é uma segunda janela do navegador. No celular o
   * `window.open` vira uma aba que cobre a tela do operador, então não há como
   * ter as duas ao mesmo tempo: no lugar do botão fica o aviso.
   *
   * Se a janela já estiver aberta o botão continua ativo mesmo em tela
   * estreita — quem diminuiu a janela do navegador precisa conseguir fechá-la.
   */
  const semSuporteAoPainel =
    useMediaQuery(theme.breakpoints.down('md'), { noSsr: true }) &&
    !painelAberto;

  const fotoAtual = previewFoto || emAtendimento?.profilePhotoUrl;
  const [proximo, ...depois] = aguardando;
  const noutros = emAtendimentoNoEvento.filter(
    ({ userId }) => userId !== emAtendimento?.userId
  );
  // com alguém no posto, a fila inteira fica ao lado, só para acompanhar
  const naLista = emAtendimento ? aguardando : depois;

  return (
    <Stack gap={1.5}>
      <Stack
        direction="row"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
      >
        <Typography
          component="h2"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          Fila da foto
          <Box
            component="span"
            sx={{
              minWidth: 28,
              px: 1,
              borderRadius: 99,
              fontSize: 14,
              lineHeight: '28px',
              textAlign: 'center',
              color: 'primary.contrastText',
              backgroundColor: 'primary.main',
            }}
          >
            {fila ? aguardando.length : '…'}
          </Box>
        </Typography>
        <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            {semSuporteAoPainel
              ? 'A tela do participante abre só no computador, em um segundo monitor.'
              : painelAberto &&
                'Arraste para o segundo monitor e deixe em tela cheia.'}
          </Typography>
          {!semSuporteAoPainel && (
            <Button
              variant={painelAberto ? 'contained' : 'outlined'}
              startIcon={<MonitorOutlined />}
              onClick={() => onPainelAbertoChange(!painelAberto)}
            >
              {painelAberto
                ? 'Fechar tela do participante'
                : 'Tela do participante'}
            </Button>
          )}
        </Stack>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 2,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            lg: emAtendimento
              ? 'clamp(240px, 20vw, 288px) minmax(0, 1fr)'
              : 'clamp(340px, 27vw, 392px) minmax(0, 1fr)',
          },
          // sozinho, o aviso de fila vazia ocupa a linha toda
          '& > :only-child': { gridColumn: '1 / -1' },
        }}
      >
        {!fila ? (
          isError ? (
            <EstadoVazio
              desenho={<ErrorOutline color="disabled" />}
              titulo="Não deu para buscar a fila"
              acao={
                <Button variant="outlined" onClick={() => refetch()}>
                  Tentar de novo
                </Button>
              }
            >
              Confira a internet e tente de novo.
            </EstadoVazio>
          ) : (
            <Skeleton variant="rounded" height={340} sx={{ borderRadius: 4 }} />
          )
        ) : (
          !emAtendimento &&
          (proximo ? (
            <Paper
              component="section"
              aria-label="Próximo da fila"
              sx={{
                ...cartaoSx,
                display: 'grid',
                justifyItems: 'center',
                p: 2.5,
                textAlign: 'center',
                background: ({ palette }) =>
                  `${VEU_DO_CRACHA} 0 0 / 100% 132px no-repeat ${palette.background.paper}`,
              }}
            >
              <UserAvatar
                name={proximo.fullName}
                photoUrl={proximo.profilePhotoUrl}
                sx={{
                  width: 148,
                  height: 148,
                  fontSize: 48,
                  boxShadow: ({ palette }) =>
                    `0 0 0 6px ${palette.background.paper}`,
                }}
              />
              <Typography
                component="h3"
                sx={{
                  mt: 1.5,
                  fontSize: 24,
                  fontWeight: 600,
                  lineHeight: 1.15,
                  overflowWrap: 'anywhere',
                }}
              >
                {proximo.fullName}
              </Typography>
              <Typography sx={{ mb: 1, fontSize: 14, color: 'text.secondary' }}>
                {quemE(proximo)}
              </Typography>
              <Espera longa desde={proximo.badgeDeliveredAt} />
              <Button
                fullWidth
                size="large"
                variant="contained"
                startIcon={<CampaignOutlined />}
                disabled={chamando}
                onClick={() => chamarProximo({ eventId })}
                sx={{ mt: 2, minHeight: { xs: 48, lg: 48 }, fontSize: 16 }}
              >
                Chamar próximo
              </Button>
            </Paper>
          ) : (
            <EstadoVazio
              desenho={<HourglassEmpty color="disabled" />}
              titulo="Ninguém aguardando"
            >
              A fila enche conforme a recepção entrega os crachás.
            </EstadoVazio>
          ))
        )}

        {fila && (emAtendimento || proximo || noutros.length > 0) && (
          <Paper
            component="section"
            aria-label="Fila"
            sx={{
              ...cartaoSx,
              p: 1,
              '& ul': { m: 0, p: 0, listStyle: 'none' },
            }}
          >
            {(emAtendimento || proximo) && (
              <>
                <TituloDaFila>
                  {emAtendimento ? 'Aguardando' : 'Depois'}
                </TituloDaFila>
                <Box
                  component="ul"
                  // a fila é coadjuvante no atendimento: rola sozinha em vez de
                  // empurrar o participante para fora da tela
                  sx={{
                    maxHeight: emAtendimento ? 480 : 'none',
                    overflowY: 'auto',
                  }}
                >
                  {naLista.map((participante, i) => (
                    <ItemDaFila
                      key={participante.userId}
                      participante={participante}
                      posicao={i + (emAtendimento ? 1 : 2)}
                      detalhe={
                        emAtendimento ? (
                          <Espera desde={participante.badgeDeliveredAt} />
                        ) : (
                          <>
                            {quemE(participante)}
                            <Box sx={{ display: { sm: 'none' } }}>
                              <Espera desde={participante.badgeDeliveredAt} />
                            </Box>
                          </>
                        )
                      }
                      acao={
                        !emAtendimento && (
                          <>
                            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                              <Espera desde={participante.badgeDeliveredAt} />
                            </Box>
                            <Button
                              variant="outlined"
                              startIcon={<CampaignOutlined />}
                              aria-label={`Chamar ${participante.fullName}`}
                              disabled={chamandoEspecifico}
                              onClick={() =>
                                chamarParticipante({
                                  eventId,
                                  userId: participante.userId,
                                })
                              }
                            >
                              Chamar
                            </Button>
                          </>
                        )
                      }
                    />
                  ))}
                </Box>
                <Typography
                  sx={{ px: 1, pb: 1, fontSize: 13, color: 'text.secondary' }}
                >
                  {!naLista.length
                    ? emAtendimento
                      ? 'Ninguém aguardando.'
                      : 'Não há mais ninguém depois.'
                    : emAtendimento &&
                      'Conclua o atendimento atual para chamar o próximo.'}
                </Typography>
              </>
            )}

            {noutros.length > 0 && (
              <Box
                sx={{
                  '&:not(:first-of-type)': {
                    borderTop: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              >
                <TituloDaFila>Em atendimento agora</TituloDaFila>
                <ul>
                  {noutros.map((participante) => (
                    <ItemDaFila
                      key={participante.userId}
                      participante={participante}
                      detalhe={[
                        participante.calledBy && `com ${participante.calledBy}`,
                        participante.calledAt &&
                          `às ${horaCurta(participante.calledAt)}`,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      acao={
                        <Button
                          variant="outlined"
                          // trocar de pessoa descartaria o que ainda não foi salvo
                          disabled={salvando || !!foto || editando}
                          aria-label={`Retomar o atendimento de ${participante.fullName}`}
                          onClick={() => iniciarAtendimento(participante)}
                          sx={{ px: 1 }}
                        >
                          Retomar
                        </Button>
                      }
                    />
                  ))}
                </ul>
              </Box>
            )}
          </Paper>
        )}

        {emAtendimento && (
          <Paper
            component="section"
            aria-label="Atendimento"
            ref={atendimento}
            sx={{
              ...cartaoSx,
              order: { xs: -1, lg: 0 },
              scrollMarginTop: 76,
              animation: 'entraOAtendimento .45s cubic-bezier(.22, 1, .36, 1)',
              '@keyframes entraOAtendimento': {
                from: { opacity: 0, transform: 'translateY(20px)' },
              },
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          >
            <ParticipantSummary
              participant={emAtendimento}
              previewPhotoUrl={previewFoto}
              fundo={VEU_DO_CRACHA}
            />
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  lg: 'minmax(0, 1fr) clamp(290px, 22vw, 316px)',
                },
              }}
            >
              <Etapa
                numero={1}
                titulo="Confira os dados"
                descricao={
                  editando
                    ? 'Corrija e salve antes da foto'
                    : 'Leia com o participante'
                }
                acao={
                  !editando && (
                    <Button
                      variant="outlined"
                      startIcon={<EditOutlined />}
                      onClick={() => setEditando(true)}
                    >
                      Corrigir
                    </Button>
                  )
                }
              >
                {/* as partes do cadastro sem a moldura de cada uma: aqui elas
                    já estão dentro de um cartão */}
                <Box
                  sx={{
                    '& section': {
                      p: 0,
                      border: 0,
                      borderRadius: 0,
                      background: 'none',
                    },
                    '& section > h2': {
                      mb: 1,
                      fontSize: 13,
                      color: 'primary.main',
                      '& svg': { display: 'none' },
                    },
                  }}
                >
                  <UserDataForm
                    userId={emAtendimento.userId}
                    editando={editando}
                    setEditando={setEditando}
                  />
                </Box>
              </Etapa>

              <Box
                sx={{
                  borderColor: 'divider',
                  borderStyle: 'solid',
                  borderWidth: { xs: '1px 0 0', lg: '0 0 0 1px' },
                  '& > section + section': {
                    borderTop: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              >
                <Etapa
                  numero={2}
                  feita={!!foto}
                  titulo="Tire a foto do crachá"
                  descricao={
                    foto
                      ? 'Pronta'
                      : painelAberto
                        ? 'O participante se vê na outra tela'
                        : 'Webcam ou arquivo'
                  }
                >
                  <Stack direction="row" alignItems="center" gap={2}>
                    <Avatar
                      variant="rounded"
                      src={fotoAtual || undefined}
                      alt={`Foto de ${emAtendimento.fullName}`}
                      sx={{
                        width: 'clamp(96px, 8vw, 112px)',
                        height: 'auto',
                        aspectRatio: '1',
                        borderRadius: 3,
                        color: 'text.secondary',
                        backgroundColor: 'action.selected',
                        ...(foto && {
                          boxShadow: ({ palette }) =>
                            `0 0 0 3px ${palette.background.paper}, 0 0 0 6px ${palette.success.main}`,
                        }),
                      }}
                    >
                      <PersonOutline sx={{ fontSize: 48 }} />
                    </Avatar>
                    <Stack
                      flex={1}
                      gap={1}
                      sx={{
                        minWidth: 0,
                        '& .MuiButton-root': { px: 1, whiteSpace: 'nowrap' },
                      }}
                    >
                      <Button
                        variant={fotoAtual ? 'outlined' : 'contained'}
                        startIcon={<PhotoCameraOutlined />}
                        onClick={() => setWebcamAberta(true)}
                      >
                        {fotoAtual ? 'Tirar outra' : 'Tirar foto'}
                      </Button>
                      <Button
                        variant="outlined"
                        component="label"
                        startIcon={<FileUploadOutlined />}
                      >
                        Enviar arquivo
                        <input
                          hidden
                          type="file"
                          accept=".png, .jpg, .jpeg"
                          onChange={({ target }) => {
                            selecionarFoto(target.files?.[0]);
                            // permite escolher o mesmo arquivo novamente
                            target.value = '';
                          }}
                        />
                      </Button>
                    </Stack>
                  </Stack>
                  <Typography
                    sx={{
                      mt: 1.5,
                      fontSize: 13,
                      fontWeight: foto || !fotoAtual ? 500 : 400,
                      color: foto
                        ? 'success.main'
                        : fotoAtual
                          ? 'text.secondary'
                          : 'warning.main',
                    }}
                  >
                    {foto
                      ? 'Foto nova pronta. Ela é salva quando você concluir.'
                      : fotoAtual
                        ? 'Já tem foto no cadastro. Você pode manter esta ou tirar outra.'
                        : 'Sem foto no cadastro. Tire uma antes de concluir.'}
                  </Typography>
                </Etapa>

                <Etapa
                  numero={3}
                  titulo="Conclua"
                  descricao={
                    editando
                      ? 'Salve os dados primeiro'
                      : 'O participante está liberado'
                  }
                >
                  <Stack gap={1.5}>
                    <TextField
                      multiline
                      minRows={2}
                      fullWidth
                      placeholder="Observações (opcional)"
                      inputProps={{
                        'aria-label': 'Observações do atendimento',
                      }}
                      value={observacoes}
                      onChange={({ target }) => setObservacoes(target.value)}
                    />
                    <Button
                      fullWidth
                      size="large"
                      variant="contained"
                      startIcon={<Check />}
                      disabled={salvando || editando}
                      onClick={concluirCheckin}
                      sx={{ minHeight: { xs: 48, lg: 48 } }}
                    >
                      {salvando ? 'Salvando...' : 'Concluir check-in'}
                    </Button>
                    <Button
                      startIcon={<Undo />}
                      disabled={salvando || desfazendo}
                      onClick={() =>
                        desfazer({ eventId, userId: emAtendimento.userId })
                      }
                      sx={{
                        fontWeight: 500,
                        color: 'text.secondary',
                        '&:hover': { color: 'warning.main' },
                      }}
                    >
                      Devolver à fila
                    </Button>
                  </Stack>
                </Etapa>
              </Box>
            </Box>

            <WebcamModal
              noCheckin
              isOpen={webcamAberta}
              onClose={fecharWebcam}
              onSelectPhoto={(arquivo) => {
                if (selecionarFoto(arquivo)) fecharWebcam();
              }}
              onStream={setStreamCamera}
              onCapture={setCapturaCamera}
            />
          </Paper>
        )}
      </Box>

      {/* o participante vê só o que lhe diz respeito: seus dados, e a câmera
          no lugar deles enquanto a foto é tirada — nunca a fila */}
      <ExternalWindow
        open={painelAberto}
        title="Check-in — participante"
        name="checkin-participante"
        onClose={() => onPainelAbertoChange(false)}
        onBlocked={() =>
          toast.error(
            'O navegador bloqueou a janela. Libere pop-ups para este endereço e tente de novo.'
          )
        }
      >
        <ParticipantDisplay
          participant={emAtendimento}
          concluido={concluido}
          nomeDoEvento={nomeDoEvento}
          capturing={webcamAberta}
          stream={streamCamera}
          captured={capturaCamera}
          pendingPhotoUrl={previewFoto}
        />
      </ExternalWindow>
    </Stack>
  );
}

export { PhotoStation };
