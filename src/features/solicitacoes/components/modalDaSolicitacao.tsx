import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useTheme,
} from '@mui/material';
import {
  AccountBalanceWalletOutlined,
  Check,
  Church,
  Close,
  Schedule,
} from '@mui/icons-material';

import CustomChip from '../../../components/customChip';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { UserAvatar } from '../../../components/userAvatar';
import { formatPhoneNumber } from '../../../utils';
import { useDecidir, useMudarStatus } from '../api';
import {
  aguardaVoce,
  corDoStatus,
  ICONE_DO_STATUS,
  RESPONDIDA,
  ROTULO_DO_STATUS,
} from '../constants';
import { iconeDoMinisterio, nomeDoMinisterio } from '../ministerios';
import {
  PapelNasSolicitacoes,
  SolicitacaoDaIgreja,
  StatusDaSolicitacao,
} from '../types';
import { Carimbo } from './folhaDoPedido';
import { ListaDeProdutos } from './listaDeProdutos';

const data = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

/** As situações que se põem à mão, antes de qualquer decisão */
const ANTES_DA_DECISAO = ['REQUESTED', 'IN_REVIEW'] as const;
type SituacaoAMao = (typeof ANTES_DA_DECISAO)[number];
const aMao = (status: StatusDaSolicitacao): status is SituacaoAMao =>
  (ANTES_DA_DECISAO as readonly string[]).includes(status);

/** Uma das duas confirmações: "Pastor · Aprovou", quem e quando */
function Confirmacao({
  rotulo,
  Icone,
  decisao,
  quem,
  quando,
}: {
  rotulo: string;
  Icone: typeof Church;
  decisao: boolean | null;
  quem: string | undefined;
  quando: string | null;
}) {
  const { palette } = useTheme();
  const cor =
    decisao === null
      ? palette.text.secondary
      : decisao
        ? palette.chips.success
        : palette.chips.canceled;
  const Sinal = decisao === null ? Schedule : decisao ? Check : Close;

  return (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 56,
        px: 1.5,
        py: 1,
        borderRadius: '10px',
        border: '1px solid',
        ...(decisao === null
          ? { borderStyle: 'dashed', borderColor: 'border' }
          : {
              borderColor: alpha(cor, 0.42),
              backgroundColor: alpha(cor, 0.08),
            }),
      }}
    >
      <Box
        sx={{
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          width: 32,
          height: 32,
          borderRadius: '9px',
          color: cor,
          backgroundColor: alpha(cor, 0.14),
          '& svg': { fontSize: 20 },
        }}
      >
        <Icone />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}>
          {rotulo} ·{' '}
          {decisao === null ? 'Aguardando' : decisao ? 'Aprovou' : 'Recusou'}
        </Typography>
        <Typography
          sx={{ fontSize: 12, lineHeight: 1.4, color: 'text.secondary' }}
        >
          {decisao === null
            ? 'Ainda não decidiu'
            : `${quem ?? 'Conta excluída'}${quando ? `, ${data(quando)}` : ''}`}
        </Typography>
      </Box>
      <Sinal aria-hidden sx={{ flex: 'none', fontSize: 20, color: cor }} />
    </Stack>
  );
}

const tituloSx = { fontSize: 14, fontWeight: 600 };

interface Props {
  churchId: string;
  /** a solicitação aberta; `null` fecha a janela */
  solicitacao: SolicitacaoDaIgreja | null;
  /** como quem está logado decide nesta igreja; buscado pela página */
  papel: PapelNasSolicitacoes | undefined;
  onClose: () => void;
}

/**
 * A solicitação inteira, para quem está no painel: no topo, quem pediu (e como
 * falar com ela), o ministério, a situação e a data; depois o pedido sem corte
 * e os produtos; as duas confirmações; e embaixo a situação e a resposta.
 *
 * Aprovar pede o pastor (líder espiritual da igreja) e uma tesouraria, em
 * qualquer ordem; recusar basta um. Quem é um dos dois e ainda não decidiu
 * marca os produtos que aprova — vindo depois do outro, a lista já abre com o
 * que o outro aprovou e mostra, em cada produto, o que ele liberou ou recusou
 * — e escolhe Aprovar ou Recusar. Entra só o que os dois aprovaram.
 *
 * Na igreja sem o módulo Tesouraria e sem ninguém na tesouraria
 * (`papel.exigeTesouraria` falso), só o pastor decide, e a decisão dele fecha
 * a solicitação: a tesouraria some da janela.
 *
 * Recusar pede o motivo na resposta: é o que quem pediu lê.
 *
 * Os demais (o admin, dev e super admin) acompanham: põem em análise antes de
 * qualquer decisão e escrevem a resposta ao membro (Salvar). Recusar encerra a
 * solicitação para todos, então pede confirmação ali mesmo.
 */
function ModalDaSolicitacao({
  churchId,
  solicitacao: s,
  papel,
  onClose,
}: Props) {
  const theme = useTheme();
  const { error, secondary } = theme.palette;
  const [status, setStatus] = useState<StatusDaSolicitacao>('REQUESTED');
  const [resposta, setResposta] = useState('');
  const [aceitos, setAceitos] = useState<Set<string>>(new Set());
  const [confirmandoRecusa, setConfirmandoRecusa] = useState(false);
  const mudar = useMudarStatus();
  const decidir = useDecidir();
  const lado = papel?.lado ?? null;
  // sem a tesouraria no trâmite, o pastor decide sozinho
  const comTesouraria = papel?.exigeTesouraria ?? true;
  const campoDaResposta = useRef<HTMLTextAreaElement>(null);

  const outra = !comTesouraria
    ? undefined
    : lado === 'PASTOR'
      ? s?.treasuryDecision
      : lado === 'TESOURARIA'
        ? s?.pastorDecision
        : undefined;
  const possoDecidir = !!s && aguardaVoce(s, lado);
  const doOutro = (p: SolicitacaoDaIgreja['items'][number]) =>
    lado === 'PASTOR' ? p.treasuryAccepted : p.pastorAccepted;
  // o outro lado já aprovou: o que ele recusou não entra (só o que os dois
  // aprovam), então nem dá para marcar
  const bloqueados = new Set(
    outra === true && s
      ? s.items.filter((p) => doOutro(p) === false).map((p) => p.id)
      : []
  );
  const semMotivo = !resposta.trim();

  // abre com a situação e a resposta que já estavam; quem vai decidir começa
  // com o que o outro lado aprovou (ou com tudo, se é o primeiro). Roda ao
  // abrir outra solicitação ou quando esta mudou no banco (`updatedAt`) — não
  // a cada refetch da lista, que traz um objeto novo e apagaria o que a
  // pessoa está digitando.
  useEffect(() => {
    if (!s) return;
    setStatus(s.status);
    setResposta(s.response ?? '');
    setConfirmandoRecusa(false);
    setAceitos(
      new Set(
        s.items
          .filter((p) => (outra === true ? doOutro(p) === true : true))
          .map((p) => p.id)
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.id, s?.updatedAt, lado, outra]);

  const total = s?.items.length ?? 0;

  const alternar = (id: string) => {
    const novo = new Set(aceitos);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    setAceitos(novo);
  };

  const salvar = () =>
    s &&
    mudar.mutate(
      {
        churchId,
        id: s.id,
        ...(aMao(status) && status !== s.status && { status }),
        resposta,
      },
      { onSuccess: onClose }
    );

  const enviarDecisao = (aprova: boolean) =>
    s &&
    decidir.mutate(
      {
        churchId,
        id: s.id,
        aprova,
        ...(aprova && { produtosAceitos: [...aceitos] }),
        resposta,
      },
      { onSuccess: onClose }
    );

  const ocupado = mudar.isLoading || decidir.isLoading;
  const mudou = !!s && (status !== s.status || resposta !== (s.response ?? ''));
  const rotuloDoLado = lado === 'PASTOR' ? 'pastor' : 'tesouraria';

  return (
    <ResponsiveModal
      open={!!s}
      onClose={onClose}
      disableClose={ocupado}
      maxWidth="sm"
      fullWidth
      title="Solicitação"
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={ocupado}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant={possoDecidir ? 'outlined' : 'contained'}
            disabled={ocupado || !mudou}
            onClick={salvar}
          >
            {ocupado ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      {s && (
        <Stack gap={2}>
          {/* quem pediu, para falar com a pessoa antes de decidir */}
          <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
            <UserAvatar
              name={s.requester.fullName}
              photoUrl={s.requester.profilePhotoUrl ?? undefined}
              sx={{ width: 44, height: 44, fontSize: 16 }}
            />
            <Box sx={{ flex: '1 1 120px', minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
                {s.requester.fullName}
              </Typography>
              {s.requester.cellphone && (
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  {formatPhoneNumber(s.requester.cellphone)}
                </Typography>
              )}
            </Box>
            <Carimbo status={s.status} />
          </Stack>

          <Box>
            <Typography
              component="h3"
              sx={{
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.3,
                overflowWrap: 'anywhere',
              }}
            >
              {s.title}
            </Typography>
            <Typography
              sx={{
                mt: 0.5,
                fontSize: 14,
                lineHeight: 1.5,
                color: 'text.secondary',
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
              }}
            >
              {s.description}
            </Typography>
            <Stack
              direction="row"
              flexWrap="wrap"
              alignItems="center"
              gap={1.5}
              sx={{ mt: 1.5 }}
            >
              <CustomChip
                size="small"
                icon={iconeDoMinisterio(s.ministry)}
                label={nomeDoMinisterio(s)}
                customColor={theme.palette.primary.main}
                sx={{ '& .MuiChip-icon': { color: 'inherit', fontSize: 16 } }}
              />
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                Pedido em {data(s.createdAt)}
              </Typography>
            </Stack>
          </Box>

          <Box>
            <Typography component="h4" sx={tituloSx}>
              Produtos
            </Typography>
            <Typography
              sx={{
                mb: 1,
                fontSize: 13,
                lineHeight: 1.4,
                ...(possoDecidir && !aceitos.size
                  ? { color: 'error.main', fontWeight: 600 }
                  : { color: 'text.secondary' }),
              }}
            >
              {possoDecidir
                ? `${aceitos.size} de ${total} aprovados por você · marque os que aprova`
                : s.status === 'CANCELED'
                  ? 'Quem pediu cancelou antes da decisão'
                  : RESPONDIDA[s.status]
                    ? comTesouraria
                      ? 'Entra o que o pastor e a tesouraria aprovaram'
                      : 'Entra o que o pastor aprovou'
                    : comTesouraria
                      ? 'O resultado sai quando os dois decidirem'
                      : 'O resultado sai quando o pastor decidir'}
            </Typography>
            <ListaDeProdutos
              produtos={s.items}
              marcados={
                possoDecidir
                  ? aceitos
                  : new Set(s.items.filter((p) => p.accepted).map((p) => p.id))
              }
              onAlternar={possoDecidir ? alternar : undefined}
              bloqueados={bloqueados}
              // sozinho, o que o pastor marcou já é o resultado (✓/✗)
              etiquetas={
                comTesouraria
                  ? [
                      { rotulo: 'Pastor', de: (p) => p.pastorAccepted },
                      { rotulo: 'Tesouraria', de: (p) => p.treasuryAccepted },
                    ]
                  : undefined
              }
            />
          </Box>

          {/* cancelada, ninguém chegou a decidir: o aviso no lugar dos quadros */}
          {s.status === 'CANCELED' ? (
            <Alert severity="info">
              Quem pediu cancelou esta solicitação antes de o pastor ou a
              tesouraria decidir.
            </Alert>
          ) : (
            <Stack gap={1}>
              <Typography component="h4" sx={tituloSx}>
                Aprovação
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
                <Confirmacao
                  rotulo="Pastor"
                  Icone={Church}
                  decisao={s.pastorDecision}
                  quem={s.pastor?.fullName}
                  quando={s.pastorAt}
                />
                {/* sem a tesouraria no trâmite, só se ela decidiu antes */}
                {(comTesouraria || s.treasuryDecision !== null) && (
                  <Confirmacao
                    rotulo="Tesouraria"
                    Icone={AccountBalanceWalletOutlined}
                    decisao={s.treasuryDecision}
                    quem={s.treasurer?.fullName}
                    quando={s.treasuryAt}
                  />
                )}
              </Stack>
              {papel && !papel.temPastor && !RESPONDIDA[s.status] && (
                <Alert severity="warning">
                  Esta igreja não tem pastor cadastrado: sem ele, nenhuma
                  solicitação é aprovada. Cadastre o líder espiritual em
                  Igrejas.
                </Alert>
              )}
              {papel &&
                papel.exigeTesouraria &&
                !papel.temTesouraria &&
                !RESPONDIDA[s.status] && (
                  <Alert severity="warning">
                    Esta igreja tem o módulo Tesouraria, mas ninguém com o
                    perfil de tesouraria: sem ele, nenhuma solicitação é
                    aprovada. Dê o perfil a alguém em Usuários.
                  </Alert>
                )}
            </Stack>
          )}

          {/* a decisão de quem pode decidir: aprovar os marcados ou recusar */}
          {possoDecidir && (
            <Stack
              gap={1.5}
              sx={{
                px: 2,
                pt: 1.5,
                pb: 2,
                borderRadius: 3,
                border: '1px solid',
                borderColor: alpha(
                  confirmandoRecusa ? error.main : secondary.main,
                  0.34
                ),
                backgroundColor: alpha(
                  confirmandoRecusa ? error.main : secondary.main,
                  0.08
                ),
                '& strong': { fontWeight: 700, color: 'primary.main' },
              }}
            >
              <Typography
                role={confirmandoRecusa ? 'alert' : undefined}
                sx={{ fontSize: 14, lineHeight: 1.45 }}
              >
                {confirmandoRecusa ? (
                  <>
                    {comTesouraria
                      ? `Recusar encerra a solicitação, mesmo que ${
                          lado === 'PASTOR' ? 'a tesouraria' : 'o pastor'
                        } ${outra ? 'já tenha aprovado' : 'aprove depois'}.`
                      : 'Recusar encerra a solicitação.'}{' '}
                    Escreva o motivo na resposta, abaixo.
                  </>
                ) : (
                  <>
                    Sua decisão como <strong>{rotuloDoLado}</strong>
                    {!comTesouraria
                      ? ': ela fecha a solicitação, com os produtos que você aprovar.'
                      : outra
                        ? `: ${lado === 'PASTOR' ? 'a tesouraria' : 'o pastor'} já aprovou, e entra só o que os dois aprovarem.`
                        : `: depois falta ${lado === 'PASTOR' ? 'a tesouraria' : 'o pastor'}.`}
                  </>
                )}
              </Typography>
              <Stack direction="row" justifyContent="flex-end" gap={1}>
                {confirmandoRecusa ? (
                  <>
                    <Button
                      color="inherit"
                      disabled={ocupado}
                      onClick={() => setConfirmandoRecusa(false)}
                    >
                      Voltar
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      disabled={ocupado || semMotivo}
                      onClick={() => enviarDecisao(false)}
                    >
                      Sim, recusar
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={ocupado}
                      onClick={() => {
                        setConfirmandoRecusa(true);
                        // o motivo é obrigatório: leva a pessoa até o campo
                        campoDaResposta.current?.focus();
                      }}
                    >
                      Recusar
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={<Check />}
                      disabled={ocupado || !aceitos.size}
                      onClick={() => enviarDecisao(true)}
                      sx={{
                        '&:not(.Mui-disabled)': {
                          color: '#fff',
                          backgroundColor: '#17694F',
                          '&:hover': { backgroundColor: '#125540' },
                        },
                      }}
                    >
                      {decidir.isLoading
                        ? 'Enviando…'
                        : aceitos.size === total
                          ? 'Aprovar tudo'
                          : `Aprovar ${aceitos.size} de ${total}`}
                    </Button>
                  </>
                )}
              </Stack>
            </Stack>
          )}

          {/* à mão, só antes de qualquer decisão */}
          {aMao(s.status) && (
            <Box>
              <Typography component="h4" sx={{ ...tituloSx, mb: 1 }}>
                Situação
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                aria-label="Situação"
                value={status}
                onChange={(_, nova: SituacaoAMao | null) =>
                  nova && setStatus(nova)
                }
              >
                {ANTES_DA_DECISAO.map((opcao) => {
                  const Icone = ICONE_DO_STATUS[opcao];
                  const cor = corDoStatus(theme, opcao);
                  return (
                    <ToggleButton
                      key={opcao}
                      value={opcao}
                      sx={{
                        gap: 1,
                        '&.Mui-selected, &.Mui-selected:hover': {
                          color: cor,
                          fontWeight: 600,
                          backgroundColor: alpha(cor, 0.12),
                        },
                      }}
                    >
                      <Icone sx={{ fontSize: 18 }} />
                      {ROTULO_DO_STATUS[opcao]}
                    </ToggleButton>
                  );
                })}
              </ToggleButtonGroup>
              <Typography
                sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary' }}
              >
                {comTesouraria
                  ? 'Aprovar e recusar são do pastor e da tesouraria'
                  : 'Aprovar e recusar são do pastor'}
              </Typography>
            </Box>
          )}
          <TextField
            label="Resposta para quem pediu"
            inputRef={campoDaResposta}
            error={confirmandoRecusa && semMotivo}
            placeholder="O motivo de recusar, o prazo da compra, o próximo passo"
            helperText={
              confirmandoRecusa
                ? 'Obrigatória para recusar: quem pediu lê o motivo.'
                : 'Quem pediu lê a resposta junto da situação; vai junto da sua decisão, ou em Salvar. Opcional, menos para recusar.'
            }
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            inputProps={{ maxLength: 1000 }}
            multiline
            minRows={3}
          />
        </Stack>
      )}
    </ResponsiveModal>
  );
}

export { ModalDaSolicitacao };
