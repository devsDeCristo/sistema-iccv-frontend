import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  InputAdornment,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import { format, isValid } from 'date-fns';
import ReactQuillEditor from '../../../components/reactQuillEditor';
import { InputDatePicker } from '../../../components/inputDatePicker';
import { superficieSx } from '../../../components/listPageStyles';
import {
  campoPadrao,
  descricaoEmHtml,
  descricaoEmTexto,
  diaDe,
  problemasDoFormulario,
} from '../formulario';
import { DadosDaOportunidade, OportunidadeDaIgreja } from '../types';
import { EditorDoFormulario } from './editorDoFormulario';
import { ImagemEscolhida } from './imagemEscolhida';
import { PassosDaVaga } from './passosDaVaga';
import { PreviaDoFormulario } from './previaDoFormulario';

/** "2026-12-31" como data local (sem o fuso empurrar para o dia anterior) */
const dataDoDia = (dia: string | null) => {
  if (!dia) return null;
  const [ano, mes, d] = dia.split('-').map(Number);
  return new Date(ano, mes - 1, d);
};

const REAIS = <InputAdornment position="start">R$</InputAdornment>;

const tituloSx = { fontSize: 16, fontWeight: 600 };

/** Cada passo entra deslizando */
const passoSx = {
  display: 'grid',
  gap: 2,
  minWidth: 0,
  '@keyframes passo-da-vaga': {
    from: { opacity: 0, transform: 'translateX(16px)' },
  },
  animation: 'passo-da-vaga .35s cubic-bezier(.22, 1, .36, 1)',
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
};

const colunasSx = (quantas: number) => ({
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr)',
    sm: 'repeat(2, minmax(0, 1fr))',
    lg: `repeat(${quantas}, minmax(0, 1fr))`,
  },
  gap: 2,
  alignItems: 'start',
});

const nova = (): DadosDaOportunidade => ({
  titulo: '',
  empresa: '',
  descricao: '',
  local: '',
  encerraEm: null,
  salario: null,
  formulario: {
    campos: [
      campoPadrao('CURRICULO'),
      campoPadrao('PRETENSAO_SALARIAL'),
      campoPadrao('MENSAGEM'),
      campoPadrao('REDE_SOCIAL', 'linkedin'),
      campoPadrao('REDE_SOCIAL', 'instagram'),
    ],
  },
});

/** O que a tela precisa de uma vaga que já existe para preencher o formulário */
export type VagaEditavel = Pick<
  OportunidadeDaIgreja,
  | 'title'
  | 'company'
  | 'description'
  | 'location'
  | 'closesAt'
  | 'salario'
  | 'formulario'
  | 'imagemUrl'
  | 'cor'
>;

interface FormularioDaVagaProps {
  /** a vaga em edição; sem ela, o formulário começa vazio (com os campos padrão) */
  inicial?: VagaEditavel;
  /**
   * Recebe os dados prontos para a API (opções vazias fora, salário em número)
   * e a imagem: `undefined` sem mudança, `File` para trocar, `null` para tirar
   */
  onEnviar: (
    dados: DadosDaOportunidade,
    imagem: File | null | undefined
  ) => void;
  onCancelar: () => void;
  ocupado: boolean;
  textoDoBotao: string;
}

/**
 * O formulário de uma vaga — a vaga em si (logo, quem oferece, salário, data
 * final, descrição) e o formulário de candidatura, com a prévia. O mesmo para
 * o admin publicar e editar e para o membro propor e editar a proposta: quem
 * usa só decide para onde vão os dados.
 */
export function FormularioDaVaga({
  inicial,
  onEnviar,
  onCancelar,
  ocupado,
  textoDoBotao,
}: FormularioDaVagaProps) {
  const [dados, setDados] = useState<DadosDaOportunidade>(nova);
  // 1: a vaga; 2: o formulário de inscrição
  const [passo, setPasso] = useState(1);
  // o botão do passo fica no fim da página: o próximo passo começa do topo
  useEffect(() => {
    document.getElementById('layout-scroll')?.scrollTo({ top: 0 });
  }, [passo]);
  // valor fixo ou faixa: a vaga com máximo abre em faixa
  const [faixa, setFaixa] = useState(false);
  // `undefined`: sem mudança; `File`: trocar; `null`: remover
  const [imagem, setImagem] = useState<File | null | undefined>(undefined);
  const previa = useMemo(
    () => (imagem ? URL.createObjectURL(imagem) : null),
    [imagem]
  );
  useEffect(() => () => void (previa && URL.revokeObjectURL(previa)), [previa]);

  useEffect(() => {
    if (!inicial) return;
    setDados({
      titulo: inicial.title,
      empresa: inicial.company,
      descricao: descricaoEmHtml(inicial.description),
      local: inicial.location ?? '',
      encerraEm: diaDe(inicial.closesAt) || null,
      salario: inicial.salario,
      formulario: inicial.formulario,
    });
    setFaixa(inicial.salario?.max !== undefined);
  }, [inicial]);

  const mudar = (parte: Partial<DadosDaOportunidade>) =>
    setDados((atual) => ({ ...atual, ...parte }));
  const salario = dados.salario ?? {};
  const faixaInvertida =
    faixa &&
    salario.min !== undefined &&
    salario.min !== '' &&
    salario.max !== undefined &&
    salario.max !== '' &&
    Number(salario.max) < Number(salario.min);
  const imagemAtual =
    imagem === null ? null : (previa ?? inicial?.imagemUrl ?? null);

  const problemasDaVaga = [
    !dados.titulo.trim() && 'dê um título à vaga',
    !dados.empresa.trim() && 'diga quem oferece',
    !descricaoEmTexto(dados.descricao).trim() && 'descreva a vaga',
    faixaInvertida && 'o salário máximo é menor que o inicial',
  ].filter(Boolean) as string[];
  // no último passo vale tudo, a vaga e o formulário
  const problemas =
    passo === 1
      ? problemasDaVaga
      : [...problemasDaVaga, ...problemasDoFormulario(dados.formulario.campos)];

  const enviar = () =>
    onEnviar(
      {
        ...dados,
        // linhas vazias das opções ficam para trás
        formulario: {
          campos: dados.formulario.campos.map((c) =>
            c.opcoes ? { ...c, opcoes: c.opcoes.filter((o) => o.trim()) } : c
          ),
        },
        salario:
          salario.min === undefined || salario.min === ''
            ? null
            : {
                min: Number(salario.min),
                ...(faixa &&
                  salario.max !== undefined &&
                  salario.max !== '' && { max: Number(salario.max) }),
              },
      },
      imagem
    );

  const irPara = (novo: number) =>
    // o formulário só com a vaga completa
    setPasso(novo === 2 && problemasDaVaga.length > 0 ? 1 : novo);

  return (
    <Paper
      sx={{ ...superficieSx, display: 'grid', gap: 2.5, p: { xs: 2, sm: 2.5 } }}
    >
      <PassosDaVaga atual={passo} onPasso={irPara} />

      {passo === 1 && (
        <Box key="vaga" sx={passoSx}>
          <Typography component="h3" sx={tituloSx}>
            A vaga
          </Typography>
          <ImagemEscolhida
            company={dados.empresa}
            imagemUrl={imagemAtual}
            cor={imagem === undefined ? inicial?.cor : null}
            onEscolher={setImagem}
            onRemover={() => setImagem(inicial?.imagemUrl ? null : undefined)}
          />
          <TextField
            label="Vaga"
            placeholder="Ex.: Auxiliar administrativo"
            value={dados.titulo}
            onChange={(e) => mudar({ titulo: e.target.value })}
            required
            inputProps={{ maxLength: 120 }}
          />
          <Box sx={colunasSx(2)}>
            <TextField
              label="Quem oferece"
              placeholder="A própria igreja ou a empresa de um membro"
              value={dados.empresa}
              onChange={(e) => mudar({ empresa: e.target.value })}
              required
              inputProps={{ maxLength: 120 }}
            />
            <TextField
              label="Local"
              placeholder="Cidade, bairro ou “Remoto”"
              value={dados.local}
              onChange={(e) => mudar({ local: e.target.value })}
              inputProps={{ maxLength: 120 }}
            />
          </Box>
          <Box sx={colunasSx(faixa ? 4 : 3)}>
            <Box>
              <Typography
                id="tipo-de-salario"
                sx={{ mb: 0.5, fontSize: 14, fontWeight: 500, lineHeight: 1.4 }}
              >
                Salário (opcional)
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={faixa ? 'faixa' : 'fixo'}
                onChange={(_, valor) => {
                  if (!valor) return;
                  setFaixa(valor === 'faixa');
                  // o fixo não tem máximo: ele não vai junto
                  if (valor === 'fixo')
                    mudar({ salario: { min: salario.min } });
                }}
                aria-labelledby="tipo-de-salario"
                sx={{
                  '& .MuiToggleButton-root': { minHeight: { xs: 44, lg: 40 } },
                }}
              >
                <ToggleButton value="fixo">Valor fixo</ToggleButton>
                <ToggleButton value="faixa">Faixa</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <TextField
              label={faixa ? 'De' : 'Salário'}
              type="number"
              value={salario.min ?? ''}
              onChange={(e) =>
                mudar({ salario: { ...salario, min: e.target.value } })
              }
              inputProps={{ min: 0, step: 50 }}
              InputProps={{ startAdornment: REAIS }}
              helperText="Vazio: não aparece"
            />
            {faixa && (
              <TextField
                label="Até"
                type="number"
                value={salario.max ?? ''}
                onChange={(e) =>
                  mudar({ salario: { ...salario, max: e.target.value } })
                }
                inputProps={{ min: 0, step: 50 }}
                InputProps={{ startAdornment: REAIS }}
                error={faixaInvertida}
                helperText={faixaInvertida && 'Menor que o valor inicial'}
              />
            )}
            <InputDatePicker
              label="Candidaturas até"
              value={dataDoDia(dados.encerraEm)}
              onChange={(dia) =>
                mudar({
                  encerraEm:
                    dia && isValid(dia) ? format(dia, 'yyyy-MM-dd') : null,
                })
              }
              disablePast
              slotProps={{
                field: { clearable: true },
                textField: {
                  helperText: 'Opcional. Depois do dia, encerra sozinha',
                },
              }}
            />
          </Box>
          <Box>
            <Typography
              sx={{ mb: 0.5, fontSize: 14, fontWeight: 500, lineHeight: 1.4 }}
            >
              Descrição *{' '}
              <Box
                component="span"
                sx={{ fontWeight: 400, color: 'text.secondary' }}
              >
                atividades, requisitos, horário, benefícios…
              </Box>
            </Typography>
            <ReactQuillEditor
              value={dados.descricao}
              onChange={(html: string) => mudar({ descricao: html })}
            />
          </Box>
        </Box>
      )}

      {/* no celular a prévia desce para baixo do editor */}
      {passo === 2 && (
        <Box
          key="formulario"
          sx={{
            ...passoSx,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 1fr) minmax(300px, 380px)',
            },
            gap: 2.5,
            alignItems: 'start',
          }}
        >
          <Box>
            <Typography component="h3" sx={{ ...tituloSx, mb: 1.5 }}>
              Formulário de candidatura
            </Typography>
            <EditorDoFormulario
              campos={dados.formulario.campos}
              onChange={(campos) => mudar({ formulario: { campos } })}
            />
          </Box>
          {/* top conta a partir do #layout-scroll, que já fica abaixo da appbar */}
          <Box
            component="aside"
            sx={{ position: { md: 'sticky' }, top: 16, minWidth: 0 }}
          >
            <PreviaDoFormulario campos={dados.formulario.campos} />
          </Box>
        </Box>
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          gap: 1,
          '& .MuiButton-root': { flex: { xs: 1, sm: 'none' } },
        }}
      >
        {problemas.length > 0 && (
          <Typography
            role="status"
            sx={{
              flex: { xs: '1 0 100%', sm: '1 1 200px' },
              pr: { sm: 0.5 },
              fontSize: 13,
              textAlign: { sm: 'right' },
              color: 'text.secondary',
            }}
          >
            Falta: {problemas.join('; ')}
          </Typography>
        )}
        <Button
          size="large"
          onClick={passo === 1 ? onCancelar : () => setPasso(1)}
          disabled={ocupado}
        >
          {passo === 1 ? 'Cancelar' : 'Voltar'}
        </Button>
        <Button
          size="large"
          variant="contained"
          disabled={problemas.length > 0 || ocupado}
          onClick={passo === 1 ? () => setPasso(2) : enviar}
          endIcon={passo === 1 ? <ArrowForward /> : undefined}
        >
          {passo === 1 ? 'Próximo' : ocupado ? 'Salvando…' : textoDoBotao}
        </Button>
      </Box>
    </Paper>
  );
}
