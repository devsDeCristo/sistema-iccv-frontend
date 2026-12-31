import { Box } from '@mui/material';
import { useFormContext } from 'react-hook-form';
import { EventLogoFormType, EventType } from '../types';
import { CaixaDeArquivo } from './cadastro/caixaDeArquivo';
import { Bloco, TituloDoPasso } from './cadastro/pecas';
import { PreviaDaPagina } from './cadastro/previaDaPagina';
import { FormEventColors } from './formEventColors';

interface FormLogoAndCoverProps {
  /** Dos outros passos, para a prévia */
  eventName?: string;
  eventType?: EventType;
}

/** Passo 5: a logo, a capa e as cores, com a página do evento em cima */
function FormLogoAndCover({ eventName, eventType }: FormLogoAndCoverProps) {
  const imagens = useFormContext<EventLogoFormType>().watch();

  return (
    <>
      <TituloDoPasso titulo="Imagens e cores">
        A logo e a capa vestem a página, o ingresso e os avisos.
      </TituloDoPasso>
      <PreviaDaPagina imagens={imagens} nome={eventName} tipo={eventType} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 2,
        }}
      >
        <Bloco titulo="Logo" apoio="Fica em cima do nome, sobre a capa.">
          <CaixaDeArquivo
            campo="eventLogo"
            url="logoUrl"
            nome="logo"
            recomendacao="Fundo transparente, com 130 px de altura ou mais."
          />
        </Bloco>
        <Bloco titulo="Capa" apoio="Preenche a faixa atrás da logo.">
          <CaixaDeArquivo
            campo="eventCover"
            url="coverUrl"
            nome="capa"
            recomendacao="Imagem larga, de 1600 × 600 ou mais. O recorte sai do centro."
          />
        </Bloco>
      </Box>
      <FormEventColors />
    </>
  );
}

export { FormLogoAndCover };
