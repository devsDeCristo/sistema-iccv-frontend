import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Link,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add,
  AutoStoriesOutlined,
  DeleteOutline,
  LibraryBooksOutlined,
  LockOutlined,
  OpenInNew,
} from '@mui/icons-material';

import { CartaoDeEscolha } from '../../../components/cartaoDeEscolha';
import { Input } from '../../../components/input';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { ContaDoBanco, PluggyIntegration, useSavePluggy } from './api';
import { CartaoDoBanco, corDoBanco } from './caminhoDosBancos';
import { PluggyLogo } from './pluggyLogo';
import { semAutopreencher } from '../shared/semAutopreencher';

/** Vários IDs colados de uma vez: por linha, vírgula ou espaço */
const lerItemIds = (texto: string) =>
  texto
    .split(/[\s,;]+/)
    .map((id) => id.trim())
    .filter(Boolean);

/** A tesouraria a que um banco serve, quando os bancos são divididos */
type TesourariaDoBanco = 'ADMINISTRATIVA' | 'EVENTOS' | 'CONGREGACOES';

/** Os nomes da tela e os da API (`TreasuryAccount`) */
const PARA_API: Record<TesourariaDoBanco, ContaDoBanco> = {
  ADMINISTRATIVA: 'ADMINISTRATIVE',
  EVENTOS: 'EVENTS',
  CONGREGACOES: 'CONGREGATIONS',
};
const DA_API = Object.fromEntries(
  Object.entries(PARA_API).map(([tela, api]) => [api, tela])
) as Record<ContaDoBanco, TesourariaDoBanco>;

const TESOURARIAS_DO_BANCO: { valor: TesourariaDoBanco; rotulo: string }[] = [
  { valor: 'ADMINISTRATIVA', rotulo: 'Administrativa' },
  { valor: 'EVENTOS', rotulo: 'Eventos' },
  { valor: 'CONGREGACOES', rotulo: 'Congregações' },
];

interface Props {
  open: boolean;
  churchId: string;
  integracao: PluggyIntegration | null;
  cofreDisponivel: boolean;
  onClose: () => void;
}

/**
 * A configuração da Pluggy, numa janela: credencial da aplicação (dashboard
 * da Pluggy) e um Item ID por banco conectado no MeuPluggy. Mesmo molde do
 * formulário de gateway em Pagamentos.
 */
function PluggyForm({
  open,
  churchId,
  integracao,
  cofreDisponivel,
  onClose,
}: Props) {
  const salvar = useSavePluggy();

  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  // um campo por banco; sempre ao menos um, mesmo vazio
  const [itemIds, setItemIds] = useState<string[]>(['']);
  // o campo recém-adicionado ganha o foco
  const [novo, setNovo] = useState<number | null>(null);
  const [ativa, setAtiva] = useState(true);
  /**
   * A divisão dos bancos por tesouraria: vai junto no `salvar`, como os Item
   * IDs. Sem ela, tudo é da Administrativa (e evento e congregação distribuem
   * de lá); com ela, cada banco alimenta a tesouraria dele.
   */
  const [divisao, setDivisao] = useState<'LIVRE' | 'POR_TESOURARIA'>('LIVRE');
  // pelo Item ID, e não pela posição: remover um campo não troca a
  // tesouraria dos outros
  const [tesourariaDoBanco, setTesourariaDoBanco] = useState<
    Record<string, TesourariaDoBanco>
  >({});
  const porTesouraria = divisao === 'POR_TESOURARIA';

  // Segredos voltam mascarados e começam vazios: vazio é "mantém o gravado".
  // Reabrir a janela descarta o que ficou digitado sem salvar.
  useEffect(() => {
    if (!open) return;
    setClientId('');
    setClientSecret('');
    setItemIds(integracao?.itemIds.length ? [...integracao.itemIds] : ['']);
    setNovo(null);
    setAtiva(integracao?.enabled ?? true);
    setDivisao(integracao?.splitByTreasury ? 'POR_TESOURARIA' : 'LIVRE');
    setTesourariaDoBanco(
      Object.fromEntries(
        Object.entries(integracao?.itemAccounts ?? {}).map(
          ([itemId, conta]) => [itemId, DA_API[conta]]
        )
      )
    );
  }, [open, integracao]);

  // vazios saem e repetidos contam uma vez
  const ids = Array.from(
    new Set(itemIds.map((id) => id.trim()).filter(Boolean))
  );

  const trocar = (indice: number, valor: string) =>
    setItemIds(itemIds.map((id, i) => (i === indice ? valor : id)));

  const removerCampo = (indice: number) =>
    setItemIds(
      itemIds.length === 1 ? [''] : itemIds.filter((_, i) => i !== indice)
    );

  // colar vários de uma vez (a lista que a pessoa tinha guardada) abre um
  // campo para cada, no lugar onde colou
  const colar = (indice: number, texto: string) => {
    const partes = lerItemIds(texto);
    if (partes.length < 2) return false;
    const atual = itemIds[indice].trim();
    const novos = [...itemIds];
    novos.splice(indice, 1, ...(atual ? [atual, ...partes] : partes));
    setItemIds(novos);
    return true;
  };
  const faltaCredencial =
    !integracao && (!clientId.trim() || !clientSecret.trim());

  const enviar = () =>
    salvar.mutate(
      {
        churchId,
        ...(clientId.trim() ? { clientId: clientId.trim() } : {}),
        ...(clientSecret.trim() ? { clientSecret: clientSecret.trim() } : {}),
        itemIds: ids,
        enabled: ativa,
        splitByTreasury: porTesouraria,
        // banco sem escolha é da Administrativa, que é o padrão do servidor
        itemAccounts: Object.fromEntries(
          ids.map((id) => [
            id,
            PARA_API[tesourariaDoBanco[id] ?? 'ADMINISTRATIVA'],
          ])
        ),
      },
      { onSuccess: onClose }
    );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={
        <Stack direction="row" spacing={1.5} alignItems="center">
          <PluggyLogo size={32} />
          <span>Configurar Pluggy</span>
        </Stack>
      }
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={salvar.isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={
              salvar.isLoading ||
              faltaCredencial ||
              !ids.length ||
              !cofreDisponivel
            }
          >
            {salvar.isLoading ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Lê saldos e extratos dos bancos da igreja via Open Finance. Conecte os
          bancos no{' '}
          <Link href="https://meu.pluggy.ai" target="_blank" rel="noreferrer">
            MeuPluggy <OpenInNew sx={{ fontSize: 13 }} />
          </Link>{' '}
          e copie as credenciais da aplicação no{' '}
          <Link
            href="https://dashboard.pluggy.ai"
            target="_blank"
            rel="noreferrer"
          >
            dashboard da Pluggy <OpenInNew sx={{ fontSize: 13 }} />
          </Link>
          .
        </Typography>

        {!cofreDisponivel && (
          <Alert severity="error">
            O servidor está sem a chave que protege as credenciais (
            <code>PAYMENT_CREDENTIALS_KEY</code>). Fale com o suporte técnico.
          </Alert>
        )}

        {integracao?.statusMessage && (
          <Alert severity="warning">{integracao.statusMessage}</Alert>
        )}

        <Input
          label={'Client ID' + (integracao ? '' : ' *')}
          value={clientId}
          onChange={(evento) => setClientId(evento.target.value)}
          size="small"
          {...semAutopreencher(false)}
          placeholder={
            integracao?.credentialsHint?.clientId
              ? `Salvo: ${integracao.credentialsHint.clientId} (deixe em branco para manter)`
              : 'c4a6d91e-f78a-…'
          }
        />
        <Input
          label={'Client Secret' + (integracao ? '' : ' *')}
          value={clientSecret}
          onChange={(evento) => setClientSecret(evento.target.value)}
          // `password` para o secret não ficar legível num compartilhamento de tela
          type="password"
          size="small"
          {...semAutopreencher(true)}
          placeholder={
            integracao ? 'Salvo (deixe em branco para manter)' : undefined
          }
        />
        {/* o mesmo respiro dos outros campos: o rótulo fica acima de cada um */}
        <Stack spacing={2}>
          <div>
            <Typography variant="body2" fontWeight={600}>
              Bancos conectados
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Um Item ID para cada banco conectado no MeuPluggy.
            </Typography>
          </div>

          <Stack
            role="radiogroup"
            aria-label="Bancos e tesourarias"
            spacing={1}
          >
            <CartaoDeEscolha
              marcado={!porTesouraria}
              onEscolher={() => setDivisao('LIVRE')}
              titulo="Sem restrição de tesouraria"
              apoio="O extrato de qualquer banco pode ser conciliado em qualquer tesouraria."
              figura={<AutoStoriesOutlined />}
            />
            <CartaoDeEscolha
              marcado={porTesouraria}
              onEscolher={() => setDivisao('POR_TESOURARIA')}
              titulo="Bancos divididos por tesouraria"
              apoio="Cada banco é de uma tesouraria: administrativa, eventos ou congregações."
              figura={<LibraryBooksOutlined />}
            />
          </Stack>

          {/* shortcut: travado em "uma para todas"; a conta por congregação
              fica à vista, desligada, até a tesouraria das congregações
              existir de verdade */}
          {porTesouraria && (
            <TextField
              select
              size="small"
              label="Conta das congregações"
              value="UMA_PARA_TODAS"
              sx={{ mt: 1 }}
              helperText="Por enquanto, uma conta para todas: a conciliação de cada congregação distribui o extrato dela."
            >
              <MenuItem value="UMA_PARA_TODAS">
                Uma conta para todas as congregações
              </MenuItem>
              <MenuItem value="UMA_POR_CONGREGACAO" disabled>
                Uma conta por congregação (em breve)
              </MenuItem>
            </TextField>
          )}

          {itemIds.map((id, indice) => (
            <Stack
              key={indice}
              direction="row"
              spacing={1}
              alignItems="flex-end"
              flexWrap="wrap"
              useFlexGap
            >
              <CartaoDoBanco
                cor={corDoBanco(
                  indice,
                  porTesouraria
                    ? PARA_API[tesourariaDoBanco[id.trim()] ?? 'ADMINISTRATIVA']
                    : undefined
                )}
                sx={{
                  width: 32,
                  height: 22,
                  mb: 1,
                  borderRadius: '4px',
                  '&::before': {
                    content: '""',
                    left: 5,
                    top: 5,
                    width: 9,
                    height: 7,
                    borderRadius: '2px',
                    background: '#e8c069',
                  },
                }}
              />
              <Input
                sx={{ flex: '1 1 220px' }}
                label={`Banco ${indice + 1} · Item ID`}
                value={id}
                onChange={(evento) => trocar(indice, evento.target.value)}
                onPaste={(evento) => {
                  if (colar(indice, evento.clipboardData.getData('text')))
                    evento.preventDefault();
                }}
                autoFocus={indice === novo}
                size="small"
                {...semAutopreencher(false)}
                placeholder="b2c1f8e0-…"
              />
              {porTesouraria && (
                <TextField
                  select
                  size="small"
                  label="Tesouraria"
                  value={tesourariaDoBanco[id.trim()] ?? 'ADMINISTRATIVA'}
                  onChange={(evento) =>
                    setTesourariaDoBanco((atual) => ({
                      ...atual,
                      [id.trim()]: evento.target.value as TesourariaDoBanco,
                    }))
                  }
                  sx={{ flex: { xs: '1 1 160px', sm: '0 0 160px' } }}
                >
                  {TESOURARIAS_DO_BANCO.map((t) => (
                    <MenuItem key={t.valor} value={t.valor}>
                      {t.rotulo}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              <IconButton
                aria-label={`Remover banco ${indice + 1}`}
                onClick={() => removerCampo(indice)}
                disabled={itemIds.length === 1 && !id}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
            </Stack>
          ))}

          <Button
            size="large"
            variant="outlined"
            startIcon={<Add />}
            onClick={() => {
              setNovo(itemIds.length);
              setItemIds([...itemIds, '']);
            }}
            sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}
          >
            Adicionar banco
          </Button>
        </Stack>

        <Box
          component="label"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 1.75,
            py: 0.75,
            border: 1,
            borderColor: 'divider',
            borderRadius: 3,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          Integração ativa
          <Switch
            checked={ativa}
            onChange={(evento) => setAtiva(evento.target.checked)}
          />
        </Box>

        <Typography
          color="text.secondary"
          sx={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 0.5 }}
        >
          <LockOutlined sx={{ fontSize: 16 }} />
          Credenciais são gravadas cifradas e não voltam para a tela.
        </Typography>
      </Stack>
    </ResponsiveModal>
  );
}

export { PluggyForm };
