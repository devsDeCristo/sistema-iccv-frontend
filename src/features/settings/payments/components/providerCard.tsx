import { useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  keyframes,
  ListItemIcon,
  Menu,
  MenuItem,
  Popover,
  Stack,
  Switch,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Autorenew,
  CheckCircle,
  DeleteOutline,
  ErrorOutline,
  MoreVert,
  NetworkCheck,
  Tune,
} from '@mui/icons-material';

import { ConfirmModal } from '../../../../components/ConfirmModal';
import { ProviderLogo } from './providerLogo';
import { BotaoDasTaxas, ProviderFees } from './providerFees';
import { FormasAceitas, SeloEmTeste } from './selos';
import { Maquininha } from './maquininha';
import { ArteDesligar, ArteNovoEndereco, ArteRemover } from './artesDasJanelas';
import {
  PROVIDER_EM_TESTE,
  PROVIDER_PRICING,
  PROVIDER_SLUG,
  PROVIDER_WEBHOOK_SETUP,
} from '../constants';
import {
  useRemoveProvider,
  useRotateWebhookSecret,
  useSetProviderEnabled,
  useTestProvider,
} from '../api/paymentProviderActions';
import { GatewayHealth, PaymentProviderIntegration } from '../types';

interface Props {
  churchId: string;
  integracao: PaymentProviderIntegration;
  onConfigurar: () => void;
}

const pulsacao = keyframes`
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, currentColor 50%, transparent) }
  60%, 100% { box-shadow: 0 0 0 7px transparent }
`;

/**
 * O cartão de um gateway já cadastrado na igreja (os demais ficam no
 * "Adicionar gateway", ver `adicionarGateway.tsx`).
 *
 * Nada que o cartão mostra depois de uma ação muda a altura dele: o resultado
 * do teste aparece na tela da maquininha e num popover ancorado ao botão.
 */
function ProviderCard({ churchId, integracao, onConfigurar }: Props) {
  const verde = useTheme().palette.success.main;
  const [comTaxas, setComTaxas] = useState(false);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const [confirmandoGiro, setConfirmandoGiro] = useState(false);
  const [confirmandoDesligar, setConfirmandoDesligar] = useState(false);
  const [saude, setSaude] = useState<GatewayHealth | null>(null);
  const [ancoraDoTeste, setAncoraDoTeste] = useState<HTMLElement | null>(null);

  const { mutate: definirAtivo, isLoading: alternando } = useSetProviderEnabled(
    { onSuccess: () => setConfirmandoDesligar(false) }
  );
  const { mutate: testar, isLoading: testando } = useTestProvider({
    onSuccess: setSaude,
  });
  const { mutate: girarSegredo, isLoading: girando } = useRotateWebhookSecret({
    onSuccess: () => setConfirmandoGiro(false),
  });
  const { mutate: remover, isLoading: removendo } = useRemoveProvider({
    onSuccess: () => setConfirmandoRemocao(false),
  });

  const acao = { churchId, provider: integracao.provider };
  const pricing = PROVIDER_PRICING[integracao.provider];
  const cadastradoNoPainel =
    PROVIDER_WEBHOOK_SETUP[integracao.provider] === 'painel';
  const emTeste = !!PROVIDER_EM_TESTE[integracao.provider];

  // Só uma integração cobra por vez: ligada é a que está recebendo
  const ligada = integracao.enabled && integracao.isDefault;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        columnGap: { xs: 1.5, sm: 2 },
        p: { xs: 1.75, sm: 2 },
        borderRadius: '14px',
        border: '1px solid',
        // a casa que recebe tem a borda e o brilho na cor da situação
        borderColor: ligada ? alpha(verde, 0.6) : 'divider',
        backgroundColor: 'background.paper',
        boxShadow: ligada ? `0 10px 26px -16px ${verde}` : 'none',
        transition: 'border-color .3s, box-shadow .3s',
      }}
    >
      <Maquininha
        ligada={ligada}
        teste={
          testando ? 'testando' : saude ? (saude.ok ? 'ok' : 'erro') : undefined
        }
      >
        <ProviderLogo provider={integracao.provider} size={36} />
      </Maquininha>

      <Box sx={{ minWidth: 0 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            mt: { xs: -1.25, lg: -0.75 },
            mr: -1,
          }}
        >
          <Typography
            component="h3"
            noWrap
            sx={{ flex: 1, fontSize: 16, fontWeight: 600 }}
          >
            {integracao.label}
          </Typography>

          {/* ligar troca direto; desligar deixa a igreja sem cobrança online,
              e por isso pede confirmação */}
          <Tooltip
            title={
              ligada ? 'Desligar' : 'Definir como forma de pagamento ativa'
            }
          >
            <Switch
              checked={ligada}
              disabled={alternando}
              onChange={(evento) => {
                if (evento.target.checked) {
                  definirAtivo({ ...acao, enabled: true });
                } else {
                  setConfirmandoDesligar(true);
                }
              }}
              inputProps={{ 'aria-label': `Usar ${integracao.label}` }}
            />
          </Tooltip>

          <IconButton
            aria-label={`Opções de ${integracao.label}`}
            onClick={(evento) => setMenu(evento.currentTarget)}
            sx={{ width: { xs: 44, lg: 32 }, height: { xs: 44, lg: 32 } }}
          >
            <MoreVert sx={{ fontSize: 20 }} />
          </IconButton>
          <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
            <MenuItem
              onClick={() => {
                setMenu(null);
                setConfirmandoGiro(true);
              }}
            >
              <ListItemIcon sx={{ color: 'info.main' }}>
                <Autorenew fontSize="small" />
              </ListItemIcon>
              Gerar novo endereço de notificação
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMenu(null);
                setConfirmandoRemocao(true);
              }}
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                <DeleteOutline fontSize="small" />
              </ListItemIcon>
              Remover credenciais
            </MenuItem>
          </Menu>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 0.75,
            minHeight: 20,
            fontSize: 12,
            fontWeight: 600,
            color: ligada ? verde : 'text.secondary',
          }}
        >
          <Box
            component="span"
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: 'currentColor',
              animation: ligada ? `${pulsacao} 2.4s infinite` : 'none',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
          {ligada ? 'Recebendo' : 'Desligada'}
          {integracao.mode === 'SANDBOX' && (
            <Box component="span" sx={{ color: 'warning.main' }}>
              · Sandbox
            </Box>
          )}
          {emTeste && <SeloEmTeste />}
        </Box>

        <Typography
          sx={{
            mt: 0.75,
            fontSize: 13,
            lineHeight: 1.4,
            color: 'text.secondary',
            // duas linhas fixas: o rodapé começa na mesma altura em todos
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: 36,
          }}
        >
          {integracao.summary}
        </Typography>

        <FormasAceitas formas={integracao.paymentMethods} />
      </Box>

      <Box
        sx={{
          gridColumn: '1 / -1',
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          mt: 1.75,
          pt: 1.25,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        {pricing && (
          <BotaoDasTaxas
            aberto={comTaxas}
            onClick={() => setComTaxas(!comTaxas)}
          />
        )}
        <Tooltip title="Testar conexão">
          <Box component="span" sx={{ ml: 'auto' }}>
            <IconButton
              aria-label="Testar conexão"
              disabled={testando}
              onClick={(evento) => {
                setAncoraDoTeste(evento.currentTarget);
                testar(acao);
              }}
              sx={{ width: { xs: 44, lg: 32 }, height: { xs: 44, lg: 32 } }}
            >
              <NetworkCheck sx={{ fontSize: 20 }} />
            </IconButton>
          </Box>
        </Tooltip>
        <Button
          size="small"
          variant="outlined"
          startIcon={<Tune />}
          onClick={onConfigurar}
        >
          Editar
        </Button>
      </Box>

      {pricing && (
        <Box sx={{ gridColumn: '1 / -1' }}>
          <ProviderFees pricing={pricing} aberto={comTaxas} />
        </Box>
      )}

      {/*
        O resultado do teste flutua ancorado no botão em vez de entrar no fluxo
        do cartão. Ele é passageiro — lido uma vez e dispensado — e no fluxo
        empurrava o rodapé para baixo, mudando a altura da linha inteira da
        grade.
      */}
      <Popover
        open={!!saude && !!ancoraDoTeste}
        anchorEl={ancoraDoTeste}
        onClose={() => setSaude(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        PaperProps={{ sx: { maxWidth: 300, mt: -1 } }}
      >
        <Stack direction="row" spacing={1} sx={{ p: 1.5 }}>
          {saude?.ok ? (
            <CheckCircle
              sx={{ fontSize: 18, color: 'success.main', mt: 0.2 }}
            />
          ) : (
            <ErrorOutline
              sx={{
                fontSize: 18,
                color: 'error.main',
                mt: 0.2,
              }}
            />
          )}

          <Box>
            <Typography variant="body2">{saude?.message}</Typography>

            {saude?.account && (
              <Typography variant="caption" color="text.secondary">
                {saude.account}
              </Typography>
            )}
          </Box>
        </Stack>
      </Popover>

      <ConfirmModal
        open={confirmandoGiro}
        onClose={() => setConfirmandoGiro(false)}
        onConfirm={() => girarSegredo(acao)}
        title="Gerar novo endereço de notificação?"
        arte={
          <ArteNovoEndereco
            slug={PROVIDER_SLUG[integracao.provider]}
            atual={integracao.webhooks[0]?.url}
          />
        }
        message={
          cadastradoNoPainel
            ? `O endereço atual deixa de ser aceito imediatamente. Até você cadastrar o novo no painel da ${integracao.label}, nenhum pagamento recebe baixa automática.`
            : // As cobranças já abertas saíram com o endereço antigo gravado na
              // casa e não têm como ser avisadas da troca — elas param de dar
              // baixa sozinhas. As novas já nascem com o endereço novo.
              'As cobranças já abertas continuam apontando para o endereço antigo e param de receber baixa automática. As novas já saem com o endereço novo, sem você precisar cadastrar nada.'
        }
        confirmLabel={girando ? 'Gerando…' : 'Gerar novo'}
      />

      <ConfirmModal
        open={confirmandoDesligar}
        onClose={() => setConfirmandoDesligar(false)}
        onConfirm={() => definirAtivo({ ...acao, enabled: false })}
        title={`Desligar a ${integracao.label}?`}
        arte={<ArteDesligar provider={integracao.provider} />}
        perigo
        message="É por ela que a igreja está cobrando. Desligada, as novas inscrições ficam sem pagamento online até você escolher outra integração. As cobranças já abertas continuam recebendo baixa."
        confirmLabel={alternando ? 'Desligando…' : 'Desligar'}
      />

      <ConfirmModal
        open={confirmandoRemocao}
        onClose={() => setConfirmandoRemocao(false)}
        onConfirm={() => remover(acao)}
        title={`Remover as credenciais da ${integracao.label}?`}
        arte={
          <ArteRemover provider={integracao.provider} nome={integracao.label} />
        }
        perigo
        message="A igreja deixa de cobrar por esta casa. As cobranças já pagas continuam no histórico, mas para voltar a usá-la será preciso cadastrar as credenciais de novo."
        confirmLabel={removendo ? 'Removendo…' : 'Remover'}
      />
    </Box>
  );
}

export { ProviderCard };
