import { useState } from 'react';
import { Alert, Button } from '@mui/material';
import { LockOpenOutlined, LockOutlined } from '@mui/icons-material';

import { ConfirmModal } from '../../../../../components/ConfirmModal';
import { formatCurrency } from '../../../../../utils';
import { DetalheDaTesouraria } from '../modelo';
import { useFecharTesouraria } from '../api';

/** "2026-09-15" → "15/09/2026", sem passar por fuso */
const dataCurta = (dia: string) => dia.split('-').reverse().join('/');

interface Props {
  tesouraria: DetalheDaTesouraria;
  churchId: string;
  /** Os lançamentos do evento ainda sem banco: a confirmação avisa deles */
  aConciliar?: { quantos: number; saldo: number };
}

/**
 * Fechar a tesouraria (de evento ou de congregação) é dar as contas por
 * encerradas: nada mais entra, sai ou muda de categoria. Não é o fim do
 * evento — o fechamento vem bem depois, com o dinheiro todo assentado.
 * Fecham e reabrem o admin e a tesouraria da igreja (e o super admin); o
 * tesoureiro(a) do evento não.
 *
 * No evento, a confirmação avisa dos lançamentos do sistema que ainda não
 * apareceram no banco: fechar com eles pendentes é fechar sem saber se o
 * dinheiro entrou.
 */
function BotaoDeFechar({ tesouraria, churchId, aConciliar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const fechar = useFecharTesouraria();
  const pendentes = aConciliar?.quantos ?? 0;

  // quem fecha (admin e tesouraria da igreja) a API diz
  if (!tesouraria.podeFechar) return null;
  if (tesouraria.fechamento) {
    return (
      <Button
        variant="outlined"
        size="large"
        startIcon={<LockOpenOutlined />}
        disabled={fechar.isLoading}
        onClick={() =>
          fechar.mutate({ churchId, id: tesouraria.id, fechar: false })
        }
      >
        Reabrir
      </Button>
    );
  }
  return (
    <>
      <Button
        variant="outlined"
        size="large"
        startIcon={<LockOutlined />}
        onClick={() => setConfirmando(true)}
      >
        Fechar tesouraria
      </Button>
      <ConfirmModal
        open={confirmando}
        onClose={() => setConfirmando(false)}
        title="Fechar a tesouraria?"
        alerta={
          pendentes > 0 &&
          `${
            pendentes === 1
              ? '1 lançamento do evento não foi conciliado'
              : `${pendentes} lançamentos do evento não foram conciliados`
          } com o banco (${formatCurrency(
            aConciliar?.saldo ?? 0
          )}): não apareceu no extrato um movimento para ${
            pendentes === 1 ? 'ele' : 'eles'
          }. Se for dinheiro que não passa pelo banco, marque como "não consta no banco" antes.`
        }
        message="Depois de fechada, nada mais entra, sai ou muda de categoria nela. Só o admin ou a tesouraria da igreja pode reabrir."
        confirmLabel={pendentes ? 'Fechar mesmo assim' : 'Fechar'}
        onConfirm={() => {
          fechar.mutate({ churchId, id: tesouraria.id, fechar: true });
          setConfirmando(false);
        }}
      />
    </>
  );
}

/** Na tesouraria fechada, quando e por quem */
function AvisoDeFechada({
  tesouraria: { fechamento, podeFechar },
}: {
  tesouraria: DetalheDaTesouraria;
}) {
  if (!fechamento) return null;
  return (
    <Alert severity="info" icon={<LockOutlined />} sx={{ mb: 2 }}>
      Tesouraria fechada em {dataCurta(fechamento.em)} por {fechamento.por}.
      Nada mais entra, sai ou muda de categoria
      {podeFechar ? '.' : '; só o admin ou a tesouraria da igreja reabre.'}
    </Alert>
  );
}

export { AvisoDeFechada, BotaoDeFechar };
