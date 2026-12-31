import { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import {
  ChevronRight,
  ReceiptLong,
  UploadFile,
  WhatsApp,
} from '@mui/icons-material';
import { getStoredUser } from '../../../../auth/session';
import {
  formatCurrency,
  formatNameCase,
  limitToTwoNames,
} from '../../../../utils';
import { linkDoWhatsApp } from '../../../oportunidades/formulario';
import { PixCheckout } from '../../api/pixCheckout';
import { primeiroNome } from '../../utils';
import { BotaoEnviando } from '../botaoEnviando';

/** O verde do WhatsApp, o mesmo do botão do grupo na página do evento */
const VERDE_DO_WHATSAPP = '#25D366';

interface CaixaProps {
  titulo: string;
  texto: string;
  children?: ReactNode;
}

const Caixa = ({ titulo, texto, children }: CaixaProps) => (
  <Box
    component="section"
    sx={{
      display: 'grid',
      gap: 1.5,
      p: 2,
      borderRadius: '13px',
      border: '1px solid',
      borderColor: (theme) =>
        `color-mix(in srgb, ${theme.palette.success.main} 42%, ${theme.palette.background.paper})`,
      backgroundColor: (theme) =>
        `color-mix(in srgb, ${theme.palette.success.main} 8%, ${theme.palette.background.paper})`,
    }}
  >
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <ReceiptLong sx={{ fontSize: 28, color: 'success.main' }} />
      <Box>
        <Typography
          component="h2"
          sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.35 }}
        >
          {titulo}
        </Typography>
        <Typography
          sx={{ fontSize: 14, lineHeight: 1.42, color: 'text.secondary' }}
        >
          {texto}
        </Typography>
      </Box>
    </Box>
    {children}
  </Box>
);

interface AnexarComprovanteProps {
  enviando: boolean;
  onAnexar: (arquivo: File) => void;
}

/**
 * Inscrição só com pagamento: aqui o comprovante não vai por WhatsApp, é
 * anexado — e é ele que conclui a inscrição. Imagem ou PDF, até 10 MB.
 */
function AnexarComprovante({ enviando, onAnexar }: AnexarComprovanteProps) {
  return (
    <Caixa
      titulo="Já pagou? Anexe o comprovante"
      texto="A inscrição é confirmada quando você envia o comprovante, e a organização confere o pagamento depois."
    >
      {/* `label` com o input dentro: abrir o seletor é o próprio clique, que o
          iPhone exige */}
      <BotaoEnviando
        component="label"
        color="success"
        enviando={enviando}
        startIcon={enviando ? undefined : <UploadFile />}
        sx={{
          '--cheio': (theme) => theme.palette.success.main,
          '--sobreCheio': (theme) => theme.palette.success.contrastText,
          justifySelf: { sm: 'start' },
          minWidth: { sm: 230 },
          minHeight: { xs: 44, lg: 40 },
        }}
      >
        Anexar comprovante
        <input
          hidden
          type="file"
          accept="image/*,application/pdf"
          onChange={(evento) => {
            const arquivo = evento.target.files?.[0];
            evento.target.value = '';
            if (arquivo) onAnexar(arquivo);
          }}
        />
      </BotaoEnviando>
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        Imagem ou PDF, até 10 MB.
      </Typography>
    </Caixa>
  );
}

/**
 * Pix estático: ninguém fica sabendo do pagamento sozinho, então o inscrito
 * manda o comprovante a um tesoureiro(a) do evento (ou admin, sem tesoureiro).
 * Link comum (`href`), e não `window.open`: abre o WhatsApp também no iPhone.
 * Sem ninguém com celular, fica o aviso em texto.
 */
function EnviarComprovante({
  pix: { comprovantePara = [], amountCents, eventName },
}: {
  pix: PixCheckout;
}) {
  const contatos = comprovantePara.flatMap(({ nome, celular }) => {
    const link = linkDoWhatsApp(celular);
    // o cadastro vem em CAIXA ALTA e com o nome inteiro: no botão, dois nomes
    const curto = formatNameCase(limitToTwoNames(nome), 'capitalize');
    return link ? [{ nome: curto, link }] : [];
  });

  // Quem recebe confere pelo extrato: o valor, o evento e de quem é o
  // pagamento já vão escritos, para a pessoa só anexar o comprovante
  const quemPagou = formatNameCase(
    limitToTwoNames(getStoredUser()?.fullName ?? ''),
    'capitalize'
  );
  const mensagem = (contato: string) =>
    [
      `Olá, ${primeiroNome(contato)}! Segue o comprovante do Pix`,
      amountCents ? ` de ${formatCurrency(amountCents / 100)}` : '',
      ` do evento ${eventName}`,
      // em nome do inscrito, e não "meu": às vezes quem paga é outra pessoa
      quemPagou ? `, em nome de ${quemPagou}.` : '.',
    ].join('');

  const styles = {
    contato: {
      display: 'grid',
      gridTemplateColumns: '36px minmax(0, 1fr) 20px',
      gap: 1.5,
      minHeight: 56,
      px: 1.25,
      py: 1,
      borderRadius: '11px',
      border: '1px solid',
      borderColor: 'border',
      backgroundColor: 'background.paper',
      textAlign: 'left',
      fontSize: 16,
      fontWeight: 600,
      lineHeight: 1.25,
      overflowWrap: 'anywhere',
      transition: 'translate .2s, border-color .2s',
      '&:hover': { translate: '0 -2px', borderColor: VERDE_DO_WHATSAPP },
      '&.Mui-focusVisible': {
        outline: `2px solid ${VERDE_DO_WHATSAPP}`,
        outlineOffset: 2,
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    selo: {
      display: 'grid',
      placeItems: 'center',
      width: 36,
      height: 36,
      borderRadius: '50%',
      color: '#fff',
      backgroundColor: VERDE_DO_WHATSAPP,
    },
  };

  return (
    <Caixa
      titulo="Já pagou? Envie o comprovante"
      texto={
        contatos.length
          ? 'É com ele que a organização confirma o seu pagamento. Envie para o nosso financeiro:'
          : 'Envie para a administração do evento. É com ele que a organização confirma o seu pagamento.'
      }
    >
      {contatos.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              sm: 'repeat(auto-fit, minmax(214px, 1fr))',
            },
            gap: 1.25,
          }}
        >
          {contatos.map(({ nome, link }) => (
            <ButtonBase
              key={link}
              component="a"
              href={`${link}?text=${encodeURIComponent(mensagem(nome))}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Enviar o comprovante para ${nome} pelo WhatsApp`}
              sx={styles.contato}
            >
              <Box sx={styles.selo}>
                <WhatsApp sx={{ fontSize: 22 }} />
              </Box>
              {nome}
              <ChevronRight sx={{ fontSize: 20, color: 'text.secondary' }} />
            </ButtonBase>
          ))}
        </Box>
      )}
    </Caixa>
  );
}

export { AnexarComprovante, EnviarComprovante };
