import { useEffect, useLayoutEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Avatar, Box, Stack } from '@mui/material';
import {
  BadgeOutlined,
  BedOutlined,
  Check,
  GroupsOutlined,
} from '@mui/icons-material';
import { ThemeProvider } from '@mui/material/styles';
import { Marca } from '../../../../components/marca';
import { Form } from '../../users/components/form';
import { useGetUsers } from '../../users/api/getUsers';
import { userToFormValues } from '../../users/utils';
import { myTheme } from '../../../../themes';
import { RegisterUsersFormType, User } from '../../../../types/user';
import { CheckinParticipant } from '../types';
import { equipesEmTexto } from '../utils';

interface ParticipantDisplayProps {
  /** Quem está sendo atendido; sem ninguém, a tela fica em repouso */
  participant: CheckinParticipant | null;
  /** Quem acabou de ser liberado, por alguns segundos */
  concluido: { nome: string; foto?: string | null } | null;
  nomeDoEvento?: string;
  /** Webcam aberta: o participante vê a câmera no lugar dos dados */
  capturing: boolean;
  /** Stream ao vivo da webcam do posto */
  stream: MediaStream | null;
  /** Foto congelada, entre o "Capturar" e o "Usar foto" */
  captured: File | null;
  /** Foto já escolhida no atendimento e ainda não salva */
  pendingPhotoUrl?: string | null;
}

/** Esta janela é do participante, não do operador: clara sempre. */
const TEMA = myTheme(false);

/** Os clarões da marca nos cantos do papel */
const FUNDO = `radial-gradient(60vw 60vh at 0 0, rgba(186, 160, 233, .42), transparent 72%),
  radial-gradient(52vw 56vh at 100% 100%, rgba(242, 107, 74, .24), transparent 72%),
  radial-gradient(44vw 50vh at 0 100%, rgba(237, 170, 59, .26), transparent 72%), #fbf9f6`;

const SOMBRA_DO_ROSTO =
  '0 0 0 .32rem #fff, 0 .8rem 1.6rem -.5rem rgba(66, 40, 88, .4)';

const seloSx = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '.45rem',
  px: '.8rem',
  py: '.35rem',
  borderRadius: '.6rem',
  fontSize: '1.05rem',
  fontWeight: 500,
  backgroundColor: '#fff',
  '& svg': { fontSize: '1.3rem', color: 'primary.main' },
};

/** A poeira que atravessa a tela de espera */
const GRAOS = Array.from({ length: 24 }, (_, i) => ({
  top: `${12 + ((i * 37) % 84)}%`,
  width: `${0.3 + (i % 4) * 0.16}rem`,
  height: `${0.3 + (i % 4) * 0.16}rem`,
  animationDuration: `${13 + ((i * 5) % 12)}s`,
  animationDelay: `-${(i * 3.7) % 20}s`,
}));
const graoSx = {
  position: 'absolute',
  zIndex: -1,
  left: 0,
  borderRadius: '50%',
  backgroundColor: '#6a5a82',
  opacity: 0.34,
  animation: 'atravessa 16s linear infinite',
  '@keyframes atravessa': {
    from: { translate: '-8vw 0' },
    to: { translate: '108vw -9vh' },
  },
};

const TAMANHO_BASE = 18;
/** As telas de poucas palavras crescem com a janela, sem medir nada */
const TAMANHO_SOLTO = 'min(1.62vw, 2.6vh)';
const TAMANHO_MINIMO = 9;
const TAMANHO_MAXIMO = 44;

/**
 * Ajusta a fonte da raiz até a ficha inteira caber na janela.
 *
 * O MUI dimensiona tudo em rem, então mexer na raiz aumenta ou diminui a tela
 * de uma vez — em monitor grande os dados crescem, em janela apertada encolhem.
 * Rolagem não resolveria: o participante não tem mouse, e o que ficar abaixo da
 * dobra ele simplesmente não confere.
 *
 * `area` é o espaço que sobrou na janela e `ficha` é o conteúdo medido solto; a
 * razão entre os dois diz o quanto falta ou sobra. Cada passo mexe também na
 * altura do cabeçalho, por isso a medida é refeita até assentar.
 */
function useEscalaQueCabe(
  tela: HTMLElement | null,
  area: HTMLElement | null,
  ficha: HTMLElement | null,
  dependencias: unknown[]
) {
  useLayoutEffect(() => {
    const raiz = tela?.ownerDocument.documentElement;
    const janela = raiz?.ownerDocument.defaultView;
    if (!raiz || !janela) return;

    if (!area || !ficha) {
      raiz.style.fontSize = TAMANHO_SOLTO;
      return;
    }

    const ajustar = () => {
      let tamanho = TAMANHO_BASE;
      raiz.style.fontSize = `${tamanho}px`;

      for (let passo = 0; passo < 8; passo += 1) {
        const necessario = ficha.offsetHeight;
        if (!necessario) break;

        const razao = area.clientHeight / necessario;
        // faixa estreita: parar cedo demais deixa altura sobrando sem uso
        if (razao > 0.99 && razao < 1.015) break;

        // a folga de 0,5% evita ficar oscilando em volta do ponto exato
        const proximo = Math.min(
          TAMANHO_MAXIMO,
          Math.max(TAMANHO_MINIMO, tamanho * razao * 0.995)
        );
        if (Math.abs(proximo - tamanho) < 0.1) break;

        tamanho = proximo;
        raiz.style.fontSize = `${tamanho}px`;
      }
    };

    ajustar();
    // as métricas mudam quando a fonte termina de carregar
    raiz.ownerDocument.fonts.ready.then(ajustar);
    const quadro = janela.requestAnimationFrame(ajustar);
    janela.addEventListener('resize', ajustar);

    return () => {
      janela.cancelAnimationFrame(quadro);
      janela.removeEventListener('resize', ajustar);
    };
  }, [tela, area, ficha, ...dependencias]);
}

const Titulo = ({ children }: { children: React.ReactNode }) => (
  <Box
    component="h1"
    sx={{
      m: 0,
      fontSize: '2.8rem',
      fontWeight: 600,
      lineHeight: 1.06,
      letterSpacing: '-.02em',
      '& em': {
        fontFamily: '"Playfair Display", serif',
        fontStyle: 'italic',
        color: '#a56200',
      },
    }}
  >
    {children}
  </Box>
);

/** A coroa da marca no meio de um anel que gira */
const CoroaEsperando = () => (
  <Box
    sx={{
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      width: '15rem',
      height: '15rem',
      mb: '1.6rem',
      '&::before, & > i': {
        position: 'absolute',
        inset: 0,
        borderRadius: '50%',
        animation: 'gira 3.4s linear infinite',
      },
      '&::before': {
        content: '""',
        background:
          'conic-gradient(transparent 52%, rgba(242, 107, 74, .08) 60%, #f26b4a)',
        maskImage:
          'radial-gradient(closest-side, transparent calc(100% - .28rem), #000 calc(100% - .26rem))',
      },
      '& > i::before': {
        content: '""',
        position: 'absolute',
        top: '-.3rem',
        left: 'calc(50% - .43rem)',
        width: '.86rem',
        height: '.86rem',
        borderRadius: '50%',
        backgroundColor: '#f26b4a',
      },
      '@keyframes gira': { to: { rotate: '1turn' } },
    }}
  >
    <i />
    <Marca soCoroa sx={{ '& svg': { height: '6.4rem' } }} />
  </Box>
);

function ParticipantDisplay({
  participant,
  concluido,
  nomeDoEvento,
  capturing,
  stream,
  captured,
  pendingPhotoUrl,
}: ParticipantDisplayProps) {
  const [capturaUrl, setCapturaUrl] = useState<string | null>(null);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [tela, setTela] = useState<HTMLElement | null>(null);
  const [area, setArea] = useState<HTMLElement | null>(null);
  const [ficha, setFicha] = useState<HTMLElement | null>(null);

  // os mesmos dados da tela de detalhes; o posto já consultou, então o
  // react-query devolve do cache e atualiza sozinho quando algo é corrigido
  const { data } = useGetUsers(
    { userId: participant?.userId || '' },
    { enabled: !!participant?.userId }
  );
  const usuario = data as User | undefined;

  const methods = useForm<RegisterUsersFormType>({
    defaultValues: userToFormValues(usuario),
  });

  useEffect(() => {
    methods.reset(userToFormValues(usuario));
  }, [usuario]);

  useEscalaQueCabe(tela, area, ficha, [usuario, participant?.userId]);

  useEffect(() => {
    if (!captured) {
      setCapturaUrl(null);
      return;
    }

    const url = URL.createObjectURL(captured);
    setCapturaUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [captured]);

  // srcObject não existe como atributo: só dá para atribuir pelo elemento
  useEffect(() => {
    if (video) video.srcObject = stream;
  }, [video, stream]);

  const moldura = (conteudo: React.ReactNode, centrada = false) => (
    <ThemeProvider theme={TEMA}>
      {/* nada de rolagem: o que não couber é reduzido, não escondido */}
      <Stack
        ref={setTela}
        sx={{
          position: 'relative',
          isolation: 'isolate',
          height: '100vh',
          overflow: 'hidden',
          fontSize: '1rem',
          color: 'text.primary',
          background: FUNDO,
          ...(centrada && {
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }),
          '@media (prefers-reduced-motion: reduce)': {
            '& *': { animation: 'none !important' },
          },
        }}
      >
        {conteudo}
      </Stack>
    </ThemeProvider>
  );

  if (!participant && concluido) {
    return moldura(
      <>
        <Box sx={{ position: 'relative', mb: '1.6rem' }}>
          <Avatar
            src={concluido.foto || undefined}
            sx={{
              width: '12rem',
              height: '12rem',
              fontSize: '4rem',
              boxShadow: SOMBRA_DO_ROSTO,
            }}
          >
            {concluido.nome[0]}
          </Avatar>
          <Box
            sx={{
              position: 'absolute',
              right: '-.2rem',
              bottom: '.2rem',
              display: 'grid',
              placeItems: 'center',
              width: '3.4rem',
              height: '3.4rem',
              borderRadius: '50%',
              color: '#fff',
              backgroundColor: 'success.main',
              boxShadow: '0 0 0 .35rem #fff',
              animation:
                'chega .6s .3s cubic-bezier(.2, .9, .3, 1.5) backwards',
              '@keyframes chega': { from: { scale: '.7', opacity: 0 } },
            }}
          >
            <Check sx={{ fontSize: '2.2rem' }} />
          </Box>
        </Box>
        <Titulo>
          Tudo certo, <em>{concluido.nome}</em>
        </Titulo>
        <Box sx={{ mt: '.6rem', fontSize: '1.35rem', color: 'text.secondary' }}>
          Seu check-in está feito. Bom encontro!
        </Box>
      </>,
      true
    );
  }

  if (!participant) {
    return moldura(
      <>
        {GRAOS.map((grao, i) => (
          <Box key={i} component="i" aria-hidden sx={graoSx} style={grao} />
        ))}
        <CoroaEsperando />
        <Titulo>
          Aguardando o <em>próximo</em> participante
        </Titulo>
        <Box sx={{ mt: '.5rem', fontSize: '1.35rem', color: 'text.secondary' }}>
          Fique por perto. Vamos chamar você pelo nome.
        </Box>
      </>,
      true
    );
  }

  const cabecalho = (texto?: string) => (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ px: '1.7rem', pt: '1.1rem', pb: '.3rem' }}
    >
      <Marca sx={{ '& svg': { height: '2.2rem' } }} />
      <Box
        sx={{ fontSize: '1.05rem', fontWeight: 500, color: 'text.secondary' }}
      >
        {texto}
      </Box>
    </Stack>
  );

  if (capturing) {
    return moldura(
      <>
        {cabecalho(participant.fullName)}
        <Box
          sx={{
            position: 'relative',
            flex: 1,
            display: 'grid',
            placeItems: 'center',
            minHeight: 0,
            mt: '.6rem',
            mx: '9rem',
            borderRadius: '1.2rem',
            overflow: 'hidden',
            fontSize: '1.5rem',
            color: '#fff',
            background:
              'radial-gradient(60% 80% at 50% 40%, #6d6484, #2b2440 75%, #1b1628)',
            '& img, & video': {
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            },
          }}
        >
          {capturaUrl ? (
            <img src={capturaUrl} alt="Foto capturada" />
          ) : stream ? (
            <video ref={setVideo} autoPlay playsInline muted />
          ) : (
            'Preparando a câmera…'
          )}
        </Box>
        <Box sx={{ p: '1.1rem', textAlign: 'center' }}>
          <Titulo>{capturaUrl ? 'Ficou boa?' : 'Olhe para a câmera'}</Titulo>
        </Box>
      </>
    );
  }

  const selos = [
    { Icone: BadgeOutlined, texto: participant.badgeName },
    { Icone: BedOutlined, texto: participant.bedroom },
    { Icone: GroupsOutlined, texto: equipesEmTexto(participant) },
  ].filter(({ texto }) => texto);

  return moldura(
    <>
      {cabecalho(nomeDoEvento)}

      {/* a área é o espaço disponível; a ficha dentro dela é medida solta */}
      <Box ref={setArea} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <Box ref={setFicha} sx={{ px: '1.7rem' }}>
          <Stack
            direction="row"
            alignItems="center"
            sx={{ gap: '1.7rem', px: '.3rem', pt: '.4rem', pb: '.9rem' }}
          >
            {/* em rem, como o resto: uma foto de tamanho fixo travaria o
                quanto a ficha consegue encolher */}
            <Avatar
              alt={participant.fullName}
              src={pendingPhotoUrl || usuario?.profilePhotoUrl || undefined}
              sx={{
                width: '7rem',
                height: '7rem',
                my: '.4rem',
                boxShadow: SOMBRA_DO_ROSTO,
              }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Titulo>{participant.fullName}</Titulo>
              <Stack
                direction="row"
                flexWrap="wrap"
                sx={{ gap: '.5rem', mt: '.7rem' }}
              >
                <Box sx={seloSx}>nº {participant.registrationNumber}</Box>
                {selos.map(({ Icone, texto }) => (
                  <Box key={texto} sx={seloSx}>
                    <Icone />
                    {texto}
                  </Box>
                ))}
              </Stack>
            </Box>
          </Stack>

          <Box
            sx={{
              px: '1.5rem',
              py: '1rem',
              borderRadius: '1.1rem',
              backgroundColor: '#fff',
              boxShadow: '0 .9rem 2rem -.9rem rgba(66, 40, 88, .24)',
              // a ficha é uma folha só, em duas colunas e sem a moldura de cada
              // parte: quanto mais baixa, maior fica a letra
              '&& > *': { display: 'block', columns: 2, columnGap: '3rem' },
              '& section': {
                breakInside: 'avoid',
                p: 0,
                pb: '1rem',
                border: 0,
                borderRadius: 0,
                background: 'none',
              },
              '& section > h2': {
                mb: '.4rem',
                fontSize: '.95em',
                color: 'primary.main',
                '& svg': { display: 'none' },
              },
            }}
          >
            <FormProvider {...methods}>
              <Form readOnly />
            </FormProvider>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          p: '.8rem',
          textAlign: 'center',
          fontSize: '1.12rem',
          color: 'text.secondary',
        }}
      >
        Algum dado está errado? Avise o atendente antes da foto.
      </Box>
    </>
  );
}

export { ParticipantDisplay };
