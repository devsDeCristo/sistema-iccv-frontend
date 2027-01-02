import { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Close, ExpandMore, UploadFile } from '@mui/icons-material';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { formatCurrency } from '../../../../utils';
import { useImportarExtrato, usePreviaDoExtrato } from '../api';
import { dataCurta } from '../constants';
import { lerTexto } from '../extrato';
import {
  ArquivoDeExtrato,
  ConferenciaDeSaldo,
  Conta,
  ResultadoDoExtrato,
} from '../types';
import { ModalConta } from './modalConta';
import { ValorDoLancamento } from './tabelaDeLancamentos';

const MAXIMO_DE_ARQUIVOS = 12;

const paraData = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

interface Props {
  open: boolean;
  churchId: string;
  contas: Conta[];
  onClose: () => void;
  /** a tela passa a mostrar o período que entrou */
  onImportado: (periodo: { de: Date; ate: Date }) => void;
}

/** O saldo do banco e o do sistema no mesmo dia: bateu, ou quanto falta */
function Saldo({ saldo }: { saldo: ConferenciaDeSaldo }) {
  if (!saldo.diferenca) {
    return (
      <Alert severity="success">
        O saldo bate com o do banco em {dataCurta(saldo.dia)}:{' '}
        {formatCurrency(saldo.noBanco)}.
      </Alert>
    );
  }
  return (
    <Alert severity="warning">
      Em {dataCurta(saldo.dia)}, o banco tem {formatCurrency(saldo.noBanco)} e o
      sistema, {formatCurrency(saldo.noSistema)}. A diferença de{' '}
      {formatCurrency(Math.abs(saldo.diferenca))} costuma ser um período que
      ainda não foi importado. Dá para importar mesmo assim.
    </Alert>
  );
}

/**
 * Importa o extrato do Cora, em OFX ou CSV, um ou vários de uma vez. Primeiro
 * mostra o que entraria — o que é novo, o que já estava, se o saldo bate —, e
 * só grava quando a pessoa confirma. Mandar o mesmo arquivo de novo não duplica.
 */
function ModalExtrato({ open, churchId, contas, onClose, onImportado }: Props) {
  const previa = usePreviaDoExtrato();
  const importar = useImportarExtrato();
  const [arquivos, setArquivos] = useState<ArquivoDeExtrato[]>([]);
  const [resultados, setResultados] = useState<ResultadoDoExtrato[] | null>(
    null
  );
  /** os possíveis repetidos que a pessoa disse que são outro pagamento */
  const [aceitos, setAceitos] = useState<string[]>([]);
  const [cadastrando, setCadastrando] =
    useState<ResultadoDoExtrato['contaSugerida']>(null);

  const ocupado = previa.isLoading || importar.isLoading;
  const contasDoCora = contas.filter((c) => c.active && c.bankCode === '403');

  const fechar = () => {
    setArquivos([]);
    setResultados(null);
    setAceitos([]);
    onClose();
  };

  const conferir = (lista: ArquivoDeExtrato[]) => {
    setArquivos(lista);
    setAceitos([]);
    if (!lista.length) {
      setResultados(null);
      return;
    }
    previa.mutate(
      { churchId, arquivos: lista },
      { onSuccess: setResultados, onError: () => setResultados(null) }
    );
  };

  const adicionar = async (escolhidos: File[]) => {
    if (!escolhidos.length) return;
    const lidos = await Promise.all(
      escolhidos.map(async (arquivo) => ({
        nome: arquivo.name,
        conteudo: await lerTexto(arquivo),
      }))
    ).catch(() => null);
    if (!lidos) {
      toast.error('Não consegui abrir o arquivo. Tente escolher de novo.');
      return;
    }
    const nomes = lidos.map((l) => l.nome);
    const lista = [
      // o mesmo nome de novo troca o anterior
      ...arquivos.filter((a) => !nomes.includes(a.nome)),
      ...lidos,
    ];
    if (lista.length > MAXIMO_DE_ARQUIVOS) {
      toast.error(`Até ${MAXIMO_DE_ARQUIVOS} arquivos por vez`);
      return;
    }
    conferir(lista);
  };

  const prontos =
    !!resultados?.length && resultados.every((r) => r.conta && !r.erro);
  const soma = (campo: 'novos' | 'completados' | 'dizimosSugeridos') =>
    (resultados ?? []).reduce((total, r) => total + r[campo], 0);
  const novos = soma('novos') + aceitos.length;

  const enviar = () =>
    importar.mutate(
      { churchId, arquivos, repetidosAceitos: aceitos },
      {
        onSuccess: (feitos) => {
          const entraram = feitos.reduce((t, r) => t + r.novos, 0);
          const dizimos = feitos.reduce((t, r) => t + r.dizimosSugeridos, 0);
          if (entraram) {
            toast.success(
              plural(
                entraram,
                'lançamento importado',
                'lançamentos importados'
              ) +
                (dizimos
                  ? ` · ${dizimos} para confirmar como dízimo, em Lançamentos`
                  : '')
            );
          } else {
            toast.info('Nada novo: estes lançamentos já estavam no sistema');
          }
          const dias = feitos
            .flatMap((r) => [r.de, r.ate])
            .filter((d): d is string => !!d)
            .sort();
          onImportado({
            de: paraData(dias[0]),
            ate: paraData(dias[dias.length - 1]),
          });
          fechar();
        },
      }
    );

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={fechar}
        disableClose={ocupado}
        maxWidth="md"
        fullWidth
        title="Importar extrato do Cora"
        actions={
          <>
            <Button
              size="large"
              onClick={fechar}
              disabled={ocupado}
              color="inherit"
            >
              Cancelar
            </Button>
            {resultados && (
              <Button
                variant="contained"
                size="large"
                onClick={enviar}
                disabled={ocupado || !prontos}
              >
                {importar.isLoading
                  ? 'Importando…'
                  : novos
                    ? `Importar ${plural(novos, 'lançamento', 'lançamentos')}`
                    : soma('completados')
                      ? 'Completar os dados'
                      : 'Concluir'}
              </Button>
            )}
          </>
        }
      >
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            No Cora, exporte o extrato em <b>OFX</b>: ele identifica cada
            lançamento e traz o saldo. O <b>CSV</b> é opcional e acrescenta a
            mensagem do Pix, que ajuda a separar dízimo de oferta. Pode enviar
            os dois juntos e repetir períodos: nada entra duas vezes.
          </Typography>
          <Button
            component="label"
            variant="outlined"
            size="large"
            startIcon={<UploadFile />}
            disabled={ocupado}
            sx={{ alignSelf: { sm: 'flex-start' } }}
          >
            {arquivos.length
              ? 'Adicionar arquivo'
              : 'Escolher arquivos (.ofx ou .csv)'}
            <input
              hidden
              type="file"
              multiple
              accept=".ofx,.csv"
              onChange={(e) => {
                adicionar([...(e.target.files ?? [])]);
                e.target.value = '';
              }}
            />
          </Button>

          {previa.isLoading && (
            <Box role="status">
              <Typography variant="body2" sx={{ mb: 1 }}>
                Comparando com o que já está no sistema…
              </Typography>
              <LinearProgress />
            </Box>
          )}

          {!previa.isLoading &&
            resultados?.map((r) => (
              <Box
                key={r.nome}
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 3,
                  p: 2,
                }}
              >
                <Stack direction="row" alignItems="flex-start" gap={1}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      noWrap
                      title={r.nome}
                      sx={{ fontSize: 14, fontWeight: 600 }}
                    >
                      {r.nome}
                    </Typography>
                    <Typography sx={{ fontSize: 13 }} color="text.secondary">
                      {[
                        r.formato,
                        r.conta?.name,
                        r.de &&
                          r.ate &&
                          `${dataCurta(r.de)} a ${dataCurta(r.ate)}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Typography>
                  </Box>
                  <Tooltip title="Tirar este arquivo">
                    <IconButton
                      size="small"
                      aria-label={`Tirar ${r.nome}`}
                      disabled={ocupado}
                      onClick={() =>
                        conferir(arquivos.filter((a) => a.nome !== r.nome))
                      }
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>

                <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                  {r.contaSugerida && (
                    <Alert
                      severity="info"
                      action={
                        <Button
                          color="inherit"
                          onClick={() => setCadastrando(r.contaSugerida)}
                        >
                          Cadastrar
                        </Button>
                      }
                    >
                      A conta {r.contaSugerida.number} ainda não está
                      cadastrada. O sistema preenche os dados com o que está no
                      arquivo.
                    </Alert>
                  )}

                  {r.formato === 'CSV' && contasDoCora.length > 1 && (
                    <TextField
                      select
                      size="small"
                      label="De qual conta é este CSV"
                      value={r.conta?.id ?? ''}
                      onChange={(e) =>
                        conferir(
                          arquivos.map((a) =>
                            a.nome === r.nome
                              ? { ...a, contaId: e.target.value }
                              : a
                          )
                        )
                      }
                    >
                      {contasDoCora.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                          {c.name} ({c.number})
                        </MenuItem>
                      ))}
                    </TextField>
                  )}

                  {r.erro && (
                    <Alert severity="error">
                      {r.erro}
                      {!r.formato && ' Tire este arquivo para continuar.'}
                    </Alert>
                  )}

                  {r.conta && (
                    <>
                      <Typography sx={{ fontSize: 14 }}>
                        <b>
                          {r.novos
                            ? plural(r.novos, 'novo', 'novos')
                            : 'Nada novo'}
                        </b>
                        {r.novos > 0 && (
                          <>
                            {' '}
                            ({formatCurrency(r.entradas)} de entradas e{' '}
                            {formatCurrency(r.saidas)} de saídas)
                          </>
                        )}
                        {r.existentes > 0 &&
                          ` · ${plural(r.existentes, 'já estava', 'já estavam')} no sistema`}
                        {r.completados > 0 &&
                          ` · ${plural(r.completados, 'será completado', 'serão completados')} com dados deste arquivo`}
                        {r.dizimosSugeridos > 0 &&
                          ` · ${plural(r.dizimosSugeridos, 'parece dízimo', 'parecem dízimo')}, para você confirmar depois`}
                      </Typography>

                      {r.saldo && <Saldo saldo={r.saldo} />}

                      {r.possiveisRepetidos.length > 0 && (
                        <Alert severity="warning">
                          Já existe um lançamento igual a cada um destes (mesmo
                          dia, valor e pessoa), mas com outro código do banco.
                          Marque só se for outro pagamento de verdade.
                          {r.possiveisRepetidos.map((p) => (
                            <FormControlLabel
                              key={p.codigo}
                              sx={{
                                display: 'flex',
                                mt: 0.5,
                                '& .MuiFormControlLabel-label': {
                                  fontSize: 14,
                                },
                              }}
                              control={
                                <Checkbox
                                  size="small"
                                  checked={aceitos.includes(p.codigo)}
                                  onChange={(_, marcado) =>
                                    setAceitos((atual) =>
                                      marcado
                                        ? [...atual, p.codigo]
                                        : atual.filter((c) => c !== p.codigo)
                                    )
                                  }
                                />
                              }
                              label={`${dataCurta(p.dia)} · ${[
                                p.operacao,
                                p.nome,
                              ]
                                .filter(Boolean)
                                .join(' - ')} · ${formatCurrency(p.valor)}`}
                            />
                          ))}
                        </Alert>
                      )}

                      {r.lancamentos.length > 0 && (
                        <Accordion
                          disableGutters
                          elevation={0}
                          TransitionProps={{ unmountOnExit: true }}
                          sx={{
                            background: 'none',
                            '&::before': { display: 'none' },
                          }}
                        >
                          <AccordionSummary
                            expandIcon={<ExpandMore />}
                            sx={{ px: 0, fontSize: 14, fontWeight: 600 }}
                          >
                            Ver{' '}
                            {plural(
                              r.lancamentos.length,
                              'lançamento novo',
                              'lançamentos novos'
                            )}
                          </AccordionSummary>
                          <AccordionDetails
                            sx={{ p: 0, maxHeight: 320, overflow: 'auto' }}
                          >
                            {r.lancamentos.map((l, i) => (
                              <Stack
                                // a prévia não muda de ordem
                                key={i}
                                direction="row"
                                alignItems="center"
                                gap={1.5}
                                sx={{
                                  py: 0.75,
                                  pr: 1,
                                  borderTop: 1,
                                  borderColor: 'divider',
                                }}
                              >
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography
                                    noWrap
                                    title={l.descricao}
                                    sx={{ fontSize: 14 }}
                                  >
                                    {l.descricao}
                                  </Typography>
                                  <Typography
                                    sx={{ fontSize: 12 }}
                                    color="text.secondary"
                                  >
                                    {dataCurta(l.dia)} ·{' '}
                                    {l.aConfirmar
                                      ? 'Dízimo? (a confirmar)'
                                      : l.categoria === 'OFFERING'
                                        ? 'Oferta'
                                        : 'Sem categoria'}
                                  </Typography>
                                </Box>
                                <ValorDoLancamento
                                  entrada={l.tipo === 'INCOME'}
                                  valor={l.valor}
                                />
                              </Stack>
                            ))}
                          </AccordionDetails>
                        </Accordion>
                      )}
                    </>
                  )}
                </Stack>
              </Box>
            ))}
        </Stack>
      </ResponsiveModal>

      <ModalConta
        open={!!cadastrando}
        churchId={churchId}
        conta={null}
        sugestao={cadastrando}
        onClose={() => setCadastrando(null)}
        // com a conta cadastrada, a prévia passa a achar o arquivo dela
        onSalva={() => conferir(arquivos)}
      />
    </>
  );
}

export { ModalExtrato };
