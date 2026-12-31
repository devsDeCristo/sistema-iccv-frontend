import { useRef, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  AddPhotoAlternateOutlined,
  DeleteOutline,
  ImageOutlined,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import ReactQuillEditor from '../../../components/reactQuillEditor';
import { CARVAO } from '../../../themes/cores';

/** Limite do arquivo, o mesmo da capa do evento. */
const TAMANHO_MAXIMO = 2 * 1024 * 1024;

const rotuloComContagem = (rotulo: string, contagem: string) => (
  <Box
    component="span"
    sx={{ display: 'flex', justifyContent: 'space-between' }}
  >
    {rotulo}
    <Box
      component="span"
      sx={{ fontSize: 13, fontWeight: 400, color: 'text.secondary' }}
    >
      {contagem}
    </Box>
  </Box>
);

const rotuloSx = { mb: 0.5, fontSize: 14, fontWeight: 500 };

interface PassoConteudoProps {
  igrejas: { id: string; name: string }[];
  igreja: string;
  onIgreja: (id: string) => void;
  titulo: string;
  onTitulo: (titulo: string) => void;
  chamada: string;
  onChamada: (chamada: string) => void;
  texto: string;
  onTexto: (texto: string) => void;
  erros: { igreja?: boolean; titulo?: boolean; texto?: boolean };
  /** O endereço da imagem: a gravada ou a prévia da escolhida */
  imagem: string | null;
  /** Sem arquivo, tira a imagem */
  onImagem: (arquivo: File | null) => void;
}

/** Passo 1: a igreja, o texto e a imagem da notícia */
function PassoConteudo({
  igrejas,
  igreja,
  onIgreja,
  titulo,
  onTitulo,
  chamada,
  onChamada,
  texto,
  onTexto,
  erros,
  imagem,
  onImagem,
}: PassoConteudoProps) {
  const inputArquivo = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const procurar = () => inputArquivo.current?.click();

  const escolherArquivo = (escolhido?: File | null) => {
    if (!escolhido) return;
    if (!escolhido.type.startsWith('image/')) {
      toast.error('Escolha um arquivo de imagem.');
      return;
    }
    if (escolhido.size > TAMANHO_MAXIMO) {
      toast.error('A imagem não deve passar de 2MB.');
      return;
    }
    onImagem(escolhido);
  };

  return (
    <>
      {/* Multitenant: a igreja é a primeira pergunta, porque define o número de
          WhatsApp, o nome no mural e o que os outros passos oferecem. Com uma
          só, vale ela; sem nenhuma, o campo aparece para o erro ter onde ficar */}
      {igrejas.length !== 1 && (
        <TextField
          select
          label="Igreja da notícia"
          value={igreja}
          onChange={(evento) => onIgreja(evento.target.value)}
          error={erros.igreja}
          helperText={
            !igrejas.length
              ? 'Nenhuma igreja cadastrada. Crie uma no menu Igrejas antes de publicar.'
              : erros.igreja
                ? 'Escolha de qual igreja é a notícia.'
                : 'A notícia sai em nome desta igreja, pelo número de WhatsApp dela.'
          }
        >
          {igrejas.map(({ id, name }) => (
            <MenuItem key={id} value={id}>
              {name}
            </MenuItem>
          ))}
        </TextField>
      )}

      <TextField
        label={rotuloComContagem('Título', `${titulo.length}/140`)}
        InputLabelProps={{ sx: { width: '100%' } }}
        value={titulo}
        onChange={(evento) => onTitulo(evento.target.value)}
        error={erros.titulo}
        helperText={erros.titulo && 'Dê um título para a notícia.'}
        inputProps={{ maxLength: 140 }}
      />

      <TextField
        label={rotuloComContagem('Chamada', `${chamada.length}/280`)}
        InputLabelProps={{ sx: { width: '100%' } }}
        multiline
        minRows={2}
        value={chamada}
        onChange={(evento) => onChamada(evento.target.value)}
        inputProps={{ maxLength: 280 }}
        helperText="Resumo de uma linha, mostrado no mural."
      />

      <Box>
        <Typography sx={rotuloSx}>Texto</Typography>
        <ReactQuillEditor
          error={erros.texto}
          value={texto}
          onChange={onTexto}
        />
        {erros.texto && (
          <Typography
            role="alert"
            sx={{ mt: 0.5, ml: 0.5, fontSize: 13, color: 'error.main' }}
          >
            Escreva o texto da notícia.
          </Typography>
        )}
      </Box>

      <Box>
        <Typography sx={rotuloSx}>Imagem</Typography>
        <input
          ref={inputArquivo}
          hidden
          type="file"
          accept="image/*"
          onChange={(evento) => {
            escolherArquivo(evento.target.files?.[0]);
            // permite escolher o mesmo arquivo de novo depois de remover
            evento.target.value = '';
          }}
        />

        {imagem ? (
          <Box
            sx={{
              position: 'relative',
              height: 168,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: CARVAO,
            }}
          >
            <Box
              component="img"
              src={imagem}
              alt=""
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <Stack
              direction="row"
              gap={1}
              sx={{
                position: 'absolute',
                right: 12,
                bottom: 12,
                '& .MuiButton-root': {
                  px: 1.5,
                  fontSize: 13,
                  color: '#fff',
                  backgroundColor: alpha(CARVAO, 0.78),
                  '&:hover': { backgroundColor: CARVAO },
                },
              }}
            >
              <Button
                size="small"
                startIcon={<ImageOutlined />}
                onClick={procurar}
              >
                Trocar
              </Button>
              <Button
                size="small"
                startIcon={<DeleteOutline />}
                onClick={() => onImagem(null)}
              >
                Remover
              </Button>
            </Stack>
          </Box>
        ) : (
          <ButtonBase
            onClick={procurar}
            onDragOver={(evento) => {
              evento.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(evento) => {
              evento.preventDefault();
              setArrastando(false);
              escolherArquivo(evento.dataTransfer.files?.[0]);
            }}
            sx={(theme) => {
              const aceso = {
                borderColor: 'primary.main',
                backgroundColor: alpha(theme.palette.primary.main, 0.06),
              };
              return {
                display: 'grid',
                justifyItems: 'center',
                gap: 0.25,
                width: '100%',
                p: 2,
                borderRadius: 3,
                border: '2px dashed',
                borderColor: 'border',
                color: 'text.secondary',
                transition: 'background-color .2s, border-color .2s',
                '&:hover, &.Mui-focusVisible': aceso,
                ...(arrastando && aceso),
              };
            }}
          >
            <AddPhotoAlternateOutlined sx={{ fontSize: 28 }} />
            <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
              Arraste uma imagem aqui ou clique para escolher
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Até 2MB. Vai junto da mensagem no WhatsApp, como foto com legenda.
            </Typography>
          </ButtonBase>
        )}
      </Box>
    </>
  );
}

export { PassoConteudo };
