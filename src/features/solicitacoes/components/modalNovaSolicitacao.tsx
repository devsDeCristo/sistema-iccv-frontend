import { useState } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { Add, DeleteOutline, Link as LinkIcon } from '@mui/icons-material';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { useCriarSolicitacao } from '../api';
import { MINISTERIOS } from '../constants';
import { ICONE_DO_MINISTERIO } from '../ministerios';

const VAZIO = {
  ministerio: '',
  ministerioOutro: '',
  titulo: '',
  descricao: '',
};
type Produto = { id: number; nome: string; quantidade: string; link: string };
/**
 * Um id só da tela, para a `key` da lista: com o índice, tirar um produto do
 * meio fazia o foco pular de campo. Um contador, e não `crypto.randomUUID`,
 * que só existe em HTTPS (ou localhost).
 */
let proximoId = 0;
const novoProduto = (): Produto => ({
  id: proximoId++,
  nome: '',
  quantidade: '1',
  link: '',
});
/** O mesmo teto da API */
const MAX_PRODUTOS = 20;

const quantidadeValida = (q: string) => /^\d{1,3}$/.test(q) && Number(q) >= 1;

/** A API só aceita http(s): é o que vira link clicável na tela */
const linkValido = (link: string) =>
  !link.trim() || /^https?:\/\/\S+$/i.test(link.trim());

interface Props {
  open: boolean;
  /** a igreja de que a pessoa é membro: é para ela que o pedido vai */
  igreja: string;
  onClose: () => void;
}

/**
 * O membro pede à igreja dele: escolhe o ministério num card, dá um título ao
 * pedido, diz por quê e lista os produtos (nome, quantidade e, opcional, o
 * link da loja) — um pedido pode ter vários. Os cards usam a cor do módulo (a
 * tela abre com `TemaDoModulo`).
 *
 * Com "Outro", a pessoa diz qual é o ministério (o teatro, a dança).
 *
 * Fechar com algo preenchido (Cancelar, fora da janela, Esc) pergunta antes de
 * descartar, no rodapé.
 *
 * Os obrigatórios levam o asterisco pelo rótulo (`InputLabelProps.required`),
 * e não pelo `required` do campo: esse acendia o balão nativo do navegador,
 * "Preencha este campo.", fora de qualquer envio de formulário.
 */
function ModalNovaSolicitacao({ open, igreja, onClose }: Props) {
  const { palette } = useTheme();
  const [dados, setDados] = useState(VAZIO);
  const [produtos, setProdutos] = useState<Produto[]>(() => [novoProduto()]);
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);
  const criar = useCriarSolicitacao();
  const outro = dados.ministerio === 'Outro';

  const pronto =
    !!dados.ministerio &&
    (!outro || !!dados.ministerioOutro.trim()) &&
    !!dados.titulo.trim() &&
    !!dados.descricao.trim() &&
    produtos.every(
      (p) =>
        !!p.nome.trim() && quantidadeValida(p.quantidade) && linkValido(p.link)
    );

  const [primeiro] = produtos;
  const preenchido =
    JSON.stringify(dados) !== JSON.stringify(VAZIO) ||
    produtos.length > 1 ||
    !!primeiro.nome ||
    !!primeiro.link ||
    primeiro.quantidade !== '1';

  const fechar = () => {
    setDados(VAZIO);
    setProdutos([novoProduto()]);
    setConfirmandoDescarte(false);
    onClose();
  };

  /** Fechar sem enviar: com algo preenchido, pergunta antes */
  const pedirParaFechar = () =>
    preenchido ? setConfirmandoDescarte(true) : fechar();

  const mudarProduto =
    (i: number, nome: keyof Produto) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setProdutos((atual) =>
        atual.map((p, j) => (j === i ? { ...p, [nome]: e.target.value } : p))
      );

  const campo =
    (nome: keyof typeof VAZIO) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setDados((atual) => ({ ...atual, [nome]: e.target.value }));

  const enviar = () =>
    criar.mutate(
      {
        ministerio: dados.ministerio,
        ...(outro && { ministerioOutro: dados.ministerioOutro.trim() }),
        titulo: dados.titulo,
        descricao: dados.descricao,
        produtos: produtos.map((p) => ({
          nome: p.nome.trim(),
          quantidade: Number(p.quantidade),
          ...(p.link.trim() && { link: p.link.trim() }),
        })),
      },
      { onSuccess: fechar }
    );

  return (
    <ResponsiveModal
      open={open}
      onClose={pedirParaFechar}
      disableClose={criar.isLoading}
      maxWidth="sm"
      fullWidth
      title="Nova solicitação"
      actions={
        confirmandoDescarte ? (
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
              role="alert"
              sx={{
                flex: { xs: '1 0 100%', sm: 1 },
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Descartar o que você preencheu?
            </Typography>
            <Button size="large" onClick={() => setConfirmandoDescarte(false)}>
              Continuar editando
            </Button>
            <Button
              size="large"
              onClick={fechar}
              color="error"
              variant="contained"
            >
              Descartar
            </Button>
          </Box>
        ) : (
          <>
            <Button
              size="large"
              onClick={pedirParaFechar}
              disabled={criar.isLoading}
            >
              Cancelar
            </Button>
            <Button
              size="large"
              variant="contained"
              disabled={!pronto || criar.isLoading}
              onClick={enviar}
            >
              {criar.isLoading ? 'Enviando…' : 'Enviar'}
            </Button>
          </>
        )
      }
    >
      <Stack gap={2}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          O pedido vai para a {igreja}, e você acompanha a resposta por aqui.
        </Typography>

        <Stack gap={1}>
          <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
            Ministério que está pedindo
          </Typography>
          <Box
            role="radiogroup"
            aria-label="Ministério que está pedindo"
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(3, minmax(0, 1fr))',
                sm: 'repeat(4, minmax(0, 1fr))',
              },
              gap: 1,
            }}
          >
            {MINISTERIOS.map((m) => {
              const ativo = dados.ministerio === m;
              return (
                <ButtonBase
                  key={m}
                  role="radio"
                  aria-checked={ativo}
                  onClick={() =>
                    setDados((atual) => ({ ...atual, ministerio: m }))
                  }
                  sx={{
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: { xs: 'center', sm: 'flex-start' },
                    gap: { xs: 0.5, sm: 1 },
                    minWidth: 0,
                    minHeight: { xs: 60, sm: 44, lg: 40 },
                    px: 1,
                    py: 0.5,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: ativo ? 'primary.main' : 'border',
                    boxShadow: ativo
                      ? `inset 0 0 0 1px ${palette.primary.main}`
                      : 'none',
                    backgroundColor: ativo
                      ? alpha(palette.secondary.main, 0.13)
                      : 'transparent',
                    fontSize: 13,
                    fontWeight: ativo ? 600 : 500,
                    lineHeight: 1.2,
                    textAlign: { xs: 'center', sm: 'left' },
                    transition: 'background-color .15s, border-color .15s',
                    '& svg': {
                      flex: 'none',
                      fontSize: 20,
                      color: 'primary.main',
                      transition: 'transform .25s cubic-bezier(.3, 1.6, .5, 1)',
                    },
                    '&:hover': {
                      borderColor: ativo ? 'primary.main' : 'secondary.main',
                    },
                    '@media (prefers-reduced-motion: no-preference)': {
                      '&:hover svg': {
                        transform: 'scale(1.14) rotate(-6deg)',
                      },
                    },
                    '&.Mui-focusVisible': {
                      outline: `2px solid ${palette.primary.main}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  {ICONE_DO_MINISTERIO[m]}
                  {m}
                </ButtonBase>
              );
            })}
          </Box>
          {outro && (
            <TextField
              label="Qual ministério?"
              placeholder="Ex.: teatro"
              value={dados.ministerioOutro}
              onChange={campo('ministerioOutro')}
              inputProps={{ maxLength: 60 }}
              InputLabelProps={{ required: true }}
              autoFocus
            />
          )}
        </Stack>

        <TextField
          label="Título do pedido"
          placeholder="Ex.: microfones para o culto jovem"
          value={dados.titulo}
          onChange={campo('titulo')}
          inputProps={{ maxLength: 120 }}
          InputLabelProps={{ required: true }}
        />
        <TextField
          label="Por que precisa"
          placeholder="Conte para que vai servir e se é urgente"
          value={dados.descricao}
          onChange={campo('descricao')}
          inputProps={{ maxLength: 2000 }}
          InputLabelProps={{ required: true }}
          multiline
          minRows={3}
        />

        <Stack gap={1}>
          <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
            Produtos
          </Typography>
          {produtos.map((p, i) => {
            const linkOk = linkValido(p.link);
            return (
              <Stack
                key={p.id}
                gap={1.5}
                sx={{
                  p: 1.5,
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: alpha(palette.secondary.main, 0.04),
                }}
              >
                <Stack direction="row" gap={1.5}>
                  <TextField
                    label="Produto"
                    placeholder="Ex.: microfone sem fio"
                    value={p.nome}
                    onChange={mudarProduto(i, 'nome')}
                    inputProps={{ maxLength: 120 }}
                    InputLabelProps={{ required: true }}
                    sx={{ flex: 1, minWidth: 0 }}
                  />
                  <TextField
                    label="Qtd."
                    value={p.quantidade}
                    onChange={mudarProduto(i, 'quantidade')}
                    error={!quantidadeValida(p.quantidade)}
                    inputProps={{ inputMode: 'numeric', maxLength: 3 }}
                    InputLabelProps={{ required: true }}
                    sx={{ width: 88, flex: 'none' }}
                  />
                  {produtos.length > 1 && (
                    <IconButton
                      aria-label={`Tirar ${p.nome || 'este produto'}`}
                      onClick={() =>
                        setProdutos((atual) => atual.filter((_, j) => j !== i))
                      }
                      sx={{
                        flex: 'none',
                        // na linha do campo, que tem o rótulo em cima
                        alignSelf: 'flex-end',
                        width: { xs: 44, lg: 40 },
                        height: { xs: 44, lg: 40 },
                        ml: -0.5,
                      }}
                    >
                      <DeleteOutline sx={{ fontSize: 20 }} />
                    </IconButton>
                  )}
                </Stack>
                <TextField
                  label="Link do produto (opcional)"
                  placeholder="https://"
                  value={p.link}
                  onChange={mudarProduto(i, 'link')}
                  error={!linkOk}
                  helperText={
                    linkOk
                      ? ''
                      : 'O link precisa começar com http:// ou https://'
                  }
                  inputProps={{ maxLength: 500, inputMode: 'url' }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LinkIcon
                          sx={{ fontSize: 18, color: 'text.secondary' }}
                        />
                      </InputAdornment>
                    ),
                  }}
                />
              </Stack>
            );
          })}
          {produtos.length < MAX_PRODUTOS && (
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => setProdutos((atual) => [...atual, novoProduto()])}
              sx={{ alignSelf: 'flex-start' }}
            >
              Adicionar produto
            </Button>
          )}
        </Stack>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalNovaSolicitacao };
