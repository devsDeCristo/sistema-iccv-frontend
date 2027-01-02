import { useEffect, useState } from 'react';
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material';
import { format } from 'date-fns';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { InputDatePicker } from '../../../../components/inputDatePicker';
import { formatCurrency } from '../../../../utils';
import { useSalvarConta } from '../api';
import { dataPlausivel } from './estilos';
import { ROTULO_DA_TESOURARIA, ROTULO_DO_TIPO_DE_CONTA } from '../constants';
import {
  Conta,
  DadosDaConta,
  ResultadoDoExtrato,
  TesourariaDaConta,
  TipoDeConta,
} from '../types';

/** "2026-10-03" → Date à meia-noite local, sem passar por UTC */
const paraData = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};

interface Props {
  open: boolean;
  churchId: string;
  /** null: conta nova */
  conta: Conta | null;
  /** de que tipo começa a conta nova */
  tipoInicial?: TipoDeConta;
  /** os dados que o OFX trouxe, para só conferir e salvar */
  sugestao?: ResultadoDoExtrato['contaSugerida'];
  onClose: () => void;
  onSalva?: () => void;
}

/**
 * Cadastra ou edita uma conta: banco, espécie ou capital da cooperativa. O
 * saldo inicial é o do fim do dia informado; dali em diante, o sistema soma.
 */
function ModalConta({
  open,
  churchId,
  conta,
  tipoInicial = 'CHECKING',
  sugestao,
  onClose,
  onSalva,
}: Props) {
  const salvar = useSalvarConta();
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoDeConta>('CHECKING');
  const [tesouraria, setTesouraria] =
    useState<TesourariaDaConta>('ADMINISTRATIVE');
  const [banco, setBanco] = useState('');
  const [agencia, setAgencia] = useState('');
  const [numero, setNumero] = useState('');
  const [centavos, setCentavos] = useState(0);
  const [negativo, setNegativo] = useState(false);
  const [data, setData] = useState<Date | null>(null);

  useEffect(() => {
    if (!open) return;
    const dados = conta ?? sugestao;
    setNome(dados?.name ?? (tipoInicial === 'CASH' ? 'Caixa' : ''));
    setTipo(conta?.kind ?? tipoInicial);
    setTesouraria(conta?.treasury ?? 'ADMINISTRATIVE');
    setBanco(dados?.bankCode ?? '');
    setAgencia(dados?.branch ?? '');
    setNumero(dados?.number ?? '');
    setCentavos(Math.round(Math.abs(dados?.openingBalance ?? 0) * 100));
    setNegativo((dados?.openingBalance ?? 0) < 0);
    setData(dados ? paraData(dados.openingDate) : null);
  }, [open, conta, sugestao, tipoInicial]);

  const noBanco = tipo === 'CHECKING';
  const travada = !!conta?.temExtrato;
  const dataValida = dataPlausivel(data);
  const bancoIncompleto = noBanco && !!banco.trim() !== !!numero.trim();
  const pronto = nome.trim().length > 0 && dataValida && !bancoIncompleto;

  const enviar = () => {
    const dados: DadosDaConta = {
      name: nome.trim(),
      kind: tipo,
      treasury: tesouraria,
      bankCode: (noBanco && banco.trim()) || null,
      branch: (noBanco && agencia.trim()) || null,
      number: (noBanco && numero.trim()) || null,
      openingBalance: (negativo ? -centavos : centavos) / 100,
      openingDate: format(data as Date, 'yyyy-MM-dd'),
    };
    salvar.mutate(
      { churchId, id: conta?.id, dados },
      {
        onSuccess: () => {
          onClose();
          onSalva?.();
        },
      }
    );
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={
        conta
          ? 'Editar conta'
          : tipo === 'CASH'
            ? 'Abrir o caixa'
            : 'Nova conta'
      }
      actions={
        <>
          <Button
            size="large"
            onClick={onClose}
            disabled={salvar.isLoading}
            color="inherit"
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            size="large"
            onClick={enviar}
            disabled={salvar.isLoading || !pronto}
          >
            {salvar.isLoading ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        {sugestao && (
          <Alert severity="info">
            O sistema preencheu com o que está no extrato. Confira o nome e o
            saldo inicial e salve.
          </Alert>
        )}
        <TextField
          label="Nome"
          size="small"
          required
          fullWidth
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          inputProps={{ maxLength: 80 }}
          placeholder={noBanco ? 'Cora' : 'Caixa'}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Tipo"
            size="small"
            fullWidth
            disabled={travada}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoDeConta)}
          >
            {(Object.keys(ROTULO_DO_TIPO_DE_CONTA) as TipoDeConta[]).map(
              (t) => (
                <MenuItem key={t} value={t}>
                  {ROTULO_DO_TIPO_DE_CONTA[t]}
                </MenuItem>
              )
            )}
          </TextField>
          <TextField
            select
            label="Tesouraria"
            size="small"
            fullWidth
            value={tesouraria}
            onChange={(e) => setTesouraria(e.target.value as TesourariaDaConta)}
            helperText={
              noBanco
                ? 'De quem é o que entra pelo extrato desta conta'
                : undefined
            }
          >
            {(Object.keys(ROTULO_DA_TESOURARIA) as TesourariaDaConta[]).map(
              (t) => (
                <MenuItem key={t} value={t}>
                  {ROTULO_DA_TESOURARIA[t]}
                </MenuItem>
              )
            )}
          </TextField>
        </Stack>

        {noBanco && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Código do banco"
              size="small"
              fullWidth
              disabled={travada}
              value={banco}
              onChange={(e) =>
                setBanco(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              inputProps={{ inputMode: 'numeric' }}
              helperText={travada ? 'Já tem extrato' : 'O Cora é 403'}
            />
            <TextField
              label="Agência"
              size="small"
              fullWidth
              value={agencia}
              onChange={(e) => setAgencia(e.target.value)}
              inputProps={{ maxLength: 20 }}
            />
            <TextField
              label="Número da conta"
              size="small"
              fullWidth
              disabled={travada}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              error={bancoIncompleto}
              helperText={
                bancoIncompleto ? 'Informe o banco e a conta' : undefined
              }
              inputProps={{ maxLength: 40 }}
            />
          </Stack>
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Saldo inicial"
            size="small"
            required
            fullWidth
            value={`${negativo ? '- ' : ''}${formatCurrency(centavos / 100)}`}
            onChange={(e) => {
              const texto = e.target.value;
              setCentavos(Number(texto.replace(/\D/g, '').slice(0, 12)) || 0);
              // digitar o sinal de novo tira: dois viram nenhum
              setNegativo((texto.match(/-/g)?.length ?? 0) % 2 === 1);
            }}
            inputProps={{ inputMode: 'text' }}
          />
          <InputDatePicker
            label="No fim do dia"
            value={data}
            onChange={(valor) => setData(valor as Date | null)}
            slotProps={{
              textField: {
                size: 'small',
                required: true,
                helperText: 'Os lançamentos contam do dia seguinte',
              },
            }}
          />
        </Stack>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalConta };
