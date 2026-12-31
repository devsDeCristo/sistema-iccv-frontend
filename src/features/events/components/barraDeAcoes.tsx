import { ReactNode } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { barraPresa } from './barraPresa';
import { BotaoEnviando } from './botaoEnviando';

interface BarraDeAcoesProps {
  textoVoltar: string;
  onVoltar: () => void;
  /** O id do formulário que o botão principal envia */
  formulario: string;
  principal: string;
  disabled: boolean;
  enviando: boolean;
  /** O total até agora, ou "Sua escolha"; só no celular */
  valor: string;
  onVerResumo: () => void;
  aviso?: ReactNode;
}

/** Voltar e seguir, presos no pé da tela. No celular, também o total */
function BarraDeAcoes({
  textoVoltar,
  onVoltar,
  formulario,
  principal,
  disabled,
  enviando,
  valor,
  onVerResumo,
  aviso,
}: BarraDeAcoesProps) {
  const altura = { xs: 44, lg: 40 };

  return (
    <Box sx={{ ...barraPresa, flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
      <Button
        variant="outlined"
        startIcon={<ArrowBack />}
        aria-label={textoVoltar}
        disabled={enviando}
        onClick={onVoltar}
        sx={{
          minHeight: altura,
          minWidth: { xs: 46, sm: 0 },
          px: { xs: 0, sm: 2 },
          '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 }, ml: 0 },
        }}
      >
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
          {textoVoltar}
        </Box>
      </Button>

      <ButtonBase
        onClick={onVerResumo}
        sx={{
          display: { xs: 'block', lg: 'none' },
          flex: 1,
          minWidth: 0,
          minHeight: altura,
          px: 1,
          borderRadius: '8px',
          textAlign: 'left',
          lineHeight: 1.25,
          '& b': { display: 'block', fontSize: 16, fontWeight: 700 },
          '& span': {
            fontSize: 13,
            fontWeight: 600,
            color: 'primary.main',
          },
        }}
      >
        <b>{valor}</b>
        <span>Ver resumo</span>
      </ButtonBase>

      {aviso && (
        <Typography
          sx={{
            flex: { xs: '1 0 100%', lg: 1 },
            order: { xs: -1, lg: 0 },
            px: { xs: 1, lg: 0 },
            pt: { xs: 0.5, lg: 0 },
            textAlign: { lg: 'right' },
            fontSize: 13,
            lineHeight: 1.35,
            color: 'text.secondary',
          }}
        >
          {aviso}
        </Typography>
      )}

      <BotaoEnviando
        type="submit"
        form={formulario}
        disabled={disabled}
        enviando={enviando}
        sx={{
          ml: { lg: aviso ? 0 : 'auto' },
          minWidth: { sm: 172 },
          minHeight: altura,
        }}
      >
        {principal}
      </BotaoEnviando>
    </Box>
  );
}

export { BarraDeAcoes };
