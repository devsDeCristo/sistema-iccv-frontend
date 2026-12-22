import { Box, Switch, Tooltip, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { MoneyOff, Payments } from '@mui/icons-material';

import { useSetPaymentModule } from '../api/paymentProviderActions';

interface Props {
  churchId: string;
  ligado: boolean;
  /** Dev e super admin. Ver a nota de permissão abaixo. */
  podeAlternar: boolean;
}

const AVISO_DESLIGADO =
  'Os inscritos não veem nada de pagamento, e as cobranças que já estavam em aberto não recebem baixa automática.';

/**
 * O interruptor da cobrança online da igreja.
 *
 * A cobrança é parte do módulo Eventos do plano e, dentro dele, liga e
 * desliga por igreja (`Church.modulePayment`): a igreja cobra pelo site com
 * Eventos no plano **e** a cobrança ligada. O caso comum é pausar uma igreja
 * por um tempo sem mexer no plano dela.
 *
 * Quem alterna é dev ou super admin, e não quem administra a igreja: continua
 * sendo decisão de plataforma, como era quando morava no `.env`. Deixar o admin
 * desligar daria a ele um jeito de parar a reconciliação das cobranças que ele
 * mesmo abriu — o dinheiro entra e ninguém dá baixa.
 *
 * ## O peso visual dos dois estados
 *
 * É uma linha do painel de configurações, ao lado de "Inscrição só com
 * pagamento". Ligado fica neutro, como as outras linhas; desligado ganha fundo
 * âmbar: é ele que explica por que o resto da tela está vazio, e aí precisa
 * ser lido antes de qualquer outra coisa.
 *
 * Quem não pode alternar só vê a linha quando está desligado (o pai decide):
 * ligado é o normal, e dizê-lo seria uma linha a mais em toda visita para nada.
 */
function ModuloDePagamento({ churchId, ligado, podeAlternar }: Props) {
  const theme = useTheme();
  const { mutate: alternar, isLoading } = useSetPaymentModule();

  const alternarPara = (enabled: boolean) => alternar({ churchId, enabled });

  const desligado = !ligado;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        p: 2,
        backgroundColor: desligado
          ? alpha(theme.palette.chips.alert, 0.08)
          : 'transparent',
      }}
    >
      {desligado ? (
        <MoneyOff
          sx={{ fontSize: 20, color: theme.palette.chips.alert, mt: 0.25 }}
        />
      ) : (
        <Payments sx={{ fontSize: 20, color: 'text.secondary', mt: 0.25 }} />
      )}

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={600}>
          {desligado
            ? 'A cobrança online desta igreja está desligada'
            : 'Cobrança online'}
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {desligado
            ? `${AVISO_DESLIGADO} As credenciais continuam guardadas: religar devolve tudo como estava.${podeAlternar ? '' : ' Fale com o suporte para religar.'}`
            : 'Esta igreja cobra os inscritos pelo sistema. Desligar esconde o pagamento para eles, impede novas cobranças e faz a reconciliação parar de olhar as desta igreja.'}
        </Typography>
      </Box>

      {podeAlternar && (
        <Tooltip
          title={ligado ? 'Desligar a cobrança desta igreja' : 'Religar'}
        >
          <Switch
            checked={ligado}
            disabled={isLoading}
            onChange={(evento) => alternarPara(evento.target.checked)}
            sx={{ mt: -0.5, mr: -1 }}
          />
        </Tooltip>
      )}
    </Box>
  );
}

export { ModuloDePagamento };
