import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Stack,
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

const MODELO = [
  'nome;tipo;descricao;grupo;cor;entra_no_balanco;administrativa',
  'Energia elétrica;Saída;Conta de luz do templo;Despesas gerais;#9FC5E8;sim;sim',
  'Oferta de missões;Entrada;;Ofertas especiais;#A4DDE6;sim;sim',
  'Depósito bancário (saída);Saída;Transferência entre contas;Transferências;#E6B8AF;não;sim',
].join('\r\n');

interface Props {
  open: boolean;
  churchId: string;
  onClose: () => void;
}

/** Cadastra várias categorias de uma vez, por CSV, com prévia antes de gravar */
function ModalImportarCategorias({ open, churchId, onClose }: Props) {
  const importar = useImportarCategorias();
  const [arquivo, setArquivo] = useState<{
    nome: string;
    conteudo: string;
  } | null>(null);
  const [previa, setPrevia] = useState<ResultadoDasCategorias | null>(null);

  const fechar = () => {
    setArquivo(null);
    setPrevia(null);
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
      { churchId, conteudo, gravar: false },
      { onSuccess: setPrevia }
    );
  };

  const enviar = () =>
    arquivo &&
    importar.mutate(
      { churchId, conteudo: arquivo.conteudo, gravar: true },
      {
        onSuccess: (r) => {
          toast.success(
            `${r.novas.length} categorias cadastradas` +
              (r.atualizadas ? ` · ${r.atualizadas} atualizadas` : '')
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
      title="Importar categorias"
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
        <Typography variant="body2" color="text.secondary">
          Um CSV com as colunas <b>nome</b> e <b>tipo</b> (Entrada ou Saída).
          Descrição, grupo e cor são opcionais. A categoria que já existe é
          atualizada, e nenhuma é apagada.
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
                new Blob([`\uFEFF${MODELO}`], {
                  type: 'text/csv;charset=utf-8',
                }),
                'modelo-de-categorias.csv'
              )
            }
          >
            Baixar modelo
          </Button>
        </Stack>

        {importar.isLoading && <LinearProgress />}

        {previa && arquivo && (
          <>
            <Typography sx={{ fontSize: 14 }}>
              {arquivo.nome}: <b>{previa.novas.length} novas</b>
              {previa.atualizadas > 0 && ` · ${previa.atualizadas} atualizadas`}
              {previa.iguais > 0 && ` · ${previa.iguais} já estavam iguais`}
            </Typography>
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
