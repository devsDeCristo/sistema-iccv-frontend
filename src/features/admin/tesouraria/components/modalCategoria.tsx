import { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Autocomplete,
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
  group: null,
  reportLine: null,
  color: null,
  inTotals: true,
  administrative: true,
  inRemittanceBase: false,
};

interface Props {
  open: boolean;
  churchId: string;
  /** null: categoria nova */
  categoria: CategoriaDaIgreja | null;
  tipoInicial: TipoDeLancamento;
  /** para sugerir os grupos que já existem */
  categorias: CategoriaDaIgreja[];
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
  tipoInicial,
  categorias,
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
  const grupos = [
    ...new Set(
      categorias
        .filter((c) => c.type === dados.type && c.group)
        .map((c) => c.group as string)
    ),
  ].sort((a, b) => a.localeCompare(b));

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
          group: texto(dados.group),
          reportLine: texto(dados.reportLine),
          color: dados.color,
          inTotals: dados.inTotals,
          administrative: dados.administrative,
          inRemittanceBase: dados.inRemittanceBase,
        },
      },
      { onSuccess: onClose }
    );
  };

  const interruptor = (
    campo: 'inTotals' | 'administrative' | 'inRemittanceBase',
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
          onChange={(type) => mudar({ type })}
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
        <Autocomplete
          freeSolo
          size="small"
          options={grupos}
          value={dados.group}
          inputValue={dados.group ?? ''}
          onInputChange={(_, group) => mudar({ group })}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Grupo"
              placeholder="Despesas gerais"
              helperText="Junta as parecidas na busca e no relatório"
            />
          )}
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
              {interruptor(
                'inTotals',
                'Conta como receita ou despesa',
                'Desligue para transferência entre contas: muda o saldo da conta, e não o resultado.'
              )}
              {interruptor(
                'administrative',
                'É dinheiro da administração',
                'Desligue para valores de terceiros ou de projetos: aparecem à parte.'
              )}
              {dados.type === 'INCOME' &&
                interruptor(
                  'inRemittanceBase',
                  'Entra na base do repasse',
                  'Para o repasse percentual a uma convenção ou conselho.'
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
