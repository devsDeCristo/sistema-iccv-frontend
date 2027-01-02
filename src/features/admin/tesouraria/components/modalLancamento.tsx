import { useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Button,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { format } from 'date-fns';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { InputDatePicker } from '../../../../components/inputDatePicker';
import { useCategoriasDaIgreja } from '../categorias';
import { CampoDeCategoria } from './campoDeCategoria';
import { EntradaOuSaida } from './entradaOuSaida';
import { dataPlausivel } from './estilos';
import { formatCurrency } from '../../../../utils';
import { useSalvarLancamento } from '../api';
import { ROTULO_DA_FORMA, veioDoBanco } from '../constants';
import {
  Conta,
  Dizimista,
  FormaDePagamento,
  Lancamento,
  TipoDeLancamento,
} from '../types';

/** "2026-10-03" ↔ Date à meia-noite local, sem passar por UTC */
const paraData = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};

interface Props {
  open: boolean;
  churchId: string;
  /** null: novo lançamento */
  lancamento: Lancamento | null;
  /** como começa o novo: a aba Caixa já abre em dinheiro, no caixa dela */
  inicial?: { tipo?: TipoDeLancamento; contaId?: string };
  /** quem pode ser ligado ao lançamento */
  dizimistas: Dizimista[];
  /** onde o dinheiro pode estar */
  contas: Conta[];
  onClose: () => void;
}

/**
 * Novo lançamento, ou a edição de um. No importado do banco, tipo, valor,
 * data e forma ficam travados (são o que o extrato diz); categoria, descrição
 * e dizimista mudam — é para isso que a tesouraria abre o importado. A hora só
 * se digita quando o banco não mandou.
 */
function ModalLancamento({
  open,
  churchId,
  lancamento,
  inicial,
  dizimistas,
  contas,
  onClose,
}: Props) {
  const salvar = useSalvarLancamento();
  const { categorias, daEntrada } = useCategoriasDaIgreja(churchId);

  const [tipo, setTipo] = useState<TipoDeLancamento>('INCOME');
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [conferentes, setConferentes] = useState('');
  // o valor em centavos: a pessoa digita só números, como em app de banco
  const [centavos, setCentavos] = useState(0);
  const [data, setData] = useState<Date | null>(new Date());
  const [hora, setHora] = useState('');
  const [contaId, setContaId] = useState('');
  const [descricao, setDescricao] = useState('');
  const [forma, setForma] = useState<FormaDePagamento | ''>('');
  const [dizimistaId, setDizimistaId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTipo(lancamento?.type ?? inicial?.tipo ?? 'INCOME');
    setCategoriaId((lancamento && daEntrada(lancamento)?.id) ?? null);
    setConferentes(lancamento?.checkedBy ?? '');
    setCentavos(lancamento ? Math.round(lancamento.amount * 100) : 0);
    setData(lancamento ? paraData(lancamento.date) : new Date());
    setHora(lancamento?.time ?? '');
    setContaId(lancamento?.bankAccountId ?? inicial?.contaId ?? '');
    setDescricao(
      (veioDoBanco(lancamento?.source)
        ? lancamento?.customDescription
        : lancamento?.description) ?? ''
    );
    setForma(lancamento?.method ?? (inicial?.contaId ? 'CASH' : ''));
    setDizimistaId(lancamento?.user?.id ?? null);
    // `daEntrada` muda quando as categorias chegam: reabrir o formulário nessa
    // hora apagaria o que a pessoa já digitou
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lancamento]);

  const importado = veioDoBanco(lancamento?.source);
  const entrada = tipo === 'INCOME';

  const trocarTipo = (novo: TipoDeLancamento) => {
    setTipo(novo);
    setCategoriaId(null);
    // saída não tem dizimista
    if (novo === 'EXPENSE') setDizimistaId(null);
  };

  // os dizimistas são os membros da igreja
  const opcoes = dizimistas.map((d) => ({ id: d.id, nome: d.fullName }));
  // quem já estava ligado continua na lista mesmo se deixou de ser membro
  const escolhido =
    opcoes.find((o) => o.id === dizimistaId) ??
    (dizimistaId && lancamento?.user
      ? { id: lancamento.user.id, nome: lancamento.user.fullName }
      : null);

  const dataValida = dataPlausivel(data);
  const categoria = categorias.find((c) => c.id === categoriaId);
  // com a categoria, a descrição dela já diz o que é
  const pronto =
    centavos > 0 &&
    dataValida &&
    (importado || !!categoria || descricao.trim().length > 0);

  // a conta desligada continua aparecendo no lançamento que já era dela
  const contasDaLista = contas.filter((c) => c.active || c.id === contaId);
  const noCaixa = contas.find((c) => c.id === contaId)?.kind === 'CASH';
  const emDinheiro = noCaixa || forma === 'CASH';
  const caixas = contasDaLista.filter((c) => c.kind === 'CASH');

  // o dinheiro fica no caixa, e o que está no caixa é dinheiro
  const trocarForma = (nova: FormaDePagamento | '') => {
    setForma(nova);
    if (nova === 'CASH') setContaId(caixas[0]?.id ?? '');
    else if (noCaixa) setContaId('');
  };
  const trocarConta = (nova: string) => {
    setContaId(nova);
    if (contas.find((c) => c.id === nova)?.kind === 'CASH') setForma('CASH');
    else if (forma === 'CASH') setForma('');
  };

  const enviar = () => {
    const comuns = lancamento?.horaDoBanco ? {} : { time: hora || null };
    const dados = importado
      ? {
          ...comuns,
          categoryId: categoriaId,
          description: descricao.trim() || null,
          userId: entrada ? dizimistaId : null,
        }
      : {
          ...comuns,
          bankAccountId: contaId || null,
          type: tipo,
          categoryId: categoriaId,
          checkedBy: (emDinheiro && conferentes.trim()) || null,
          amount: centavos / 100,
          date: format(data as Date, 'yyyy-MM-dd'),
          description: descricao.trim() || null,
          method: forma || null,
          userId: entrada ? dizimistaId : null,
        };
    salvar.mutate(
      { churchId, id: lancamento?.id, dados },
      { onSuccess: onClose }
    );
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={lancamento ? 'Editar lançamento' : 'Novo lançamento'}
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
        {importado && (
          <Alert severity="info">
            Importado do banco ({lancamento?.bankAccount ?? 'Pluggy'}
            {lancamento?.payerName
              ? `, ${entrada ? 'de' : 'para'} ${lancamento.payerName}`
              : ''}
            ). Valor, data, tipo e forma vêm do extrato e não mudam; categoria,
            descrição e dizimista sim.
            {lancamento?.pixMessage && (
              <>
                <br />
                Mensagem do Pix: “{lancamento.pixMessage}”
              </>
            )}
          </Alert>
        )}

        <EntradaOuSaida
          valor={tipo}
          onChange={trocarTipo}
          travado={importado}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Valor"
            size="small"
            required
            fullWidth
            disabled={importado}
            value={formatCurrency(centavos / 100)}
            onChange={(evento) =>
              setCentavos(
                Number(evento.target.value.replace(/\D/g, '').slice(0, 13)) || 0
              )
            }
            inputProps={{ inputMode: 'numeric' }}
          />
          <InputDatePicker
            label="Data"
            value={data}
            onChange={(valor) => setData(valor as Date | null)}
            disabled={importado}
            slotProps={{ textField: { size: 'small', required: true } }}
          />
          <TextField
            label="Hora"
            type="time"
            size="small"
            fullWidth
            disabled={!!lancamento?.horaDoBanco}
            value={hora}
            onChange={(evento) => setHora(evento.target.value)}
            InputLabelProps={{ shrink: true }}
            helperText={
              lancamento?.horaDoBanco
                ? 'Veio do banco'
                : importado
                  ? 'O banco não mandou'
                  : undefined
            }
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <CampoDeCategoria
            churchId={churchId}
            tipo={tipo}
            categorias={categorias}
            valor={categoriaId}
            onChange={(nova) => setCategoriaId(nova?.id ?? null)}
          />
          <TextField
            select
            label="Forma"
            size="small"
            fullWidth
            disabled={importado}
            value={forma}
            SelectProps={{ displayEmpty: true }}
            onChange={(evento) =>
              trocarForma(evento.target.value as FormaDePagamento | '')
            }
          >
            <MenuItem value="">Não informada</MenuItem>
            {(Object.keys(ROTULO_DA_FORMA) as FormaDePagamento[]).map((f) => (
              <MenuItem key={f} value={f}>
                {ROTULO_DA_FORMA[f]}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {!importado && contasDaLista.length > 0 && (
          <TextField
            select
            label="Conta"
            size="small"
            fullWidth
            value={contaId}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            onChange={(evento) => trocarConta(evento.target.value)}
            helperText="Onde o dinheiro entrou ou de onde saiu. Com a conta, conta no saldo dela."
          >
            <MenuItem value="">Não informada</MenuItem>
            {contasDaLista.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
        )}

        <TextField
          label="Descrição"
          size="small"
          fullWidth
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
          inputProps={{ maxLength: 200 }}
          InputLabelProps={{ shrink: true }}
          placeholder={
            categoria?.description ??
            (importado ? lancamento?.description : categoria?.name) ??
            (entrada ? 'Oferta do culto' : 'Conta de luz de setembro')
          }
          helperText={
            categoria?.description
              ? 'Em branco, fica a descrição da categoria'
              : undefined
          }
        />

        {!importado && emDinheiro && (
          <TextField
            label="Quem conferiu"
            size="small"
            fullWidth
            value={conferentes}
            onChange={(evento) => setConferentes(evento.target.value)}
            inputProps={{ maxLength: 200 }}
            placeholder="Ana e João"
            helperText="Opcional: quem contou o dinheiro"
          />
        )}

        {entrada && (
          <Autocomplete
            size="small"
            options={opcoes}
            value={escolhido}
            onChange={(_, valor) => setDizimistaId(valor?.id ?? null)}
            getOptionLabel={(o) => o.nome}
            isOptionEqualToValue={(o, v) => o.id === v.id}
            noOptionsText="Nenhum membro nesta igreja"
            renderInput={(params) => (
              <TextField
                {...params}
                label="Dizimista"
                helperText={
                  categoria?.system === 'TITHE'
                    ? 'Ligado ao dizimista, o dízimo conta no total do ano dele'
                    : 'Opcional: quem contribuiu'
                }
              />
            )}
          />
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalLancamento };
