import { alpha, Box, Button, InputBase, Typography } from '@mui/material';
import { AutoAwesome } from '@mui/icons-material';
import { useCallback, useEffect, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { toast } from 'react-toastify';
import { EventLogoFormType } from '../types';
import { coresDaImagem, ehCorHex } from '../eventColors';
import { Bloco } from './cadastro/pecas';
import { usePreviaArquivo } from './uploadHelpers';

type CampoDeCor = 'primaryColor' | 'secondaryColor' | 'tertiaryColor';

/**
 * Onde cada cor aparece na página do evento (src/pages/events/details). Se a
 * divisão mudar lá, muda aqui, ou o formulário promete o que a página não faz.
 */
const CAMPOS: { nome: CampoDeCor; rotulo: string; pinta: string }[] = [
  {
    nome: 'primaryColor',
    rotulo: 'Primária',
    pinta: 'Nome, botões e card Ingressos',
  },
  {
    nome: 'secondaryColor',
    rotulo: 'Secundária',
    pinta: 'Fundo sem capa e card Onde',
  },
  { nome: 'tertiaryColor', rotulo: 'Terciária', pinta: 'Fitas e card Quando' },
];

/**
 * As três cores do evento.
 *
 * Elas nascem da logo e da capa — a arte já foi feita com uma paleta, e pedir
 * para o admin reencontrá-la num seletor é pedir para ele errar. O que sai da
 * leitura é sugestão: os três campos continuam abertos para digitar ou escolher
 * no seletor do sistema.
 *
 * A leitura só alcança imagem escolhida agora. A que já está salva vive no
 * Storage, de outro domínio, e o navegador não deixa ler os pixels de lá — por
 * isso a sugestão nunca apaga o que já está preenchido.
 */
function FormEventColors() {
  const { control, getValues, setValue, watch } =
    useFormContext<EventLogoFormType>();
  const logoImagem = usePreviaArquivo(watch('eventLogo')) || watch('logoUrl');
  const coverImagem =
    usePreviaArquivo(watch('eventCover')) || watch('coverUrl');
  const [lendo, setLendo] = useState(false);

  const aplicar = useCallback(
    (campo: CampoDeCor, cor?: string) => {
      if (cor) setValue(campo, cor, { shouldDirty: true });
    },
    [setValue]
  );

  // sugestão da logo: só entra em campo vazio, para não desfazer a escolha de
  // quem já mexeu no seletor
  useEffect(() => {
    if (!logoImagem || ehCorHex(getValues('primaryColor'))) return;

    let ativo = true;
    coresDaImagem(logoImagem, 1)
      .then(([cor]) => ativo && aplicar('primaryColor', cor))
      .catch(() => undefined);

    return () => {
      ativo = false;
    };
  }, [aplicar, getValues, logoImagem]);

  useEffect(() => {
    if (!coverImagem) return;

    const faltaSecundaria = !ehCorHex(getValues('secondaryColor'));
    const faltaTerciaria = !ehCorHex(getValues('tertiaryColor'));
    if (!faltaSecundaria && !faltaTerciaria) return;

    let ativo = true;
    coresDaImagem(coverImagem, 2)
      .then(([primeira, segunda]) => {
        if (!ativo) return;
        if (faltaSecundaria) aplicar('secondaryColor', primeira);
        if (faltaTerciaria) aplicar('tertiaryColor', segunda);
      })
      .catch(() => undefined);

    return () => {
      ativo = false;
    };
  }, [aplicar, coverImagem, getValues]);

  const lerDasImagens = async () => {
    setLendo(true);
    try {
      let leu = false;

      if (logoImagem) {
        const [cor] = await coresDaImagem(logoImagem, 1);
        aplicar('primaryColor', cor);
        leu = leu || !!cor;
      }

      if (coverImagem) {
        const [primeira, segunda] = await coresDaImagem(coverImagem, 2);
        aplicar('secondaryColor', primeira);
        aplicar('tertiaryColor', segunda);
        leu = leu || !!primeira;
      }

      if (!leu) toast.info('Nenhuma imagem para ler as cores.');
    } catch {
      toast.error(
        'Não foi possível ler as cores destas imagens. Envie os arquivos de novo ou escolha as cores à mão.'
      );
    } finally {
      setLendo(false);
    }
  };

  return (
    <Bloco
      separado
      titulo="Cores do evento"
      apoio="A primária sai da logo; as outras duas, da capa. Sem cores, vale o padrão do sistema."
      acao={
        <Button
          startIcon={<AutoAwesome />}
          onClick={lerDasImagens}
          disabled={lendo || (!logoImagem && !coverImagem)}
          sx={{ flexShrink: 0 }}
        >
          Tirar das imagens
        </Button>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 1.5,
        }}
      >
        {CAMPOS.map(({ nome, rotulo, pinta }) => (
          <Controller
            key={nome}
            name={nome}
            control={control}
            render={({ field: { value, onChange } }) => (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '76px 1fr', sm: '1fr' },
                  overflow: 'hidden',
                  borderRadius: '10px',
                  border: '1px solid',
                  borderColor: 'border',
                }}
              >
                {/* a faixa é o campo: o seletor do navegador fica invisível
                    por cima dela, porque o desenho dele muda em cada um */}
                <Box
                  sx={({ palette }) => ({
                    position: 'relative',
                    display: 'grid',
                    placeItems: 'center',
                    minHeight: 52,
                    fontSize: 13,
                    color: 'text.secondary',
                    // quadriculado: ali não há cor
                    background: ehCorHex(value)
                      ? value
                      : `repeating-conic-gradient(${alpha(palette.text.primary, 0.08)} 0 25%, transparent 0 50%) 0 / 12px 12px`,
                    '&:focus-within': {
                      outline: `2px solid ${palette.primary.main}`,
                      outlineOffset: -2,
                    },
                    '& input': {
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                    },
                  })}
                >
                  {!ehCorHex(value) && 'Escolher'}
                  <input
                    type="color"
                    value={ehCorHex(value) ? value : '#FFFFFF'}
                    aria-label={`Cor ${rotulo.toLowerCase()}`}
                    onChange={(e) => onChange(e.target.value.toUpperCase())}
                  />
                </Box>
                <Box sx={{ px: 1.5, py: 1 }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                    {rotulo}
                  </Typography>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                    {pinta}
                  </Typography>
                  {/* para quem já tem o código: só vira cor com os seis dígitos */}
                  <InputBase
                    fullWidth
                    value={value ?? ''}
                    onChange={(e) =>
                      onChange(e.target.value.toUpperCase().slice(0, 7))
                    }
                    placeholder="#2563EB"
                    sx={{
                      minHeight: { xs: 44, lg: 32 },
                      fontSize: { xs: 16, lg: 14 },
                    }}
                    inputProps={{
                      maxLength: 7,
                      'aria-label': `Código da cor ${rotulo.toLowerCase()}`,
                    }}
                  />
                </Box>
              </Box>
            )}
          />
        ))}
      </Box>
    </Bloco>
  );
}

export { FormEventColors };
