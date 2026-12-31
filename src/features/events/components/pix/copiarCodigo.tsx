import { useState } from 'react';
import { Box, Button } from '@mui/material';
import {
  Check,
  ContentCopy,
  PixOutlined,
  QrCodeScanner,
  Smartphone,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

const PASSOS = [
  { Icone: Smartphone, texto: 'Abra o app do seu banco' },
  { Icone: PixOutlined, texto: 'Escolha pagar com Pix' },
  {
    Icone: QrCodeScanner,
    texto: 'Leia o QR Code, ou cole o código no Pix Copia e Cola',
  },
];

/** Como se paga, o copia e cola e o botão que o copia */
function CopiarCodigo({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // navegador sem permissão de área de transferência: o código continua
      // visível na tela para copiar na mão
      toast.info('Selecione o código e copie manualmente.');
    }
  };

  const styles = {
    passos: {
      display: 'grid',
      gridTemplateColumns: { sm: 'repeat(3, minmax(0, 1fr))' },
      gap: { xs: 1, sm: 2 },
      m: 0,
      p: 0,
      listStyle: 'none',
      '& li': {
        display: 'grid',
        gridTemplateColumns: '36px minmax(0, 1fr)',
        alignItems: 'center',
        gap: 1.25,
        fontSize: 14,
        lineHeight: 1.35,
      },
      '& svg': {
        boxSizing: 'border-box',
        width: 36,
        height: 36,
        p: 1,
        borderRadius: '11px',
        backgroundColor: 'color-mix(in srgb, var(--modulo) 13%, transparent)',
        color: 'var(--moduloForte)',
      },
    },
    codigo: {
      maxHeight: 68,
      overflowY: 'auto',
      p: 1.5,
      borderRadius: '10px',
      border: '1px dashed',
      borderColor: copiado ? 'success.main' : 'border',
      backgroundColor: 'background.hover',
      font: "500 13px/1.5 ui-monospace, 'DejaVu Sans Mono', Menlo, monospace",
      color: 'text.secondary',
      wordBreak: 'break-all',
      userSelect: 'all',
      transition: 'border-color .25s',
    },
    botao: {
      minHeight: { xs: 52, sm: 44, lg: 40 },
      // no celular o botão acompanha a tela até o fim do cartão
      position: { xs: 'sticky', sm: 'static' },
      zIndex: 2,
      bottom: 10,
    },
  };

  return (
    <>
      <Box component="ol" sx={styles.passos}>
        {PASSOS.map(({ Icone, texto }) => (
          <li key={texto}>
            <Icone />
            {texto}
          </li>
        ))}
      </Box>
      <Box tabIndex={0} aria-label="Código Pix Copia e Cola" sx={styles.codigo}>
        {codigo}
      </Box>
      <Button
        variant="contained"
        color={copiado ? 'success' : 'primary'}
        startIcon={copiado ? <Check /> : <ContentCopy />}
        onClick={copiar}
        sx={styles.botao}
      >
        {copiado ? 'Código copiado' : 'Copiar código Pix'}
      </Button>
    </>
  );
}

export { CopiarCodigo };
