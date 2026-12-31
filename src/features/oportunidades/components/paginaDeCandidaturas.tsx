import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Menu,
  MenuItem,
  Paper,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  DescriptionOutlined,
  FiberNewOutlined,
  FileDownloadOutlined,
  GridOn,
  PeopleOutline,
  PictureAsPdfOutlined,
  StarOutline,
} from '@mui/icons-material';
import FileSaver from 'file-saver';
import { toast } from 'react-toastify';

import { superficieSx } from '../../../components/listPageStyles';
import {
  buildFileName,
  exportXlsx,
} from '../../admin/events/components/exportUsers/exportFile';
import { ResumoEmFaixa } from '../../admin/tesouraria/components/resumoEmFaixa';
import {
  dataEHora,
  filtrarCandidaturas,
  SEM_FILTRO,
  temCurriculo,
} from '../candidaturas';
import { etapaDe, respostaEmTexto } from '../formulario';
import { Interessado, OportunidadeDaIgreja } from '../types';
import { DetalheDoCandidato } from './detalheDoCandidato';
import { FiltrosDasCandidaturas } from './filtrosDasCandidaturas';
import { ItemDoCandidato } from './itemDoCandidato';
import { SemVagas } from './semVagas';

const UM_DIA = 86_400_000;

/**
 * As candidaturas de uma vaga: a lista à esquerda (busca, filtros pelas
 * respostas, ordem) e o detalhe do candidato à direita, com o contato, a
 * etapa e a anotação internas, as respostas e o currículo. No celular, a
 * lista ou o detalhe.
 *
 * A mesma para o admin e para quem propôs a vaga: `caminho` é o da vaga na
 * API (`caminhoNoPainel` ou `caminhoDaProposta`). O candidato aberto fica no
 * endereço (`?candidato=<id>`).
 */
export function PaginaDeCandidaturas({
  vaga,
  caminho,
}: {
  vaga: OportunidadeDaIgreja;
  caminho: string;
}) {
  const theme = useTheme();
  const larga = useMediaQuery(theme.breakpoints.up('md'));
  const [params, setParams] = useSearchParams();
  const [filtros, setFiltros] = useState(SEM_FILTRO);
  const [menuExportar, setMenuExportar] = useState<HTMLElement | null>(null);
  const [gerando, setGerando] = useState(false);

  const todas = vaga.interests;
  const filtradas = useMemo(
    () => filtrarCandidaturas(todas, filtros),
    [todas, filtros]
  );

  // no celular, sem candidato no endereço, só a lista; na tela grande, o
  // primeiro da lista já aparece
  const pedido = params.get('candidato');
  const indice = filtradas.findIndex((c) => c.user.id === pedido);
  const aberto =
    indice >= 0 ? filtradas[indice] : larga ? filtradas[0] : undefined;
  const posicao = aberto ? filtradas.indexOf(aberto) : -1;
  const abrir = (c?: Interessado) =>
    setParams(c ? { candidato: c.user.id } : {}, { replace: true });

  const exportarPdf = async () => {
    setMenuExportar(null);
    setGerando(true);
    try {
      const [{ pdf }, { PdfCandidaturas }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('./pdfCandidaturas'),
      ]);
      const blob = await pdf(
        <PdfCandidaturas vaga={{ ...vaga, interests: filtradas }} />
      ).toBlob();
      FileSaver.saveAs(blob, buildFileName(vaga.title, 'pdf', 'candidaturas'));
    } catch {
      toast.error('Não foi possível gerar o PDF.');
    } finally {
      setGerando(false);
    }
  };

  // uma coluna por pergunta do formulário (na ordem dele), mais as respostas
  // a campos que já saíram; a anotação, interna, não vai
  const exportarExcel = () => {
    setMenuExportar(null);
    const colunas = new Map<string, string>();
    vaga.formulario.campos.forEach((c) => colunas.set(c.id, c.rotulo));
    filtradas.forEach((c) =>
      Object.entries(c.respostas).forEach(([id, r]) => {
        if (!colunas.has(id)) colunas.set(id, r.rotulo);
      })
    );
    const linhas = [
      [
        'Nome',
        'Celular',
        'E-mail',
        'Candidatou-se em',
        'Etapa',
        ...colunas.values(),
      ],
      ...filtradas.map((c) => [
        c.user.fullName,
        c.user.cellphone ?? '',
        c.user.email,
        dataEHora(c.createdAt),
        etapaDe(c.stage).rotulo,
        ...[...colunas.keys()].map((id) =>
          c.respostas[id] ? respostaEmTexto(c.respostas[id]) : ''
        ),
      ]),
    ];
    exportXlsx(linhas, buildFileName(vaga.title, 'xlsx', 'candidaturas')).catch(
      () => toast.error('Não foi possível gerar a planilha.')
    );
  };

  if (!todas.length) {
    return <SemVagas titulo="Ninguém se candidatou ainda" />;
  }

  const novas = todas.filter(
    (c) => Date.now() - new Date(c.createdAt).getTime() < UM_DIA
  );
  const detalhe = aberto && (
    <DetalheDoCandidato
      key={aberto.user.id}
      vaga={vaga}
      caminho={caminho}
      candidato={aberto}
      anterior={posicao > 0 ? () => abrir(filtradas[posicao - 1]) : undefined}
      proximo={
        posicao < filtradas.length - 1
          ? () => abrir(filtradas[posicao + 1])
          : undefined
      }
      onVoltar={larga ? undefined : () => abrir()}
    />
  );

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexWrap: { xs: 'wrap', lg: 'nowrap' },
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: { xs: 1.5, lg: 2 },
          mb: 2,
          '& > .MuiPaper-root': { flex: { xs: '1 0 100%', lg: 1 }, mb: 0 },
        }}
      >
        <ResumoEmFaixa
          itens={[
            {
              rotulo: 'Candidaturas',
              valor: String(todas.length),
              apoio: 'no total',
              icone: <PeopleOutline />,
              tom: 'neutro',
            },
            {
              rotulo: 'Com currículo',
              valor: String(todas.filter(temCurriculo).length),
              apoio: 'enviaram o PDF',
              icone: <DescriptionOutlined />,
              tom: 'certo',
            },
            {
              rotulo: 'Novas',
              valor: String(novas.length),
              apoio: 'nas últimas 24 horas',
              icone: <FiberNewOutlined />,
              tom: 'sugerido',
            },
            {
              rotulo: 'Selecionadas',
              valor: String(todas.filter((c) => c.stage === 'SELECTED').length),
              apoio: 'na etapa final',
              icone: <StarOutline />,
              tom: 'atencao',
            },
          ]}
        />
        <Button
          size="large"
          variant="contained"
          startIcon={<FileDownloadOutlined />}
          disabled={!filtradas.length || gerando}
          onClick={(e) => setMenuExportar(e.currentTarget)}
          sx={{ flex: { xs: '1 0 100%', sm: 'none' } }}
        >
          {gerando ? 'Gerando…' : `Exportar (${filtradas.length})`}
        </Button>
        <Menu
          anchorEl={menuExportar}
          open={!!menuExportar}
          onClose={() => setMenuExportar(null)}
          sx={{
            '& .MuiMenuItem-root': {
              gap: 1.5,
              minHeight: { xs: 44, lg: 36 },
              fontSize: 14,
              fontWeight: 500,
              '& svg': { fontSize: 18, color: 'primary.main' },
            },
          }}
        >
          <MenuItem onClick={exportarPdf}>
            <PictureAsPdfOutlined />
            PDF (contato e respostas)
          </MenuItem>
          <MenuItem onClick={exportarExcel}>
            <GridOn />
            Excel (uma coluna por pergunta)
          </MenuItem>
        </Menu>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(300px, 360px) minmax(0, 1fr)',
          },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {(larga || !aberto) && (
          <Paper
            component="section"
            aria-label="Candidatos"
            sx={{ ...superficieSx, minWidth: 0, overflow: 'hidden' }}
          >
            <FiltrosDasCandidaturas
              campos={vaga.formulario.campos}
              filtros={filtros}
              onChange={setFiltros}
              achadas={filtradas.length}
              total={todas.length}
            />
            <Box
              sx={{
                maxHeight: { md: 'max(320px, calc(100vh - 460px))' },
                overflowY: 'auto',
                scrollbarWidth: 'thin',
                borderTop: '1px solid',
                borderColor: 'divider',
              }}
            >
              {filtradas.map((c) => (
                <ItemDoCandidato
                  key={c.user.id}
                  candidato={c}
                  ativo={aberto?.user.id === c.user.id}
                  onAbrir={() => abrir(c)}
                />
              ))}
              {!filtradas.length && (
                <Typography
                  sx={{
                    px: 2.5,
                    py: 4,
                    fontSize: 14,
                    textAlign: 'center',
                    color: 'text.secondary',
                  }}
                >
                  Nenhuma candidatura com esses filtros.
                </Typography>
              )}
            </Box>
          </Paper>
        )}
        {detalhe ??
          (larga && (
            <Paper
              sx={{
                ...superficieSx,
                px: 2.5,
                py: 4,
                fontSize: 14,
                textAlign: 'center',
                color: 'text.secondary',
              }}
            >
              Escolha um candidato na lista.
            </Paper>
          ))}
      </Box>
    </>
  );
}
