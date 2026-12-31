import { ReactNode } from 'react';
import {
  alpha,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';
import { PictureAsPdfOutlined, UploadFileOutlined } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { CURRICULO_MAXIMO_BYTES, LIMITES, REDES } from '../formulario';
import { Campo } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any -- o valor muda de forma com o tipo do campo */

/** A pergunta com mais de um controle embaixo: o arquivo, a faixa, as opções */
function Pergunta({ campo, children }: { campo: Campo; children: ReactNode }) {
  return (
    <Box
      component="fieldset"
      sx={{ display: 'grid', gap: 1, minWidth: 0, m: 0, p: 0, border: 0 }}
    >
      <Box
        component="legend"
        sx={{ mb: 1, p: 0, fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}
      >
        {campo.rotulo}
        {campo.obrigatorio && ' *'}
      </Box>
      {children}
    </Box>
  );
}

/** Uma opção por linha, e a linha toda marca */
const opcaoSx = {
  gap: 0.5,
  minHeight: { xs: 44, lg: 36 },
  m: 0,
  pr: 1,
  borderRadius: 2,
  '&:hover': { backgroundColor: 'background.hover' },
  '& .MuiFormControlLabel-label': { fontSize: 14, fontWeight: 500 },
  '& .MuiCheckbox-root, & .MuiRadio-root': { p: 1 },
};

/** Um campo do formulário, pelo tipo */
export function CampoDoFormulario({
  campo,
  valor,
  onChange,
  curriculo,
  onCurriculo,
}: {
  campo: Campo;
  valor: any;
  onChange: (v: any) => void;
  curriculo: File | null;
  onCurriculo: (f: File | null) => void;
}) {
  const rotulo = campo.rotulo;
  const required = campo.obrigatorio;

  switch (campo.tipo) {
    case 'CURRICULO':
      return (
        <Pergunta campo={campo}>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 1.5,
              rowGap: 1,
              p: 1.5,
              border: '1px dashed',
              borderColor: 'border',
              borderRadius: '10px',
              backgroundColor: ({ palette }) =>
                alpha(palette.secondary.main, 0.04),
            }}
          >
            <Button
              component="label"
              variant="outlined"
              startIcon={
                curriculo ? <PictureAsPdfOutlined /> : <UploadFileOutlined />
              }
              sx={{ backgroundColor: 'background.paper' }}
            >
              {curriculo ? 'Trocar arquivo' : 'Escolher PDF'}
              <input
                hidden
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const arquivo = e.target.files?.[0] ?? null;
                  e.target.value = '';
                  if (arquivo && arquivo.type !== 'application/pdf') {
                    toast.error('O currículo tem que ser um PDF');
                  } else if (arquivo && arquivo.size > CURRICULO_MAXIMO_BYTES) {
                    toast.error('O currículo vai até 5 MB');
                  } else onCurriculo(arquivo);
                }}
              />
            </Button>
            <Typography
              sx={{
                fontSize: curriculo ? 14 : 13,
                fontWeight: curriculo ? 600 : 400,
                color: curriculo ? 'text.primary' : 'text.secondary',
                overflowWrap: 'anywhere',
              }}
            >
              {curriculo ? curriculo.name : 'PDF, até 5 MB'}
            </Typography>
          </Box>
        </Pergunta>
      );
    case 'PRETENSAO_SALARIAL': {
      const faixa = valor ?? {};
      const numero = (chave: 'min' | 'max', rotuloDoCampo: string) => (
        <TextField
          label={rotuloDoCampo}
          type="number"
          value={faixa[chave] ?? ''}
          onChange={(e) => onChange({ ...faixa, [chave]: e.target.value })}
          inputProps={{ min: 0, step: 50 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">R$</InputAdornment>
            ),
          }}
        />
      );
      return (
        <Pergunta campo={campo}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 1.5,
            }}
          >
            {numero('min', 'Valor (ou mínimo)')}
            {numero('max', 'Máximo (opcional)')}
          </Box>
        </Pergunta>
      );
    }
    case 'MENSAGEM':
    case 'TEXTO': {
      const limite =
        campo.tipo === 'MENSAGEM' ? LIMITES.mensagem : LIMITES.texto;
      return (
        <TextField
          label={rotulo}
          InputLabelProps={{ required, sx: { fontWeight: 600 } }}
          placeholder={
            campo.tipo === 'MENSAGEM'
              ? 'Conte quem você é e por que quer a vaga'
              : undefined
          }
          value={valor ?? ''}
          onChange={(e) => onChange(e.target.value)}
          inputProps={{ maxLength: limite }}
          helperText={`${(valor ?? '').length}/${limite}`}
          FormHelperTextProps={{ sx: { textAlign: 'right' } }}
          multiline
          minRows={campo.tipo === 'MENSAGEM' ? 4 : 2}
        />
      );
    }
    case 'REDE_SOCIAL':
      return (
        <TextField
          label={rotulo}
          InputLabelProps={{ required, sx: { fontWeight: 600 } }}
          placeholder={campo.rede ? REDES[campo.rede].placeholder : undefined}
          value={valor ?? ''}
          onChange={(e) => onChange(e.target.value)}
          inputProps={{ maxLength: 300, inputMode: 'url' }}
        />
      );
    case 'SELECAO':
      return (
        <TextField
          select
          label={rotulo}
          InputLabelProps={{ required, sx: { fontWeight: 600 } }}
          value={valor ?? ''}
          onChange={(e) => onChange(e.target.value)}
        >
          {!required && (
            <MenuItem value="">
              <em>Nenhuma</em>
            </MenuItem>
          )}
          {campo.opcoes?.map((o) => (
            <MenuItem key={o} value={o}>
              {o}
            </MenuItem>
          ))}
        </TextField>
      );
    case 'OPCAO_UNICA':
      return (
        <Pergunta campo={campo}>
          <RadioGroup
            aria-label={rotulo}
            value={valor ?? ''}
            onChange={(e) => onChange(e.target.value)}
          >
            {campo.opcoes?.map((o) => (
              <FormControlLabel
                key={o}
                value={o}
                control={<Radio />}
                label={o}
                sx={opcaoSx}
              />
            ))}
          </RadioGroup>
        </Pergunta>
      );
    case 'CAIXAS': {
      const marcadas: string[] = valor ?? [];
      return (
        <Pergunta campo={campo}>
          <Box sx={{ display: 'grid' }}>
            {campo.opcoes?.map((o) => (
              <FormControlLabel
                key={o}
                label={o}
                sx={opcaoSx}
                control={
                  <Checkbox
                    checked={marcadas.includes(o)}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [...marcadas, o]
                          : marcadas.filter((m) => m !== o)
                      )
                    }
                  />
                }
              />
            ))}
          </Box>
        </Pergunta>
      );
    }
  }
}
