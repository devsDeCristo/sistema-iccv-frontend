import { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  ButtonBase,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Block, Check, ExpandMore } from '@mui/icons-material';

import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useSalvarCategoria } from '../api';
import {
  CategoriaDaIgreja,
  DadosDaCategoria,
  TipoDeLancamento,
} from '../types';
import { CampoDeCategoria } from './campoDeCategoria';
import { CampoDeGrupo } from './campoDeGrupo';
import { EntradaOuSaida } from './entradaOuSaida';

/** As cores da planilha: claras o bastante para não brigar com o texto */
const CORES = [
  '#D9D2E9',
  '#C9DAF8',
  '#9FC5E8',
  '#6FA8DC',
  '#A4DDE6',
  '#D0E0E3',
  '#D9EAD3',
  '#EAD9C6',
  '#F9CB9C',
  '#F6B26B',
  '#C9A98A',
  '#EAD1DC',
  '#D5A6BD',
  '#B4A7D6',
  '#EA9999',
  '#E6B8AF',
  '#D8D8D8',
];

const VAZIA: DadosDaCategoria = {
  type: 'EXPENSE',
  name: '',
  description: null,
  groupId: null,
  reportLine: null,
  color: null,
  inTotals: true,
  inRemittanceBase: false,
  deductsFromId: null,
};

interface Props {
  open: boolean;
  churchId: string;
  /** null: categoria nova */
  categoria: CategoriaDaIgreja | null;
  /** para escolher a despesa de onde a entrada desconta */
  categorias: CategoriaDaIgreja[];
  tipoInicial: TipoDeLancamento;
  onClose: () => void;
}

/**
 * Cadastra ou edita uma categoria. O que quase ninguém muda (como soma no
 * relatório) fica recolhido.
 */
function ModalCategoria({
  open,
  churchId,
  categoria,
  categorias,
  tipoInicial,
  onClose,
}: Props) {
  const salvar = useSalvarCategoria();
  const [dados, setDados] = useState<DadosDaCategoria>(VAZIA);
  useEffect(() => {
    if (!open) return;
    setDados(categoria ?? { ...VAZIA, type: tipoInicial });
  }, [open, categoria, tipoInicial]);

  const mudar = (novos: Partial<DadosDaCategoria>) =>
    setDados((atuais) => ({ ...atuais, ...novos }));

  const enviar = () => {
    const texto = (valor: string | null) => valor?.trim() || null;
    salvar.mutate(
      {
        churchId,
        id: categoria?.id,
        dados: {
          // a categoria que já existe não troca de tipo
          ...(categoria ? {} : { type: dados.type }),
          name: dados.name.trim(),
          description: texto(dados.description),
          groupId: dados.groupId,
          reportLine: texto(dados.reportLine),
          color: dados.color,
          // dízimo e oferta sempre contam
          ...(categoria?.system ? {} : { inTotals: dados.inTotals }),
          inRemittanceBase: dados.inRemittanceBase,
          // trocou para saída depois de escolher: não vai
          deductsFromId: dados.type === 'INCOME' ? dados.deductsFromId : null,
        },
      },
      { onSuccess: onClose }
    );
  };

  const interruptor = (
    campo: 'inTotals' | 'inRemittanceBase',
    rotulo: string,
    ajuda: string
  ) => (
    <FormControlLabel
      sx={{ alignItems: 'flex-start', mr: 0 }}
      control={
        <Switch
          checked={dados[campo]}
          onChange={(_, ligado) => mudar({ [campo]: ligado })}
        />
      }
      label={
        <Box sx={{ pt: 0.75 }}>
          <Typography sx={{ fontSize: 14 }}>{rotulo}</Typography>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            {ajuda}
          </Typography>
        </Box>
      }
    />
  );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={categoria ? 'Editar categoria' : 'Nova categoria'}
      actions={
        <>
          <Button
            size="large"
            color="inherit"
            onClick={onClose}
            disabled={salvar.isLoading}
          >
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={salvar.isLoading || !dados.name.trim()}
          >
            {salvar.isLoading ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <EntradaOuSaida
          valor={dados.type}
          // o grupo é de um tipo só
          onChange={(type) => mudar({ type, groupId: null })}
          travado={!!categoria}
        />
        <TextField
          label="Nome"
          size="small"
          required
          fullWidth
          autoFocus={!categoria}
          value={dados.name}
          onChange={(e) => mudar({ name: e.target.value })}
          inputProps={{ maxLength: 120 }}
          placeholder={
            dados.type === 'INCOME' ? 'Oferta de missões' : 'Energia elétrica'
          }
        />
        <TextField
          label="Descrição"
          size="small"
          fullWidth
          value={dados.description ?? ''}
          onChange={(e) => mudar({ description: e.target.value })}
          inputProps={{ maxLength: 200 }}
          placeholder="Conta de luz do templo"
          helperText="Aparece na tabela em todo lançamento desta categoria. Dá para escrever outra em um lançamento só."
        />
        <CampoDeGrupo
          churchId={churchId}
          tipo={dados.type}
          valor={dados.groupId}
          onChange={(groupId) => mudar({ groupId })}
        />

        <Box role="group" aria-label="Cor">
          <Typography sx={{ fontSize: 14, mb: 1 }}>Cor</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {[null, ...CORES].map((cor) => (
              <Tooltip key={cor ?? 'sem'} title={cor ?? 'Sem cor'}>
                <ButtonBase
                  aria-label={cor ? `Cor ${cor}` : 'Sem cor'}
                  aria-pressed={dados.color === cor}
                  onClick={() => mudar({ color: cor })}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    color: cor ? '#1c1628' : 'text.secondary',
                    backgroundColor: cor ?? 'transparent',
                    border: '1px solid',
                    borderColor: cor ? 'transparent' : 'divider',
                    '&[aria-pressed=true]': {
                      outline: '2px solid',
                      outlineColor: 'primary.main',
                      outlineOffset: 2,
                    },
                  }}
                >
                  {!cor ? (
                    <Block fontSize="small" />
                  ) : (
                    dados.color === cor && <Check fontSize="small" />
                  )}
                </ButtonBase>
              </Tooltip>
            ))}
          </Box>
        </Box>

        <Accordion
          disableGutters
          elevation={0}
          sx={{
            background: 'none',
            boxShadow: 'none',
            '&::before': { display: 'none' },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMore />}
            sx={{ px: 0, fontSize: 14, fontWeight: 600 }}
          >
            Como entra no relatório
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0 }}>
            <Stack spacing={2}>
              {!categoria?.system &&
                interruptor(
                  'inTotals',
                  'Conta nos totais',
                  'Desligue para o que não é receita nem despesa: transferência entre contas, erro de operação ou dinheiro que não é da administração. Muda só o saldo da conta.'
                )}
              {dados.type === 'INCOME' &&
                interruptor(
                  'inRemittanceBase',
                  'Entra na base do repasse',
                  'Para o repasse percentual a uma convenção ou conselho.'
                )}
              {dados.type === 'INCOME' && !categoria?.system && (
                <Box>
                  <CampoDeCategoria
                    churchId={churchId}
                    tipo="EXPENSE"
                    categorias={categorias}
                    valor={dados.deductsFromId}
                    onChange={(despesa) =>
                      mudar({ deductsFromId: despesa?.id ?? null })
                    }
                    rotulo="Desconta de qual despesa"
                  />
                  <Typography
                    sx={{ fontSize: 12, mt: 0.5, mx: 1.75 }}
                    color="text.secondary"
                  >
                    Para oferta com destino certo. No relatório ela diminui essa
                    despesa, em vez de somar nas receitas.
                  </Typography>
                </Box>
              )}
              <TextField
                label="Linha do relatório"
                size="small"
                fullWidth
                value={dados.reportLine ?? ''}
                onChange={(e) => mudar({ reportLine: e.target.value })}
                inputProps={{ maxLength: 120 }}
                placeholder={dados.name || 'O próprio nome'}
                helperText="Categorias com a mesma linha somam juntas no relatório"
              />
            </Stack>
          </AccordionDetails>
        </Accordion>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalCategoria };
