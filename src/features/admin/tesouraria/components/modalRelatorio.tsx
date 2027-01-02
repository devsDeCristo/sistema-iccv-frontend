import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  MenuItem,
  Skeleton,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { PictureAsPdfOutlined, TableChartOutlined } from '@mui/icons-material';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { formatCurrency } from '../../../../utils';
import {
  baixarRelatorioEmPdf,
  buscarLancamentos,
  useGetRelatorio,
} from '../api';
import { useCategoriasDaIgreja } from '../categorias';
import {
  ROTULO_DA_FORMA,
  ROTULO_DA_SITUACAO,
  ROTULO_DO_TIPO,
} from '../constants';
import { baixarRelatorioEmPlanilha } from '../relatorioEmPlanilha';
import { segmentadoSx } from './estilos';

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const ANO_ATUAL = new Date().getFullYear();
const ANOS = Array.from({ length: 6 }, (_, i) => ANO_ATUAL - i);

type Periodo = 'mes' | 'trimestre' | 'ano' | 'meses';

interface Props {
  open: boolean;
  churchId: string;
  /** o período da tela: o relatório abre no mês em que ele termina */
  ate: string;
  onClose: () => void;
}

/**
 * O relatório financeiro: de um mês, do trimestre, do ano ou dos meses que a
 * pessoa quiser, com ou sem o resumo do ano. Mostra os números antes, e sai em
 * PDF (para apresentar) ou em planilha (para conferir).
 */
function ModalRelatorio({ open, churchId, ate, onClose }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const [ano, setAno] = useState(ANO_ATUAL);
  const [mes, setMes] = useState(1);
  const [ateMes, setAteMes] = useState(1);
  const [comResumo, setComResumo] = useState(true);
  const [gerando, setGerando] = useState<'pdf' | 'planilha' | null>(null);
  const { daEntrada, descricaoDe } = useCategoriasDaIgreja(churchId);

  useEffect(() => {
    if (!open) return;
    const [a, m] = ate.split('-').map(Number);
    setAno(a);
    setMes(m);
    setAteMes(m);
  }, [open, ate]);

  const trimestre = Math.ceil(mes / 3);
  const [de, fim] = {
    mes: [mes, mes],
    trimestre: [trimestre * 3 - 2, trimestre * 3],
    ano: [1, 12],
    meses: [mes, Math.max(mes, ateMes)],
  }[periodo];
  // começando em janeiro, o período já é o ano até ali
  const temResumo = de > 1;
  const filtro = { ano, de, ate: fim, resumo: temResumo && comResumo };
  const { data, isFetching, isError } = useGetRelatorio(churchId, filtro, open);
  const vazio = !!data && !data.receitas.length && !data.despesas.length;

  const emPdf = async () => {
    setGerando('pdf');
    await baixarRelatorioEmPdf(churchId, filtro);
    setGerando(null);
  };

  const emPlanilha = async () => {
    if (!data) return;
    setGerando('planilha');
    try {
      const { lancamentos, cortado } = await buscarLancamentos(churchId, {
        de: format(new Date(ano, de - 1, 1), 'yyyy-MM-dd'),
        ate: format(new Date(ano, fim, 0), 'yyyy-MM-dd'),
      });
      await baixarRelatorioEmPlanilha(
        data,
        [...lancamentos].reverse().map((l) => ({
          dia: l.date,
          hora: l.time,
          tipo: ROTULO_DO_TIPO[l.type],
          categoria: l.aConfirmar
            ? 'A classificar'
            : (daEntrada(l)?.name ?? 'A classificar'),
          descricao: descricaoDe(l),
          pessoa: l.user?.fullName ?? l.payerName ?? '',
          conta: l.bankAccount ?? '',
          forma: l.method ? ROTULO_DA_FORMA[l.method] : '',
          valor: l.type === 'INCOME' ? l.amount : -l.amount,
          situacao: ROTULO_DA_SITUACAO[l.situacao],
        }))
      );
      if (cortado) {
        toast.warning(
          'O período tem mais de 5.000 lançamentos: a aba Lançamentos traz os mais recentes. Os totais estão completos.'
        );
      }
    } catch {
      toast.error('Não deu para montar a planilha. Tente de novo.');
    }
    setGerando(null);
  };

  const numero = (rotulo: string, valor: number | undefined) => (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 13 }} color="text.secondary">
        {rotulo}
      </Typography>
      <Typography
        sx={{
          fontSize: { xs: 15, sm: 18 },
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {valor === undefined ? <Skeleton width={90} /> : formatCurrency(valor)}
      </Typography>
    </Box>
  );
  const seletorDeMes = (
    rotulo: string,
    valor: number,
    mudar: (m: number) => void,
    aPartirDe = 1
  ) => (
    <TextField
      select
      size="small"
      fullWidth
      label={rotulo}
      value={valor}
      onChange={(e) => mudar(Number(e.target.value))}
    >
      {MESES.map((nome, i) => (
        <MenuItem key={nome} value={i + 1} disabled={i + 1 < aPartirDe}>
          {nome}
        </MenuItem>
      ))}
    </TextField>
  );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={!!gerando}
      maxWidth="sm"
      fullWidth
      title="Exportar relatório"
      actions={
        <>
          <Button
            size="large"
            variant="outlined"
            startIcon={<TableChartOutlined />}
            disabled={!data || vazio || isFetching || !!gerando}
            onClick={emPlanilha}
          >
            {gerando === 'planilha' ? 'Montando…' : 'Planilha'}
          </Button>
          <Button
            size="large"
            variant="contained"
            startIcon={<PictureAsPdfOutlined />}
            disabled={!data || vazio || isFetching || !!gerando}
            onClick={emPdf}
          >
            {gerando === 'pdf' ? 'Gerando…' : 'PDF'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          aria-label="Período do relatório"
          value={periodo}
          onChange={(_, novo) => novo && setPeriodo(novo)}
          sx={segmentadoSx}
        >
          <ToggleButton value="mes">Mensal</ToggleButton>
          <ToggleButton value="trimestre">Trimestral</ToggleButton>
          <ToggleButton value="ano">Anual</ToggleButton>
          <ToggleButton value="meses">Outro</ToggleButton>
        </ToggleButtonGroup>

        <Stack direction="row" spacing={2}>
          {periodo === 'mes' && seletorDeMes('Mês', mes, setMes)}
          {periodo === 'trimestre' && (
            <TextField
              select
              size="small"
              fullWidth
              label="Trimestre"
              value={trimestre}
              onChange={(e) => setMes(Number(e.target.value) * 3)}
            >
              {[1, 2, 3, 4].map((t) => (
                <MenuItem key={t} value={t}>
                  {t}º ({MESES[t * 3 - 3].slice(0, 3)} a{' '}
                  {MESES[t * 3 - 1].slice(0, 3)})
                </MenuItem>
              ))}
            </TextField>
          )}
          {periodo === 'meses' && (
            <>
              {seletorDeMes('De', mes, (m) => {
                setMes(m);
                setAteMes((atual) => Math.max(atual, m));
              })}
              {seletorDeMes('Até', Math.max(mes, ateMes), setAteMes, mes)}
            </>
          )}
          <TextField
            select
            size="small"
            fullWidth
            label="Ano"
            value={ano}
            onChange={(e) => setAno(Number(e.target.value))}
          >
            {(ANOS.includes(ano) ? ANOS : [...ANOS, ano]).map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {temResumo && (
          <FormControlLabel
            control={
              <Switch
                checked={comResumo}
                onChange={(_, ligado) => setComResumo(ligado)}
              />
            }
            label={`Incluir o resumo do ano, de janeiro a ${MESES[
              fim - 1
            ].toLowerCase()}`}
          />
        )}

        {isError ? (
          <Alert severity="error">
            Não deu para buscar os números. Confira a conexão e tente de novo.
          </Alert>
        ) : vazio ? (
          <Alert severity="info">Nenhum lançamento neste período.</Alert>
        ) : (
          <>
            <Box
              aria-busy={isFetching}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 2,
                p: 2,
                border: 1,
                borderColor: 'divider',
                borderRadius: 3,
                opacity: isFetching && data ? 0.5 : 1,
              }}
            >
              {numero('Receitas', data?.totais.receitas)}
              {numero('Despesas', data?.totais.despesas)}
              {numero('Resultado', data?.totais.resultado)}
            </Box>
            {!!data?.aClassificar.quantidade && (
              <Alert severity="warning">
                {data.aClassificar.quantidade === 1
                  ? '1 lançamento ainda está sem categoria confirmada'
                  : `${data.aClassificar.quantidade} lançamentos ainda estão sem categoria confirmada`}
                . No relatório, ficam na linha “A classificar”.
              </Alert>
            )}
          </>
        )}
        <Typography variant="body2" color="text.secondary">
          O PDF é para apresentar e não mostra o nome de ninguém. A planilha
          traz também a lista dos lançamentos, com os nomes.
        </Typography>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalRelatorio };
