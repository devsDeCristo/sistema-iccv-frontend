import { ReactNode, useState } from 'react';
import {
  Alert,
  Box,
  Divider,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';

import { useRole } from '../../../../hooks/useRole';
import { EscopoDeIgreja } from '../../shared/useIgrejaSelecionada';
import { ModuloDePagamento } from './moduloDePagamento';
import { useGetPaymentProviders } from '../api/getPaymentProviders';
import { ProviderCard } from './providerCard';
import { ProviderForm } from './providerForm';
import { PagamentoNaHora } from './pagamentoNaHora';
import { AdicionarGateway } from './adicionarGateway';
import { PaymentProviderIntegration } from '../types';

interface Props {
  escopo: EscopoDeIgreja;
}

/** Título de uma das duas seções da tela */
function Secao({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao: string;
  children: ReactNode;
}) {
  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography fontSize={17} fontWeight={600}>
          {titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {descricao}
        </Typography>
      </Box>
      {children}
    </Stack>
  );
}

/**
 * Por onde cada igreja cobra.
 *
 * A igreja vem antes de tudo na tela — ver `ChurchScopeBar`. É ela que define
 * de quem é o dinheiro: a mesma pessoa pode administrar duas, e cadastrar a
 * credencial de uma na outra manda a inscrição inteira para a conta errada.
 *
 * O escopo chega de fora porque o alternador mora no cabeçalho da página, na
 * mesma linha do título. Criar um aqui e outro lá daria dois estados para a
 * mesma pergunta, e trocar a igreja num não mudaria o outro.
 */
function PaymentProviders({ escopo }: Props) {
  const theme = useTheme();
  const { isSuperAdmin } = useRole();
  const [editando, setEditando] = useState<PaymentProviderIntegration | null>(
    null
  );

  const { data, isLoading } = useGetPaymentProviders(escopo.churchId);

  if (escopo.precisaEscolher) {
    return (
      <Alert severity="info">
        Escolha no topo da página qual igreja você quer configurar: cada igreja
        tem a própria conta de recebimento.
      </Alert>
    );
  }

  if (escopo.semIgreja) {
    return (
      <Alert severity="info">
        Você não administra nenhuma igreja. A forma de cobrança é configurada
        por igreja, por quem administra ela.
      </Alert>
    );
  }

  const integracoes = data?.integracoes ?? [];
  const padrao = integracoes.find((i) => i.isDefault) ?? null;
  // a que recebe vem primeiro: é a resposta para "para onde vai o dinheiro"
  const cadastradas = integracoes
    .filter((i) => i.configured)
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  const disponiveis = integracoes.filter((i) => !i.configured);

  return (
    <Stack spacing={4}>
      {data && !data.cofreDisponivel && (
        <Alert severity="error">
          O servidor está sem a chave que protege as credenciais (
          <code>PAYMENT_CREDENTIALS_KEY</code>). Enquanto ela não for
          configurada, nenhuma integração pode ser cadastrada nem usada. Fale
          com o suporte técnico.
        </Alert>
      )}

      {isLoading || escopo.carregando ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={92} />
          <Skeleton variant="rounded" height={220} />
        </Stack>
      ) : data && !data.eventosNoPlano ? (
        <Alert severity="info">
          O plano desta igreja não inclui Eventos: ela não recebe pelo site.
        </Alert>
      ) : (
        data && (
          <>
            {/*
              Configurações e gateways em seções separadas: as chaves valem
              para a igreja toda, qualquer que seja o gateway, e no meio dos
              cartões pareciam ser de um deles.

              A cobrança online é parte do módulo Eventos e, dentro dele, liga
              e desliga por igreja: o interruptor é do dev e do super admin; o
              admin só vê a linha quando está desligada. Com ela desligada a
              seção de gateways some — só ofereceria configurar o que não roda.
            */}
            <Secao
              titulo="Configurações"
              descricao="Como esta igreja cobra, valendo para qualquer gateway"
            >
              <Stack
                divider={<Divider />}
                sx={{
                  borderRadius: 2,
                  border: `1px solid ${theme.palette.divider}`,
                  backgroundColor: theme.palette.background.paperSecondary,
                  overflow: 'hidden',
                }}
              >
                {(isSuperAdmin || !data.cobrancaLigada) && (
                  <ModuloDePagamento
                    churchId={escopo.churchId as string}
                    ligado={data.cobrancaLigada}
                    podeAlternar={isSuperAdmin}
                  />
                )}
                {data.modulePayment && (
                  <PagamentoNaHora
                    churchId={escopo.churchId as string}
                    ligado={data.paymentRequired}
                    temGateway={!!padrao}
                  />
                )}
              </Stack>
            </Secao>

            {data.modulePayment && (
              <Secao
                titulo="Gateways"
                descricao="As contas cadastradas. Só uma recebe por vez: a da chave ligada."
              >
                {!padrao && (
                  <Alert severity="warning">
                    <strong>Nenhum gateway está recebendo.</strong> Os inscritos
                    desta igreja não conseguem pagar pelo sistema.{' '}
                    {cadastradas.length
                      ? 'Ligue a chave de um dos gateways abaixo.'
                      : 'Adicione um gateway abaixo e ligue a chave dele.'}
                  </Alert>
                )}

                <Box
                  sx={{
                    display: 'grid',
                    // Três por linha no desktop. Cabe desde que o cartão não
                    // carregue texto largo — as URLs de notificação saíram dele
                    // justamente por isso, e a tabela de taxas vive recolhida.
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: '1fr 1fr',
                      lg: 'repeat(3, 1fr)',
                    },
                    gap: 2,
                    alignItems: 'stretch',
                  }}
                >
                  {cadastradas.map((integracao) => (
                    <ProviderCard
                      key={integracao.provider}
                      churchId={escopo.churchId as string}
                      integracao={integracao}
                      onConfigurar={() => setEditando(integracao)}
                    />
                  ))}

                  <AdicionarGateway
                    disponiveis={disponiveis}
                    onEscolher={setEditando}
                  />
                </Box>
              </Secao>
            )}
          </>
        )
      )}

      <Typography variant="caption" color="text.secondary">
        As credenciais ficam cifradas no banco e não são exibidas depois de
        salvas. Só quem administra a igreja alcança esta tela — a tesouraria dá
        baixa em pagamento, mas não escolhe a conta que recebe.
      </Typography>

      <ProviderForm
        churchId={escopo.churchId as string}
        integracao={editando}
        onClose={() => setEditando(null)}
      />
    </Stack>
  );
}

export { PaymentProviders };
