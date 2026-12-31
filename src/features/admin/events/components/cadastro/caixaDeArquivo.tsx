import { DragEvent, ReactNode, Suspense, useRef, useState } from 'react';
import {
  Box,
  ButtonBase,
  IconButton,
  Link,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Close,
  CloudUploadOutlined,
  Crop,
  DescriptionOutlined,
  SwapHoriz,
} from '@mui/icons-material';
import { useFormContext } from 'react-hook-form';
import { toast } from 'react-toastify';
import { extensionFromDataUri, triggerDownload } from '../../../../../utils';
import { formatarTamanho, usePreviaArquivo } from '../uploadHelpers';
import { sobDemanda } from '../../../../../utils/sobDemanda';

const LogoCropDialog = sobDemanda(
  () => import('../logoCropDialog'),
  'LogoCropDialog'
);

const LIMITE_ARQUIVO = 5 * 1024 * 1024;

interface CaixaDeArquivoProps {
  /** O campo do arquivo novo e o da imagem que o evento já tem */
  campo: 'eventLogo' | 'eventCover' | 'eventTerm';
  url: 'logoUrl' | 'coverUrl' | 'minorTermUrl';
  /** Nos botões: "Trocar logo" */
  nome: 'logo' | 'capa' | 'termo';
  recomendacao?: ReactNode;
}

/**
 * A logo, a capa ou o termo: a área de soltar enquanto está vazia e, depois, o
 * arquivo com o que dá para fazer com ele. Arrastar vale nos dois casos, e todo
 * arquivo passa pela mesma conferência de tipo e tamanho.
 */
function CaixaDeArquivo({
  campo,
  url,
  nome,
  recomendacao,
}: CaixaDeArquivoProps) {
  const {
    watch,
    setError,
    setValue,
    clearErrors,
    formState: { errors, defaultValues },
  } = useFormContext();
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const [recortando, setRecortando] = useState(false);
  const [dimensoes, setDimensoes] = useState('');

  const documento = nome === 'termo';
  const novo: File | undefined = watch(campo)?.[0];
  // o arquivo recém-escolhido vem na frente do que está salvo
  const mostrado: string | null = usePreviaArquivo(watch(campo)) || watch(url);
  const erro = errors[campo]?.message as string | undefined;

  const escolher = () => {
    if (!entrada.current) return;
    entrada.current.value = ''; // para poder reescolher o mesmo arquivo
    entrada.current.click();
  };

  const aplicar = (arquivo?: File | null) => {
    if (!arquivo) return;
    const recusar = (message: string, aviso: string) => {
      setError(campo, { type: 'manual', message });
      toast.error(aviso);
    };
    if (
      !arquivo.type.startsWith('image/') &&
      !(documento && arquivo.type === 'application/pdf')
    ) {
      recusar(
        documento
          ? 'Envie um PDF ou uma imagem.'
          : 'Arquivo de imagem inválido.',
        documento
          ? 'Por favor, selecione um PDF ou uma imagem.'
          : 'Por favor, selecione um arquivo de imagem válido.'
      );
      return;
    }
    if (arquivo.size > LIMITE_ARQUIVO) {
      recusar(
        'O tamanho do arquivo excede o limite de 5 MB.',
        'O tamanho do arquivo não deve exceder o limite de 5 MB.'
      );
      return;
    }
    clearErrors(campo);
    setValue(campo, [arquivo]);
  };

  const remover = () => {
    setValue(url, null);
    setValue(campo, null);
    clearErrors(campo);
  };

  const soltar = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setArrastando(true);
    },
    onDragLeave: () => setArrastando(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setArrastando(false);
      aplicar(e.dataTransfer.files?.[0]);
    },
  };

  const acoes = [
    ...(nome === 'logo'
      ? [{ rotulo: 'Recortar', Icone: Crop, faz: () => setRecortando(true) }]
      : []),
    { rotulo: 'Trocar', Icone: SwapHoriz, faz: escolher },
    { rotulo: 'Remover', Icone: Close, faz: remover },
  ];

  return (
    <Box {...soltar}>
      <input
        ref={entrada}
        hidden
        type="file"
        accept={documento ? 'application/pdf,image/*' : 'image/*'}
        onChange={(e) => aplicar(e.target.files?.[0])}
      />
      {mostrado ? (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            columnGap: 1.5,
            minHeight: 82,
            p: 1,
            pr: 0.5,
            borderRadius: '10px',
            border: '1px solid',
            borderColor: arrastando ? 'primary.main' : 'border',
          }}
        >
          <Box
            sx={({ palette }) => ({
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              width: 78,
              height: 64,
              borderRadius: 2,
              color: 'text.secondary',
              // o quadriculado deixa à vista o fundo transparente
              background: documento
                ? `color-mix(in srgb, ${palette.text.secondary} 12%, transparent)`
                : `repeating-conic-gradient(color-mix(in srgb, ${palette.text.secondary} 16%, ${palette.background.paper}) 0 25%, ${palette.background.paper} 0 50%) 0 / 14px 14px`,
              '& img': { width: 78, height: 64, objectFit: 'contain' },
            })}
          >
            {documento ? (
              <DescriptionOutlined sx={{ fontSize: 32 }} />
            ) : (
              <img
                src={mostrado}
                alt={`Imagem da ${nome}`}
                onLoad={({ currentTarget: img }) =>
                  setDimensoes(`${img.naturalWidth} × ${img.naturalHeight} px`)
                }
              />
            )}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
              {novo?.name ?? (documento ? 'Termo atual' : `A ${nome} atual`)}
            </Typography>
            {documento ? (
              <Link
                component="button"
                type="button"
                sx={{ fontSize: 13 }}
                onClick={() =>
                  triggerDownload(
                    mostrado,
                    `termo-de-autorizacao.${extensionFromDataUri(mostrado)}`
                  )
                }
              >
                {formatarTamanho(novo?.size) || 'Baixar termo atual'}
              </Link>
            ) : (
              <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
                {[dimensoes, formatarTamanho(novo?.size)]
                  .filter(Boolean)
                  .join(', ')}
              </Typography>
            )}
          </Box>
          <Box sx={{ display: 'flex', flexShrink: 0, ml: 'auto' }}>
            {acoes.map(({ rotulo, Icone, faz }) => (
              <Tooltip key={rotulo} title={`${rotulo} ${nome}`}>
                <IconButton aria-label={`${rotulo} ${nome}`} onClick={faz}>
                  <Icone sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
            ))}
          </Box>
        </Box>
      ) : (
        <ButtonBase
          onClick={escolher}
          sx={({ palette }) => ({
            display: 'grid',
            justifyItems: 'center',
            width: '100%',
            minHeight: 96,
            p: 1.5,
            borderRadius: '10px',
            border: '2px dashed',
            borderColor: arrastando ? 'primary.main' : 'border',
            color: 'text.secondary',
            fontSize: 13,
            '& strong': {
              fontSize: 14,
              fontWeight: 600,
              color: palette.text.primary,
            },
            '&:hover, &.Mui-focusVisible': {
              borderColor: 'primary.main',
              backgroundColor: `color-mix(in srgb, ${palette.primary.main} 6%, transparent)`,
            },
          })}
        >
          <CloudUploadOutlined />
          <strong>
            {documento ? 'Anexar o termo' : 'Clique ou arraste a imagem'}
          </strong>
          {documento
            ? 'PDF, PNG ou JPG, até 5 MB'
            : 'SVG, PNG ou JPG, até 5 MB'}
        </ButtonBase>
      )}
      {/* o servidor só troca o arquivo, não apaga */}
      {(erro || recomendacao || (!mostrado && defaultValues?.[url])) && (
        <Typography
          role={erro ? 'alert' : undefined}
          sx={{
            mt: 0.75,
            fontSize: 13,
            lineHeight: 1.35,
            color: erro ? 'error.main' : 'text.secondary',
          }}
        >
          {erro ||
            (!mostrado && defaultValues?.[url]
              ? 'Sem outro arquivo no lugar, o que está salvo continua.'
              : recomendacao)}
        </Typography>
      )}
      {nome === 'logo' && recortando && (
        <Suspense>
          <LogoCropDialog
            aberto
            imagem={mostrado}
            arquivo={novo}
            onFechar={() => setRecortando(false)}
            onConfirmar={(arquivo) => {
              aplicar(arquivo);
              setRecortando(false);
            }}
            onEscolherArquivo={() => {
              setRecortando(false);
              escolher();
            }}
          />
        </Suspense>
      )}
    </Box>
  );
}

export { CaixaDeArquivo };
