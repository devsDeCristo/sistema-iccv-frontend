import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  IconButton,
  Stack,
  Theme,
  Typography,
} from '@mui/material';
import {
  CheckRounded,
  Close,
  CloseRounded,
  OpenInNew,
} from '@mui/icons-material';

import { useCancelarSolicitacao } from '../api';
import { PODE_CANCELAR, RESPONDIDA } from '../constants';
import { MinhaSolicitacao, ProdutoDaSolicitacao } from '../types';
import {
  CabecalhoDaFolha,
  Campo,
  CampoDoMinisterio,
  Rotulo,
} from './folhaDoPedido';

/** Só anima para quem não pediu menos movimento */
const animar = (animation: string) => ({
  '@media (prefers-reduced-motion: no-preference)': { animation },
});

/** O papel com o picote no pé: os meios-furos de onde os cards da lista saíram */
const FUROS =
  'linear-gradient(#000 0 0) 0 0 / 100% calc(100% - 12px) no-repeat, radial-gradient(circle at 7px 100%, transparent 5px, #000 5.6px) 0 100% / 14px 12px repeat-x';
const folhaSx = {
  border: '1px solid',
  borderBottom: 0,
  borderColor: 'divider',
  borderRadius: '4px 4px 0 0',
  // no escuro, um tom acima da prancheta, para as folhas não sumirem nela
  backgroundColor: ({ palette }: Theme) =>
    palette.mode === 'dark'
      ? `color-mix(in srgb, ${palette.background.paper} 88%, #fff)`
      : '#fff',
  mask: FUROS,
  WebkitMask: FUROS,
};

/** Um produto na lista de conferência: ☑ aceito, ☒ não aceito, ☐ sem resultado */
function ItemDaLista({
  produto: p,
  ordem,
}: {
  produto: ProdutoDaSolicitacao;
  ordem: number;
}) {
  const aceito = p.accepted === true;
  const recusado = p.accepted === false;
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minHeight: { xs: 44, lg: 36 },
        borderBottom: '1px dashed',
        borderColor: 'border',
        color: recusado ? 'text.secondary' : undefined,
      }}
    >
      <Box
        role="img"
        aria-label={
          aceito ? 'Aceito' : recusado ? 'Não aceito' : 'Sem resultado ainda'
        }
        sx={{
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          width: 18,
          height: 18,
          border: '2px solid',
          borderColor: aceito ? 'success.main' : 'text.secondary',
          borderRadius: 1,
          color: aceito ? 'success.main' : 'text.secondary',
          '& svg': {
            fontSize: 16,
            '@keyframes riscar': { from: { opacity: 0, scale: '.3' } },
            ...animar(
              `riscar .35s ${500 + ordem * 90}ms cubic-bezier(.3, 1.6, .5, 1) backwards`
            ),
          },
        }}
      >
        {aceito && <CheckRounded />}
        {recusado && <CloseRounded />}
      </Box>
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          gap: 1,
          minWidth: 0,
          fontSize: 14,
          overflowWrap: 'anywhere',
          textDecoration: recusado ? 'line-through' : 'none',
        }}
      >
        <Box
          component="b"
          sx={{
            flex: 'none',
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {p.quantity}×
        </Box>
        {p.name}
      </Box>
      {p.link && (
        <IconButton
          component="a"
          href={p.link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ver ${p.name} na loja`}
          sx={{
            flex: 'none',
            width: { xs: 44, lg: 32 },
            height: { xs: 44, lg: 32 },
            color: 'primary.main',
          }}
        >
          <OpenInNew sx={{ fontSize: 18 }} />
        </IconButton>
      )}
    </Box>
  );
}

/** O prendedor de metal no alto da prancheta, com a alavanca e os rebites */
function Prendedor() {
  return (
    <Box
      aria-hidden
      sx={(theme) => {
        const metal = theme.palette.mode === 'dark' ? '#79728A' : '#A9A3B0';
        const rebite = (onde: string) =>
          `radial-gradient(circle at ${onde} 50%, #4B4457 4px, transparent 4.6px)`;
        return {
          position: 'absolute',
          zIndex: 3,
          top: 8,
          left: '50%',
          width: 140,
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
          '&::before': {
            content: '""',
            display: 'block',
            width: 68,
            height: 24,
            mx: 'auto',
            mb: '-8px',
            border: `5px solid ${metal}`,
            borderBottom: 0,
            borderRadius: '16px 16px 0 0',
          },
          '&::after': {
            content: '""',
            display: 'block',
            height: 32,
            borderRadius: '8px 8px 16px 16px',
            background: `${rebite('20px')}, ${rebite('calc(100% - 20px)')}, linear-gradient(color-mix(in srgb, ${metal} 80%, #fff), ${metal} 60%, color-mix(in srgb, ${metal} 84%, #000))`,
            boxShadow: '0 3px 6px rgba(0, 0, 0, .3)',
          },
        };
      }}
    />
  );
}

/** A pasta atrás da prancheta, inclinada. No celular não cabe ao lado e some */
function PastaDeTras() {
  return (
    <Box
      aria-hidden
      sx={(theme) => ({
        position: 'absolute',
        inset: '28px 0 0',
        display: { xs: 'none', sm: 'flex' },
        alignItems: 'center',
        justifyContent: 'flex-end',
        pr: 1.5,
        overflow: 'hidden',
        borderRadius: '20px',
        backgroundColor: `color-mix(in srgb, #C82A74 ${theme.palette.mode === 'dark' ? 55 : 70}%, #000)`,
        boxShadow: '0 24px 50px rgba(0, 0, 0, .45)',
        transformOrigin: '50% 0',
        transform: 'translateX(18%) rotate(6deg)',
        writingMode: 'vertical-rl',
        // o nome é desenho, não leitura: a régua de letras não vale para ele
        fontSize: 56,
        lineHeight: 1,
        fontWeight: 800,
        letterSpacing: '.04em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        color: 'rgba(0, 0, 0, .24)',
        '& > span': { mx: 'auto', mr: 0 },
      })}
    >
      <span>Solicitação</span>
    </Box>
  );
}

/**
 * A solicitação inteira, para quem pediu, como a folha de um pedido presa numa
 * prancheta. Só leitura, sem o que cada lado marcou: isso é trâmite de dentro.
 *
 * Antes de o pastor ou a tesouraria decidir, quem pediu pode desistir, com a
 * confirmação no pé da folha. A janela segue aberta, e o carimbo vira
 * "Cancelado".
 */
function ModalDaMinhaSolicitacao({
  solicitacao: s,
  onClose,
}: {
  /** a solicitação aberta; `null` fecha a janela */
  solicitacao: MinhaSolicitacao | null;
  onClose: () => void;
}) {
  const cancelar = useCancelarSolicitacao();
  const [confirmando, setConfirmando] = useState(false);
  // outra solicitação aberta começa sem a confirmação
  useEffect(() => setConfirmando(false), [s?.id]);

  return (
    <Dialog
      open={!!s}
      onClose={cancelar.isLoading ? undefined : onClose}
      maxWidth={false}
      aria-label={s ? `Solicitação: ${s.title}` : undefined}
      // a pasta de trás passa da caixa: sem rolagem de lado
      sx={{ '& .MuiDialog-container': { overflow: 'hidden' } }}
      PaperProps={{
        sx: {
          // o Dialog é só o lugar: quem aparece é a prancheta
          left: { sm: '-5%' },
          width: 'min(460px, calc(100% - 32px))',
          '&&': { maxWidth: 'none' },
          maxHeight: '90dvh',
          m: 0,
          overflow: 'visible',
          background: 'none',
          boxShadow: 'none',
          border: 0,
          '@keyframes pousarPrancheta': {
            from: { opacity: 0, transform: 'translateY(14px)' },
          },
          ...animar('pousarPrancheta .45s cubic-bezier(.22, 1, .36, 1) both'),
        },
      }}
    >
      {s && (
        <>
          <PastaDeTras />
          <Box
            sx={(theme) => ({
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              px: { xs: 1.25, sm: 1.75 },
              pt: '42px',
              borderRadius: '20px',
              backgroundColor: 'background.paper',
              boxShadow:
                theme.palette.mode === 'dark'
                  ? `0 0 0 1px ${theme.palette.divider}, 0 28px 60px rgba(0, 0, 0, .6)`
                  : '0 28px 60px rgba(0, 0, 0, .45)',
            })}
          >
            <Prendedor />

            {/* a folha de baixo, um pouco torta, dá o volume do bloco */}
            <Box
              aria-hidden
              sx={{
                ...folhaSx,
                position: 'absolute',
                inset: '50px 16px 36px 20px',
                transform: 'rotate(-1.5deg)',
                transformOrigin: '50% 0',
                '@keyframes assentarFolhaDeBaixo': {
                  from: { transform: 'perspective(1000px) rotateX(12deg)' },
                },
                ...animar(
                  'assentarFolhaDeBaixo .75s cubic-bezier(.34, 1.3, .64, 1) backwards'
                ),
              }}
            />

            {/* a sombra fica fora do recorte, para contornar os furos */}
            <Box
              sx={{
                position: 'relative',
                zIndex: 2,
                display: 'flex',
                minHeight: 0,
                filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, .24))',
                // presa no alto pelo prendedor: só a ponta de baixo se mexe
                transformOrigin: '50% 0',
                '@keyframes cairFolha': {
                  from: {
                    transform:
                      'perspective(1000px) rotateX(16deg) rotate(1.5deg)',
                  },
                },
                ...animar(
                  'cairFolha .9s cubic-bezier(.34, 1.35, .64, 1) backwards'
                ),
                '& .carimbo': animar(
                  'baterCarimbo .34s .55s cubic-bezier(.3, 1.4, .5, 1) backwards'
                ),
              }}
            >
              <Box
                component="article"
                sx={{
                  ...folhaSx,
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  minWidth: 0,
                  minHeight: 0,
                  pb: 1.5,
                }}
              >
                <IconButton
                  onClick={onClose}
                  aria-label="Fechar"
                  sx={{
                    position: 'absolute',
                    zIndex: 2,
                    top: 4,
                    right: 4,
                    width: { xs: 44, lg: 36 },
                    height: { xs: 44, lg: 36 },
                    color: 'text.secondary',
                  }}
                >
                  <Close sx={{ fontSize: 20 }} />
                </IconButton>

                <Box sx={{ flex: 'none', mx: 2.5, pt: 5.5 }}>
                  <CabecalhoDaFolha nome="Solicitação" s={s} />
                </Box>

                <Stack
                  gap={2}
                  sx={{
                    minHeight: 0,
                    overflow: 'hidden auto',
                    overscrollBehavior: 'contain',
                    px: 2.5,
                    py: 2,
                  }}
                >
                  <Typography
                    component="h2"
                    sx={{
                      fontSize: 20,
                      fontWeight: 700,
                      lineHeight: 1.25,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {s.title}
                  </Typography>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: '12px 16px',
                      '& > :last-child': { gridColumn: '1 / -1' },
                    }}
                  >
                    <CampoDoMinisterio s={s} />
                    <Campo rotulo="Pedido em">
                      {new Date(s.createdAt).toLocaleDateString('pt-BR')}
                    </Campo>
                    <Campo rotulo="Para a igreja">{s.church.name}</Campo>
                  </Box>

                  <Box>
                    <Rotulo>Por que precisa</Rotulo>
                    <Typography
                      sx={{
                        mt: 0.5,
                        fontSize: 14,
                        lineHeight: 1.5,
                        whiteSpace: 'pre-line',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {s.description}
                    </Typography>
                  </Box>

                  <Box>
                    <Rotulo>
                      Produtos{' '}
                      <Box component="span" sx={{ fontWeight: 400 }}>
                        {s.status === 'CANCELED'
                          ? '· cancelada antes da decisão'
                          : RESPONDIDA[s.status]
                            ? '· o ✓ é o que a igreja aceitou'
                            : '· o resultado sai quando a igreja decidir'}
                      </Box>
                    </Rotulo>
                    <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0 }}>
                      {s.items.map((p, i) => (
                        <ItemDaLista key={p.id} produto={p} ordem={i} />
                      ))}
                    </Box>
                  </Box>

                  <Box>
                    <Rotulo>Resposta da igreja</Rotulo>
                    <Typography
                      sx={(theme) => ({
                        minHeight: 72,
                        mt: 0.5,
                        fontSize: 14,
                        lineHeight: '24px',
                        whiteSpace: 'pre-line',
                        overflowWrap: 'anywhere',
                        // o papel pautado: uma linha a cada entrelinha
                        background: `repeating-linear-gradient(transparent 0 23px, ${theme.palette.divider} 23px 24px)`,
                        ...(!s.response && {
                          color: 'text.secondary',
                          fontStyle: 'italic',
                        }),
                      })}
                    >
                      {s.response ?? 'Ainda sem resposta'}
                    </Typography>
                  </Box>
                </Stack>

                {PODE_CANCELAR.includes(s.status) && (
                  <Stack
                    direction="row"
                    flexWrap="wrap"
                    alignItems="center"
                    justifyContent="flex-end"
                    gap={1}
                    sx={{
                      flex: 'none',
                      mx: 2.5,
                      pt: 1,
                      pb: 1.5,
                      borderTop: '1px dashed',
                      borderColor: 'border',
                    }}
                  >
                    {confirmando ? (
                      <>
                        <Typography
                          role="alert"
                          sx={{ flex: '1 1 160px', fontSize: 14 }}
                        >
                          Desistir deste pedido? A igreja deixa de analisá-lo.
                        </Typography>
                        <Button
                          disabled={cancelar.isLoading}
                          onClick={() => setConfirmando(false)}
                        >
                          Voltar
                        </Button>
                        <Button
                          variant="contained"
                          color="error"
                          disabled={cancelar.isLoading}
                          onClick={() =>
                            cancelar.mutate(s.id, {
                              onSettled: () => setConfirmando(false),
                            })
                          }
                        >
                          {cancelar.isLoading ? 'Cancelando…' : 'Sim, cancelar'}
                        </Button>
                      </>
                    ) : (
                      <Button
                        color="error"
                        onClick={() => setConfirmando(true)}
                      >
                        Cancelar solicitação
                      </Button>
                    )}
                  </Stack>
                )}
              </Box>
            </Box>

            {/* o nome gravado na borda de baixo da prancheta */}
            <Typography
              aria-hidden
              sx={{
                flex: 'none',
                py: 1.5,
                pl: '.4em',
                textAlign: 'center',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '.4em',
                textTransform: 'uppercase',
                color: 'text.secondary',
              }}
            >
              Solicitações
            </Typography>
          </Box>
        </>
      )}
    </Dialog>
  );
}

export { ModalDaMinhaSolicitacao };
