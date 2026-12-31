import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  FormControlLabel,
  IconButton,
  Typography,
} from '@mui/material';
import { Check, Close, VerticalAlignBottom } from '@mui/icons-material';
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactQuillViewer from '../../../components/reactQuill';
import { BotaoEnviando } from './botaoEnviando';

interface EventTermsDialogProps {
  open: boolean;
  /** o termo do evento, em HTML */
  term: string;
  eventName?: string;
  /** a inscrição já está sendo enviada */
  loading?: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

/**
 * O termo do evento, antes de a inscrição sair.
 *
 * É a última parada do fluxo: quem chegou aqui já escolheu grupo e regra, e o
 * que falta é ler e concordar. Por isso o texto ocupa o diálogo inteiro e o
 * aceite fica preso no rodapé, onde não precisa ser caçado.
 *
 * O aceite só liga depois que a rolagem chega ao fim do termo — marcar sem ter
 * passado pelo texto inteiro não deveria ser possível. Termo curto, que cabe na
 * tela sem rolagem, já nasce liberado: não há fim a alcançar.
 *
 * Fechar cancela e devolve para o formulário: a inscrição ainda não foi
 * enviada, nada se perde.
 */
function EventTermsDialog({
  open,
  term,
  eventName,
  loading = false,
  onAccept,
  onCancel,
}: EventTermsDialogProps) {
  const [aceito, setAceito] = useState(false);
  const [leuAteOFim, setLeuAteOFim] = useState(false);
  const caixaDoTermo = useRef<HTMLDivElement | null>(null);
  /** os mesmos valores do estado, para a medição não depender de render */
  const liberado = useRef(false);
  const alturaLida = useRef(0);
  const observador = useRef<ResizeObserver | null>(null);

  const conferirRolagem = useCallback(() => {
    const caixa = caixaDoTermo.current;
    if (!caixa) return;

    // a folga é para alturas fracionárias e zoom do navegador: sem ela a conta
    // não fecha exata no fim e o aceite nunca libera
    const chegouAoFim =
      caixa.scrollTop + caixa.clientHeight >= caixa.scrollHeight - 8;

    if (chegouAoFim) {
      liberado.current = true;
      alturaLida.current = caixa.scrollHeight;
      setLeuAteOFim(true);
      return;
    }

    // rolar de volta para reler não tranca de novo — o que tranca é texto novo
    // aparecendo embaixo depois da leitura, como uma imagem que só terminou de
    // carregar agora e empurrou o fim para baixo
    if (liberado.current && caixa.scrollHeight > alturaLida.current + 8) {
      liberado.current = false;
      setLeuAteOFim(false);
      setAceito(false);
    }
  }, []);

  /**
   * Ref de função, e não um efeito lendo `ref.current`.
   *
   * O efeito rodava antes de o nó existir e desistia no `if (!caixa) return`:
   * ficava sem observador e sem medição inicial. Com rolagem ninguém percebia,
   * porque o `onScroll` media por ele — mas termo curto não gera rolagem
   * nenhuma, e o aceite ficava travado para sempre. Aqui a medição acontece no
   * instante em que o nó entra no DOM, que é o único momento em que dá para
   * ter certeza de que ele existe.
   *
   * A altura ainda vai mudar depois (imagem que carrega, fonte que troca,
   * janela que gira), e é o observador que refaz a conta — ele entrega uma
   * primeira medição por conta própria assim que começa a observar, já com o
   * layout pronto.
   */
  const montarCaixa = useCallback(
    (no: HTMLDivElement | null) => {
      observador.current?.disconnect();
      observador.current = null;
      caixaDoTermo.current = no;

      if (!no) return;

      const observando = new ResizeObserver(conferirRolagem);
      observando.observe(no);
      Array.from(no.children).forEach((filho) => observando.observe(filho));
      observador.current = observando;

      conferirRolagem();
    },
    [conferirRolagem]
  );

  // reabrir depois de cancelar não pode trazer o aceite anterior marcado
  useEffect(() => {
    if (open) return;

    setAceito(false);
    setLeuAteOFim(false);
    liberado.current = false;
    alturaLida.current = 0;
  }, [open]);

  useEffect(() => () => observador.current?.disconnect(), []);

  return (
    <Dialog
      open={open}
      onClose={() => !loading && onCancel()}
      fullWidth
      maxWidth={false}
      aria-labelledby="titulo-termo-do-evento"
      PaperProps={{ sx: { maxWidth: 640 } }}
    >
      <Box
        component="header"
        sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          pl: { xs: 2, sm: 2.5 },
          pr: 1.5,
          py: 1.25,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            id="titulo-termo-do-evento"
            component="h2"
            sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}
          >
            Termos da inscrição
          </Typography>
          {eventName && (
            <Typography noWrap sx={{ fontSize: 14, color: 'text.secondary' }}>
              {eventName}
            </Typography>
          )}
        </Box>
        <IconButton
          aria-label="Fechar"
          onClick={onCancel}
          disabled={loading}
          sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
        >
          <Close sx={{ fontSize: 22 }} />
        </IconButton>
      </Box>

      <DialogContent
        dividers
        ref={montarCaixa}
        onScroll={conferirRolagem}
        tabIndex={0}
        sx={{
          px: { xs: 2, sm: 2.5 },
          overscrollBehavior: 'contain',
          '& .ql-container': { fontFamily: 'inherit' },
          '& .ql-editor': {
            p: 0,
            fontSize: 16,
            lineHeight: 1.6,
          },
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: -2,
          },
        }}
      >
        <ReactQuillViewer value={term} />
      </DialogContent>

      <Box
        component="footer"
        sx={{ flexShrink: 0, px: { xs: 2, sm: 2.5 }, pt: 1.5, pb: 2 }}
      >
        {/*
          Sempre no layout: tirar a linha mudava a altura do rodapé no exato
          momento em que o aceite libera, e a caixa do termo crescia junto — no
          iPhone, no meio da rolagem.
        */}
        <Box
          role="status"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            minHeight: 20,
            fontSize: 14,
            fontWeight: 500,
            lineHeight: 1.35,
            color: leuAteOFim ? 'success.main' : 'warning.main',
            '& svg': {
              fontSize: 19,
              '@keyframes descer': { '50%': { translate: '0 4px' } },
              '@media (prefers-reduced-motion: no-preference)': {
                animation: leuAteOFim ? 'none' : 'descer 1.4s infinite',
              },
            },
          }}
        >
          {leuAteOFim ? <Check /> : <VerticalAlignBottom />}
          {leuAteOFim
            ? 'Você chegou ao fim do termo.'
            : 'Role o termo até o fim para liberar o aceite.'}
        </Box>
        <FormControlLabel
          sx={{ mt: 0.75, mb: 1, ml: -1.25, mr: 0, minHeight: 44 }}
          control={
            <Checkbox
              checked={aceito}
              disabled={loading || !leuAteOFim}
              onChange={(e) => setAceito(e.target.checked)}
            />
          }
          label="Li e aceito todos os termos"
        />
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 1.25,
            '& button': {
              flex: { xs: 1, sm: 'none' },
              minHeight: { xs: 44, lg: 40 },
              px: { xs: 1, sm: 2 },
              whiteSpace: 'nowrap',
            },
          }}
        >
          <Button variant="outlined" onClick={onCancel} disabled={loading}>
            Cancelar
          </Button>
          <BotaoEnviando
            onClick={onAccept}
            disabled={!aceito}
            enviando={loading}
          >
            Confirmar inscrição
          </BotaoEnviando>
        </Box>
      </Box>
    </Dialog>
  );
}

export { EventTermsDialog };
