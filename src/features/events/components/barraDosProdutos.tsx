import { Box, Button, Typography, useTheme } from '@mui/material';
import { LocalMallOutlined } from '@mui/icons-material';
import { CORES_DO_MODULO } from '../../../constants/coresDosModulos';
import { formatCurrency } from '../../../utils';
import { emItens } from '../sacola';
import { Sacola } from '../useSacola';
import { barraPresa } from './barraPresa';
import { BotaoEnviando } from './botaoEnviando';
import { IconeDaSacola } from './iconeDaSacola';

interface BarraDosProdutosProps {
  sacola: Sacola;
  /** A frase da taxa de serviço, quando há o que pagar pelo site */
  taxa: string | null;
  textoSeguir: string;
  enviando: boolean;
  onSeguir: () => void;
  onRecusar: () => void;
}

/** A sacola no pé da etapa dos produtos: quanto deu e os dois caminhos */
function BarraDosProdutos({
  sacola: { unidades, total },
  taxa,
  textoSeguir,
  enviando,
  onSeguir,
  onRecusar,
}: BarraDosProdutosProps) {
  const doModulo =
    CORES_DO_MODULO.eventos[
      useTheme().palette.mode === 'dark' ? 'escuro' : 'claro'
    ];
  const altura = { xs: 44, lg: 40 };

  return (
    <Box component="section" aria-label="Sacola" sx={barraPresa}>
      <IconeDaSacola
        Icone={LocalMallOutlined}
        unidades={unidades}
        sx={{
          display: { xs: 'none', sm: 'grid' },
          backgroundColor: `color-mix(in srgb, ${doModulo.secundaria} 15%, transparent)`,
          color: doModulo.primaria,
        }}
      />
      <Box
        aria-live="polite"
        sx={{
          display: { xs: 'flex', sm: 'block' },
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flex: { xs: '1 0 100%', sm: '1 1 0' },
          minWidth: 0,
          px: { xs: 0.75, sm: 0.5 },
          pt: { xs: 0.5, sm: 0 },
          lineHeight: 1.25,
        }}
      >
        <Typography
          sx={{ fontSize: { xs: 14, lg: 13 }, color: 'text.secondary' }}
        >
          {unidades ? emItens(unidades) : 'Sua sacola está vazia'}
        </Typography>
        <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>
          {formatCurrency(total)}
        </Typography>
        {taxa && (
          <Typography
            sx={{
              flex: '1 0 100%',
              fontSize: 12,
              lineHeight: 1.3,
              color: 'text.secondary',
            }}
          >
            {taxa}
          </Typography>
        )}
      </Box>
      <Button
        disabled={enviando}
        onClick={onRecusar}
        sx={{ flex: { xs: 1, sm: 'none' }, minHeight: altura, px: 2 }}
      >
        Não, obrigado
      </Button>
      <BotaoEnviando
        disabled={unidades === 0}
        enviando={enviando}
        onClick={onSeguir}
        sx={{
          flex: { xs: 1, sm: 'none' },
          minWidth: { sm: 172 },
          minHeight: altura,
        }}
      >
        {textoSeguir}
      </BotaoEnviando>
    </Box>
  );
}

export { BarraDosProdutos };
