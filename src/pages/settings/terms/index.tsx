import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  IconButton,
  Skeleton,
  Stack,
  SxProps,
  TextField,
  Theme,
  Tooltip,
  Typography,
} from '@mui/material';
import { Add, DeleteOutline, OpenInNew } from '@mui/icons-material';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { toast } from 'react-toastify';
import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { Bancada } from '../../../features/settings/shared/bancada';
import { Assinatura, FolhaAssinada } from '../../../features/terms/desenhos';
import { folhaDosTermos, textoDosTermos } from '../../../features/terms/folha';
import { HistoricoDeVersoes } from '../../../features/terms/historicoDeVersoes';
import { PublicarVersao } from '../../../features/terms/publicarVersao';
import {
  useGetTermsVersions,
  usePublishTerms,
  VersaoDosTermos,
} from '../../../features/terms/api';
import { formatDateTime } from '../../../utils';

/** Barra mínima: o visual é o da página pública, e não o de quem escreve */
const MODULOS = {
  // sem isto o Quill inventa linhas em branco onde o texto tem margem
  clipboard: { matchVisual: false },
  toolbar: [
    [{ header: [2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link'],
    ['clean'],
  ],
};
const FORMATOS = [
  'header',
  'bold',
  'italic',
  'underline',
  'list',
  'bullet',
  'link',
];
const MAXIMO_DE_FRASES = 10;

/** O Quill com a cara da página: a barra acompanha quem desce no texto */
const editor: SxProps<Theme> = (theme) => ({
  '& .ql-toolbar.ql-snow': {
    position: 'sticky',
    top: 0,
    zIndex: 2,
    p: '6px 16px 6px calc(var(--margem) - 12px)',
    border: 'solid var(--borda)',
    borderWidth: '1px 0',
    backgroundColor: 'var(--outra)',
    fontFamily: 'inherit',
    '& button': { width: 36, height: 36, p: 1, borderRadius: 2 },
    '& button:hover, & .ql-picker:hover': {
      backgroundColor: alpha(theme.palette.secondary.main, 0.12),
    },
    '& button.ql-active': {
      backgroundColor: alpha(theme.palette.secondary.main, 0.22),
    },
    '& .ql-picker': {
      width: 124,
      height: 36,
      borderRadius: 2,
      fontSize: 14,
      color: theme.palette.text.primary,
    },
    '& .ql-picker-label': { display: 'flex', alignItems: 'center', border: 0 },
    '& .ql-picker-options': {
      borderRadius: 2,
      borderColor: theme.palette.divider,
      backgroundColor: theme.palette.background.paper,
    },
    // o Quill só tem os nomes em inglês
    '& .ql-header :is(.ql-picker-label, .ql-picker-item)::before': {
      content: '"Texto"',
      fontSize: 14,
      fontWeight: 500,
    },
    '& .ql-header [data-value="2"]::before': { content: '"Título"' },
    '& .ql-header [data-value="3"]::before': { content: '"Subtítulo"' },
    '& .ql-stroke': { stroke: theme.palette.text.secondary },
    '& .ql-fill': { fill: theme.palette.text.secondary },
    '& .ql-active .ql-stroke': { stroke: theme.palette.primary.main },
    '& .ql-active .ql-fill': { fill: theme.palette.primary.main },
  },
  '& .ql-container.ql-snow': { border: 0, fontFamily: 'inherit' },
  '& .ql-snow .ql-tooltip': {
    zIndex: 3,
    borderRadius: 2,
    borderColor: theme.palette.divider,
    color: theme.palette.text.primary,
    backgroundColor: theme.palette.background.paper,
    '& input': { color: 'inherit', backgroundColor: 'transparent' },
  },
  '& .ql-editor': {
    ...textoDosTermos(theme),
    // o marcador sai da borda da folha
    overflow: 'visible',
    minHeight: 420,
    p: {
      xs: '16px 16px 28px var(--margem)',
      sm: '20px 40px 36px var(--margem)',
    },
    '& ul, & ol': { m: '0 0 12px', pl: 0 },
  },
});

/**
 * Termos de Uso, editados pelo super admin ou dev.
 *
 * Publicar cria uma versão nova — a anterior fica no histórico como estava,
 * porque é o texto que alguém aceitou. A decisão que importa é a do interruptor:
 * mudança relevante faz todo mundo aceitar de novo no próximo acesso; correção
 * de texto não.
 */
function TermsSettings() {
  const { data: versoes, isLoading, isError } = useGetTermsVersions();
  const vigente = versoes?.[0];

  const [texto, setTexto] = useState('');
  const [resumo, setResumo] = useState<string[]>([]);
  const [relevante, setRelevante] = useState(false);
  /**
   * A vigente como o editor a devolve. O Quill reescreve o HTML ao abrir, e
   * comparar com o texto cru do banco liberaria "Publicar" sem ninguém ter
   * mexido em nada.
   */
  const [baseDaVigente, setBaseDaVigente] = useState<string | null>(null);
  const esperandoNormalizar = useRef(false);
  /** A versão antiga à espera da confirmação para trocar o texto escrito */
  const [trocarPor, setTrocarPor] = useState<VersaoDosTermos | null>(null);

  const carregar = (versao?: VersaoDosTermos) => {
    setTexto(versao?.content ?? '');
    setResumo(versao?.summary ?? []);
  };

  // o editor abre com a vigente: quase toda mudança parte dela
  useEffect(() => {
    if (!vigente) return;
    esperandoNormalizar.current = true;
    setBaseDaVigente(null);
    carregar(vigente);
  }, [vigente?.version]);

  const editar = (valor: string) => {
    setTexto(valor);
    if (esperandoNormalizar.current) {
      esperandoNormalizar.current = false;
      setBaseDaVigente(valor);
    }
  };

  const mudou = useMemo(
    () =>
      !!vigente &&
      (texto !== (baseDaVigente ?? vigente.content) ||
        JSON.stringify(resumo.map((f) => f.trim()).filter(Boolean)) !==
          JSON.stringify(vigente.summary)),
    [texto, resumo, vigente, baseDaVigente]
  );

  const { mutate: publicar, isLoading: publicando } = usePublishTerms({
    onSuccess: () => {
      setRelevante(false);
      toast.success('Nova versão dos Termos de Uso publicada.');
    },
  });

  const publicarVersao = () =>
    publicar(
      { content: texto, summary: resumo, requiresAcceptance: relevante },
      {
        onError: (erro: any) => {
          toast.error(
            [erro?.response?.data?.message].flat()[0] ??
              'Não foi possível publicar. Tente novamente.'
          );
        },
      }
    );

  const trocarFrase = (indice: number, valor: string) =>
    setResumo((atual) => atual.map((f, i) => (i === indice ? valor : f)));

  return (
    <PageStyle>
      <Header
        title="Termos de Uso"
        description="O texto que todos aceitam para usar a plataforma"
        modulo="configuracoes"
        lugarDaMarcaDagua={{ left: 476 }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            width: { xs: '100%', sm: 'auto' },
          }}
        >
          <Button
            variant="outlined"
            size="large"
            startIcon={<OpenInNew />}
            href="/termos"
            target="_blank"
            sx={{
              flex: { xs: 1, sm: 'none' },
              backgroundColor: 'background.paper',
            }}
          >
            Ver página pública
          </Button>
          {/* a folha vigente, saindo da borda de baixo da faixa */}
          {vigente && (
            <Box
              aria-hidden
              sx={{
                display: { xs: 'none', lg: 'block' },
                alignSelf: 'flex-end',
                width: 204,
                height: 86,
                mb: -2,
                p: '12px 16px',
                borderRadius: '6px 6px 0 0',
                color: '#2b2630',
                backgroundColor: '#fffdf6',
                boxShadow: '5px -5px 0 -1px #d9cbb8',
                fontSize: 16,
                fontWeight: 600,
                lineHeight: 1.4,
                '& > span': { display: 'block', fontSize: 12, fontWeight: 400 },
              }}
            >
              <span>Versão vigente</span>
              {vigente.version}
              <Assinatura sx={{ width: 78, mt: 0.25, color: '#2f4a86' }} />
            </Box>
          )}
        </Box>
      </Header>

      {isLoading ? (
        <Stack gap={2}>
          <Skeleton variant="rounded" height={84} />
          <Skeleton variant="rounded" height={420} />
        </Stack>
      ) : isError ? (
        // sem as versões não há o que editar: melhor dizer do que abrir um
        // editor vazio, que publicaria um texto do zero
        <Alert severity="error">
          Não foi possível carregar os Termos de Uso. Se o sistema acabou de ser
          atualizado, confira se as migrações do banco foram aplicadas.
        </Alert>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              lg: 'minmax(0, 1fr) 336px',
            },
            gap: { xs: 2, lg: 2.5 },
            alignItems: 'start',
          }}
        >
          <Stack gap={2} sx={{ minWidth: 0, pb: 2.5 }}>
            <Alert severity="info">
              Escreva em termos gerais — tipos de dados, finalidades,
              responsabilidades. Não descreva o funcionamento do sistema, nomes
              de fornecedores ou regras de negócio. Cada <b>Título</b> vira uma
              seção do índice e é numerado sozinho na página.
            </Alert>

            <Box component="article" sx={folhaDosTermos}>
              {vigente && (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { sm: 'flex-end' },
                    gap: { xs: 0.5, sm: 2 },
                    p: { xs: 2, sm: '20px 24px 16px var(--margem)' },
                    fontSize: 14,
                    color: 'text.secondary',
                  }}
                >
                  <div>
                    <Box sx={{ fontSize: 12 }}>Versão vigente</Box>
                    <Box
                      sx={{
                        fontSize: 20,
                        lineHeight: 1.3,
                        fontWeight: 600,
                        color: 'text.primary',
                      }}
                    >
                      {vigente.version}
                    </Box>
                    Publicada em {formatDateTime(vigente.publishedAt)}
                    {vigente.publishedBy
                      ? ` por ${vigente.publishedBy.fullName}`
                      : ''}
                  </div>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { sm: 'column' },
                      alignItems: { xs: 'center', sm: 'flex-end' },
                      columnGap: 1,
                      flexShrink: 0,
                      fontSize: 12,
                      '& b': {
                        fontSize: 16,
                        fontWeight: 600,
                        color: 'text.primary',
                      },
                    }}
                  >
                    <Assinatura sx={{ width: 69, color: 'secondary.main' }} />
                    <b>{vigente.acceptances.toLocaleString('pt-BR')}</b>
                    {vigente.acceptances === 1
                      ? 'aceite registrado'
                      : 'aceites registrados'}{' '}
                    nesta versão
                  </Box>
                </Box>
              )}

              <Box
                component="section"
                sx={{
                  m: { xs: '0 12px 16px', sm: '0 24px 20px var(--margem)' },
                  p: { xs: 1.5, sm: '14px 12px 10px 18px' },
                  borderRadius: '10px',
                  border: '1px solid',
                  borderColor: ({ palette }) =>
                    alpha(palette.secondary.main, 0.26),
                  backgroundColor: ({ palette }) =>
                    alpha(palette.secondary.main, 0.08),
                }}
              >
                <Typography
                  component="h2"
                  sx={{ fontSize: 16, fontWeight: 600 }}
                >
                  Em resumo
                </Typography>
                <Typography
                  sx={{ mb: 0.75, fontSize: 13, color: 'text.secondary' }}
                >
                  Frases curtas que aparecem no topo da página, antes do texto.
                </Typography>
                {resumo.map((frase, indice) => (
                  <Box
                    key={indice}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '6px minmax(0, 1fr) auto',
                      gap: 1,
                      alignItems: 'center',
                      '& > i': {
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        backgroundColor: 'secondary.main',
                      },
                    }}
                  >
                    <i />
                    <TextField
                      multiline
                      variant="standard"
                      value={frase}
                      inputProps={{
                        maxLength: 300,
                        'aria-label': `Frase ${indice + 1} do resumo`,
                      }}
                      InputProps={{
                        sx: {
                          p: '8px',
                          fontSize: { xs: 16, lg: 14 },
                          lineHeight: 1.5,
                        },
                      }}
                      onChange={(evento) =>
                        // uma frase é uma linha só: Enter não quebra
                        trocarFrase(
                          indice,
                          evento.target.value.replace(/\n/g, ' ')
                        )
                      }
                    />
                    <Tooltip title="Remover frase">
                      <IconButton
                        aria-label={`Remover a frase ${indice + 1}`}
                        onClick={() =>
                          setResumo((atual) =>
                            atual.filter((_, i) => i !== indice)
                          )
                        }
                      >
                        <DeleteOutline fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                ))}
                <Button
                  size="large"
                  startIcon={<Add />}
                  disabled={resumo.length >= MAXIMO_DE_FRASES}
                  onClick={() => setResumo((atual) => [...atual, ''])}
                  sx={{ mt: 0.75 }}
                >
                  Adicionar frase
                </Button>
              </Box>

              <Box sx={editor}>
                <ReactQuill
                  theme="snow"
                  value={texto}
                  onChange={editar}
                  modules={MODULOS}
                  formats={FORMATOS}
                />
              </Box>
            </Box>
          </Stack>

          <Stack
            gap={2}
            sx={{
              minWidth: 0,
              position: { lg: 'sticky' },
              top: 16,
              // o histórico rola por dentro, e o Publicar fica sempre à vista
              maxHeight: { lg: 'calc(100vh - 112px)' },
            }}
          >
            <PublicarVersao
              relevante={relevante}
              onRelevante={setRelevante}
              mudou={mudou}
              publicando={publicando}
              onPublicar={publicarVersao}
            />
            <HistoricoDeVersoes
              versoes={versoes ?? []}
              onCarregar={(versao) =>
                mudou ? setTrocarPor(versao) : carregar(versao)
              }
            />
          </Stack>
        </Box>
      )}

      <ConfirmModal
        open={!!trocarPor}
        onClose={() => setTrocarPor(null)}
        onConfirm={() => {
          carregar(trocarPor ?? undefined);
          setTrocarPor(null);
        }}
        title="Trocar o texto do editor?"
        arte={
          <Bancada>
            <FolhaAssinada relevante={false} sobreEscuro />
          </Bancada>
        }
        message={
          <>
            O que você escreveu ainda não foi publicado e será trocado pelo
            texto da versão <strong>{trocarPor?.version}</strong>.
          </>
        }
        confirmLabel="Trocar"
      />
    </PageStyle>
  );
}

export { TermsSettings };
