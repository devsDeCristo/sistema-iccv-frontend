import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

import { InputDatePicker } from '../../../../components/inputDatePicker';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { formatCurrency } from '../../../../utils';
import { useContarCaixa } from '../api';
import { dataPlausivel } from './estilos';

/** Em centavos: cédulas e moedas */
const CEDULAS = [20000, 10000, 5000, 2000, 1000, 500, 200];
const MOEDAS = [100, 50, 25, 10, 5];

interface Props {
  open: boolean;
  churchId: string;
  caixa: { id: string; name: string };
  /** o saldo de hoje, para dizer na hora se bate */
  saldoAtual: number;
  onClose: () => void;
}

/**
 * Conta o dinheiro do caixa: quantas cédulas e moedas de cada, o total e a
 * diferença para o sistema. Guardar a contagem não muda o saldo; a diferença se
 * acerta com um lançamento, que deixa o motivo escrito.
 */
function ModalContagem({ open, churchId, caixa, saldoAtual, onClose }: Props) {
  const contar = useContarCaixa();
  const [pecas, setPecas] = useState<Record<string, number>>({});
  const [data, setData] = useState<Date | null>(new Date());
  const [conferentes, setConferentes] = useState('');
  const [nota, setNota] = useState('');

  useEffect(() => {
    if (!open) return;
    setPecas({});
    setData(new Date());
    setConferentes('');
    setNota('');
  }, [open]);

  const centavos = Object.entries(pecas).reduce(
    (total, [valor, quantos]) => total + Number(valor) * quantos,
    0
  );
  const ehHoje =
    dataPlausivel(data) &&
    format(data, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const diferenca = centavos - Math.round(saldoAtual * 100);

  const enviar = () =>
    data &&
    contar.mutate(
      {
        churchId,
        contaId: caixa.id,
        date: format(data, 'yyyy-MM-dd'),
        pecas,
        checkedBy: conferentes,
        note: nota,
      },
      {
        onSuccess: (r) => {
          if (r.diferenca) {
            toast.warning(
              `Contagem guardada: ${
                r.diferenca > 0 ? 'sobram' : 'faltam'
              } ${formatCurrency(Math.abs(r.diferenca))} no caixa`
            );
          } else {
            toast.success('Contagem guardada: o caixa bate');
          }
          onClose();
        },
      }
    );

  const coluna = (titulo: string, valores: number[]) => (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontSize: 13, mb: 1 }} color="text.secondary">
        {titulo}
      </Typography>
      <Stack spacing={1}>
        {valores.map((valor) => (
          <Stack key={valor} direction="row" alignItems="center" gap={1}>
            <Typography
              component="label"
              htmlFor={`peca-${valor}`}
              sx={{
                flex: 1,
                fontSize: 14,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatCurrency(valor / 100)}
            </Typography>
            <TextField
              id={`peca-${valor}`}
              size="small"
              value={pecas[valor] ?? ''}
              placeholder="0"
              onChange={(e) => {
                const quantos = Number(
                  e.target.value.replace(/\D/g, '').slice(0, 5)
                );
                setPecas((atuais) => ({ ...atuais, [valor]: quantos || 0 }));
              }}
              onFocus={(e) => e.target.select()}
              inputProps={{
                inputMode: 'numeric',
                style: { textAlign: 'right' },
              }}
              sx={{ width: 84 }}
            />
          </Stack>
        ))}
      </Stack>
    </Box>
  );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={contar.isLoading}
      maxWidth="sm"
      fullWidth
      title={`Contar o dinheiro: ${caixa.name}`}
      actions={
        <>
          <Button size="large" color="inherit" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            disabled={contar.isLoading || !dataPlausivel(data)}
            onClick={enviar}
          >
            {contar.isLoading ? 'Salvando…' : 'Guardar contagem'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <Stack direction="row" spacing={3}>
          {coluna('Cédulas', CEDULAS)}
          {coluna('Moedas', MOEDAS)}
        </Stack>
        <Alert severity={!ehHoje ? 'info' : diferenca ? 'warning' : 'success'}>
          Contado: <b>{formatCurrency(centavos / 100)}</b>.{' '}
          {!ehHoje
            ? 'O sistema compara com o saldo daquele dia ao guardar.'
            : diferenca
              ? `O sistema tem ${formatCurrency(saldoAtual)}: ${
                  diferenca > 0 ? 'sobram' : 'faltam'
                } ${formatCurrency(Math.abs(diferenca) / 100)}.`
              : 'Bate com o sistema.'}
        </Alert>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <InputDatePicker
            label="Dia da contagem"
            value={data}
            onChange={(valor) => setData(valor as Date | null)}
            slotProps={{ textField: { size: 'small' } }}
          />
          <TextField
            label="Quem conferiu"
            size="small"
            fullWidth
            value={conferentes}
            onChange={(e) => setConferentes(e.target.value)}
            inputProps={{ maxLength: 200 }}
            placeholder="Ana e João"
          />
        </Stack>
        <TextField
          label="Observação"
          size="small"
          fullWidth
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          inputProps={{ maxLength: 500 }}
        />
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalContagem };
