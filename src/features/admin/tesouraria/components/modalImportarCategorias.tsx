import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Download, UploadFile } from '@mui/icons-material';
import FileSaver from 'file-saver';
import { toast } from 'react-toastify';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useImportarCategorias } from '../api';
import { ROTULO_DO_TIPO } from '../constants';
import { lerTexto } from '../extrato';
import { ResultadoDasCategorias } from '../types';
import { segmentadoSx } from './estilos';

type OQue = 'categorias' | 'grupos';

/** O que muda na janela entre um CSV e o outro */
const TIPOS: Record<
  OQue,
  { rotulo: string; ajuda: string; feito: string; modelo: string[] }
> = {
  categorias: {
    rotulo: 'Categorias',
    ajuda:
      'O resto é opcional. Grupo que não existe é criado junto. “conta_nos_totais” em não é para o que não é receita nem despesa: transferência entre contas, erro de operação ou dinheiro que não é da administração. “desconta_de” é o nome da despesa que uma oferta destinada paga.',
    feito: 'categorias cadastradas',
    modelo: [
      'nome;tipo;grupo;descricao;cor;ativa;conta_nos_totais;entra_na_base_do_repasse;desconta_de',
      'Oferta para energia elétrica;Entrada;Receitas especiais;;#A4DDE6;sim;sim;não;Energia elétrica',
      'Energia elétrica;Saída;Despesas gerais;Conta de luz do templo;#9FC5E8;sim;sim;não;',
      'Depósito bancário (saída);Saída;Bancos conta movimento;Transferência entre contas;#E6B8AF;sim;não;não;',
      'Despesa não administrativa;Saída;Não administrativas;;#D8D8D8;sim;não;não;',
    ],
  },
  grupos: {
    rotulo: 'Grupos',
    ajuda:
      'Descrição e “ativo” são opcionais. O grupo desligado some das escolhas, e as categorias dele continuam nele.',
    feito: 'grupos cadastrados',
    modelo: [
      'nome;tipo;descricao;ativo',
      'Receitas especiais;Entrada;Ofertas com destino certo;sim',
      'Despesas gerais;Saída;Contas da casa, aluguéis e materiais;sim',
      'Bancos conta movimento;Saída;Transferências entre contas da igreja;sim',
    ],
  },
};

interface Props {
  open: boolean;
  churchId: string;
  onClose: () => void;
}

/** Cadastra várias categorias ou grupos por CSV, com prévia antes de gravar */
function ModalImportarCategorias({ open, churchId, onClose }: Props) {
  const importar = useImportarCategorias();
  const [oQue, setOQue] = useState<OQue>('categorias');
  const tipo = TIPOS[oQue];
  const [arquivo, setArquivo] = useState<{
    nome: string;
    conteudo: string;
  } | null>(null);
  const [previa, setPrevia] = useState<ResultadoDasCategorias | null>(null);

  const limpar = () => {
    setArquivo(null);
    setPrevia(null);
  };
  const fechar = () => {
    limpar();
    onClose();
  };

  const abrir = async (escolhido: File | undefined) => {
    if (!escolhido) return;
    const conteudo = await lerTexto(escolhido).catch(() => null);
    if (conteudo === null) {
      toast.error('Não consegui abrir o arquivo. Tente escolher de novo.');
      return;
    }
    setPrevia(null);
    setArquivo({ nome: escolhido.name, conteudo });
    importar.mutate(
      { churchId, oQue, conteudo, gravar: false },
      { onSuccess: setPrevia }
    );
  };

  const enviar = () =>
    arquivo &&
    importar.mutate(
      { churchId, oQue, conteudo: arquivo.conteudo, gravar: true },
      {
        onSuccess: (r) => {
          toast.success(
            `${r.novas.length} ${tipo.feito}` +
              (r.gruposNovos.length
                ? ` · ${r.gruposNovos.length} grupos criados`
                : '') +
              (r.atualizadas ? ` · ${r.atualizadas} já existiam e mudaram` : '')
          );
          fechar();
        },
      }
    );

  const mudancas = previa ? previa.novas.length + previa.atualizadas : 0;

  return (
    <ResponsiveModal
      open={open}
      onClose={fechar}
      disableClose={importar.isLoading}
      maxWidth="sm"
      fullWidth
      title="Importar CSV"
      actions={
        <>
          <Button
            size="large"
            color="inherit"
            onClick={fechar}
            disabled={importar.isLoading}
          >
            Cancelar
          </Button>
          {previa && (
            <Button
              size="large"
              variant="contained"
              onClick={enviar}
              disabled={importar.isLoading || !mudancas}
            >
              {mudancas ? `Importar ${mudancas}` : 'Nada a importar'}
            </Button>
          )}
        </>
      }
    >
      <Stack spacing={2}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          aria-label="O que importar"
          value={oQue}
          disabled={importar.isLoading}
          onChange={(_, novo: OQue | null) => {
            if (!novo) return;
            // o arquivo escolhido era do outro
            limpar();
            setOQue(novo);
          }}
          sx={segmentadoSx}
        >
          {(Object.keys(TIPOS) as OQue[]).map((t) => (
            <ToggleButton key={t} value={t}>
              {TIPOS[t].rotulo}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary">
          Um CSV com as colunas <b>nome</b> e <b>tipo</b> (Entrada ou Saída).
          {tipo.ajuda} O que já existe é atualizado, e nada é apagado.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
          <Button
            component="label"
            variant="outlined"
            size="large"
            startIcon={<UploadFile />}
            disabled={importar.isLoading}
          >
            {arquivo ? 'Trocar arquivo' : 'Escolher arquivo (.csv)'}
            <input
              hidden
              type="file"
              accept=".csv"
              onChange={(e) => {
                abrir(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </Button>
          <Button
            size="large"
            startIcon={<Download />}
            onClick={() =>
              FileSaver.saveAs(
                // a marca faz o Excel abrir os acentos certos
                new Blob([`\uFEFF${tipo.modelo.join('\r\n')}`], {
                  type: 'text/csv;charset=utf-8',
                }),
                `modelo-de-${oQue}.csv`
              )
            }
          >
            Baixar modelo de {tipo.rotulo.toLowerCase()}
          </Button>
        </Stack>

        {importar.isLoading && <LinearProgress />}

        {previa && arquivo && (
          <>
            <Typography sx={{ fontSize: 14 }}>
              {arquivo.nome}: <b>{previa.novas.length} a cadastrar</b>
              {previa.atualizadas > 0 && ` · ${previa.atualizadas} a atualizar`}
              {previa.iguais > 0 && ` · ${previa.iguais} já estavam iguais`}
            </Typography>
            {previa.gruposNovos.length > 0 && (
              <Alert severity="info">
                Estes grupos ainda não existem e serão criados:{' '}
                {previa.gruposNovos
                  .map((g) => `${g.name} (${ROTULO_DO_TIPO[g.type]})`)
                  .join(', ')}
                .
              </Alert>
            )}
            {previa.problemas.length > 0 && (
              <Alert severity="warning">
                Estas linhas ficam de fora:
                {previa.problemas.slice(0, 20).map((p) => (
                  <div key={p.linha}>
                    Linha {p.linha}
                    {p.nome && ` (${p.nome})`}: {p.motivo.toLowerCase()}
                  </div>
                ))}
                {previa.problemas.length > 20 &&
                  `e mais ${previa.problemas.length - 20}`}
              </Alert>
            )}
            {previa.novas.length > 0 && (
              <Box
                sx={{
                  maxHeight: 280,
                  overflow: 'auto',
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 3,
                }}
              >
                {previa.novas.map((c, i) => (
                  <Stack
                    key={`${c.type}${c.name}`}
                    direction="row"
                    justifyContent="space-between"
                    gap={2}
                    sx={{
                      px: 2,
                      py: 0.75,
                      fontSize: 14,
                      borderTop: i ? 1 : 0,
                      borderColor: 'divider',
                    }}
                  >
                    <span>{c.name}</span>
                    <Box component="span" sx={{ color: 'text.secondary' }}>
                      {ROTULO_DO_TIPO[c.type]}
                    </Box>
                  </Stack>
                ))}
              </Box>
            )}
          </>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalImportarCategorias };
