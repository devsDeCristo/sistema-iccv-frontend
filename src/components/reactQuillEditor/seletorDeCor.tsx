import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  InputBase,
  Popover,
  Stack,
  Typography,
} from '@mui/material';
import { HexColorPicker } from 'react-colorful';
import { ehCorHex, paraHex } from '../../features/admin/events/eventColors';

/** Atalhos embaixo do seletor: um clique escolhe, sem precisar arrastar */
const CORES_RAPIDAS = [
  '#000000',
  '#444444',
  '#888888',
  '#FFFFFF',
  '#E60000',
  '#FF9900',
  '#FFFF00',
  '#008A00',
  '#0066CC',
  '#9933FF',
  '#F06666',
  '#66B966',
  '#66A3E0',
  '#C285FF',
];

const paraRgb = (hex: string) =>
  [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16));

/**
 * A cor que o trecho já tem, em hex. O navegador devolve o estilo como
 * `rgb(37, 99, 235)` mesmo quando o Quill gravou `#2563EB`; sem cor (ou num
 * formato que não dá para ler), começa no preto.
 */
const corEmHex = (cor?: string | false) => {
  if (typeof cor !== 'string') return '#000000';
  if (ehCorHex(cor)) return cor.toUpperCase();
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(cor);
  return rgb ? paraHex(+rgb[1], +rgb[2], +rgb[3]) : '#000000';
};

const estiloDoCampo = {
  width: '100%',
  fontSize: 13,
  '& input': {
    p: '4px 6px',
    textAlign: 'center',
    MozAppearance: 'textfield',
  },
  '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': {
    WebkitAppearance: 'none',
    m: 0,
  },
};

function Campo({
  rotulo,
  largura,
  children,
}: {
  rotulo: string;
  largura?: number;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ flex: largura ? `0 0 ${largura}px` : 1, minWidth: 0 }}>
      <Box
        sx={(theme) => ({
          borderRadius: 1,
          border: `1px solid ${theme.palette.divider}`,
          '&:focus-within': { borderColor: theme.palette.primary.main },
        })}
      >
        {children}
      </Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', textAlign: 'center', fontSize: 10, mt: 0.25 }}
      >
        {rotulo}
      </Typography>
    </Box>
  );
}

interface SeletorDeCorProps {
  /** botão da barra onde o painel abre; `null` fecha */
  ancora: HTMLElement | null;
  titulo: string;
  /** cor do trecho selecionado (hex ou `rgb()`), se ele já tiver uma */
  corInicial?: string | false;
  /** `false` tira a cor do trecho */
  onAplicar: (cor: string | false) => void;
  onFechar: () => void;
}

/**
 * Painel de cor do editor: área de saturação e barra de matiz
 * (`react-colorful`), campos HEX e RGB que andam juntos, atalhos e os botões.
 *
 * A cor só vai para o texto em "Aplicar" (ou num atalho): aplicar enquanto
 * arrasta encheria o desfazer de passos intermediários.
 */
function SeletorDeCor({
  ancora,
  titulo,
  corInicial,
  onAplicar,
  onFechar,
}: SeletorDeCorProps) {
  const [cor, setCor] = useState('#000000');
  // o HEX digitado entra como veio e só vira cor quando fecha os seis dígitos
  const [textoHex, setTextoHex] = useState('#000000');

  useEffect(() => {
    if (!ancora) return;
    const inicial = corEmHex(corInicial);
    setCor(inicial);
    setTextoHex(inicial);
  }, [ancora, corInicial]);

  const escolher = (nova: string) => {
    const hex = nova.toUpperCase();
    setCor(hex);
    setTextoHex(hex);
  };

  const rgb = paraRgb(cor);

  return (
    <Popover
      open={!!ancora}
      anchorEl={ancora}
      onClose={onFechar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      // o foco volta para o editor, que acabou de receber a cor, e não para o
      // botão da barra
      disableRestoreFocus
      slotProps={{ paper: { sx: { p: 1.5, width: 252, borderRadius: 2 } } }}
    >
      <Typography variant="caption" fontWeight={700} color="text.secondary">
        {titulo}
      </Typography>

      <Box
        sx={{
          mt: 1,
          '& .react-colorful': { width: '100%', height: 150 },
          '& .react-colorful__saturation': { borderRadius: '8px 8px 0 0' },
          '& .react-colorful__last-control': { borderRadius: '0 0 8px 8px' },
          '& .react-colorful__pointer': { width: 18, height: 18 },
        }}
      >
        <HexColorPicker color={cor} onChange={escolher} />
      </Box>

      <Stack direction="row" gap={0.75} sx={{ mt: 1.25 }}>
        <Campo rotulo="HEX" largura={78}>
          <InputBase
            value={textoHex}
            onChange={(evento) => {
              const texto = evento.target.value.toUpperCase().slice(0, 7);
              setTextoHex(texto);
              if (ehCorHex(texto)) setCor(texto);
            }}
            onBlur={() => setTextoHex(cor)}
            inputProps={{ maxLength: 7, 'aria-label': 'Cor em hexadecimal' }}
            sx={estiloDoCampo}
          />
        </Campo>
        {(['R', 'G', 'B'] as const).map((canal, indice) => (
          <Campo key={canal} rotulo={canal}>
            <InputBase
              type="number"
              value={rgb[indice]}
              onChange={(evento) => {
                const valor = Number(evento.target.value);
                if (!Number.isFinite(valor)) return;
                const novo = [...rgb];
                novo[indice] = valor;
                escolher(paraHex(novo[0], novo[1], novo[2]));
              }}
              inputProps={{
                min: 0,
                max: 255,
                'aria-label': `Canal ${canal} (0 a 255)`,
              }}
              sx={estiloDoCampo}
            />
          </Campo>
        ))}
      </Stack>

      <Box
        sx={{
          mt: 1.25,
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 0.75,
        }}
      >
        {CORES_RAPIDAS.map((rapida) => (
          <Box
            key={rapida}
            component="button"
            type="button"
            title={rapida}
            aria-label={`Usar ${rapida}`}
            onClick={() => onAplicar(rapida)}
            sx={(theme) => ({
              aspectRatio: '1',
              borderRadius: '50%',
              cursor: 'pointer',
              backgroundColor: rapida,
              border: `1px solid ${theme.palette.divider}`,
              outline:
                rapida === cor
                  ? `2px solid ${theme.palette.primary.main}`
                  : 'none',
              outlineOffset: 1,
              p: 0,
            })}
          />
        ))}
      </Box>

      <Stack direction="row" gap={1} sx={{ mt: 1.5 }}>
        <Button
          size="small"
          color="inherit"
          onClick={() => onAplicar(false)}
          sx={{ textTransform: 'none', flex: 1 }}
        >
          Remover
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={() => onAplicar(cor)}
          sx={{ textTransform: 'none', flex: 1 }}
          startIcon={
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: cor,
                border: '1px solid rgba(255,255,255,.6)',
              }}
            />
          }
        >
          Aplicar
        </Button>
      </Stack>
    </Popover>
  );
}

export { SeletorDeCor };
