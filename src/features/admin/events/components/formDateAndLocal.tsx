import {
  Box,
  IconButton,
  InputAdornment,
  Tooltip,
  Typography,
} from '@mui/material';
import { CancelOutlined, Clear, Place } from '@mui/icons-material';
import { useFormContext } from 'react-hook-form';
import GoogleMap from '../../../../components/mapWord';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { useBuscaCep } from '../../../../hooks/useBuscaCep';
import { formatZipCode, removeMask } from '../../../../utils';
import { DateAndLocalFormType, EventStatus } from '../types';
import { Campo } from './cadastro/campos';
import { Bloco, TituloDoPasso } from './cadastro/pecas';

const tresColunas = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr) 108px',
    md: 'repeat(3, minmax(0, 1fr))',
  },
  gap: 2,
  // no celular, só a cidade e o número dividem a linha
  '& > :not(.par)': { gridColumn: { xs: '1 / -1', md: 'auto' } },
  '& > .largo': { gridColumn: { md: 'span 2' } },
} as const;

/** O endereço do mapa: o link colado ou o `src` do código de incorporação */
const extractGoogleMapsSrc = (texto: string) =>
  texto.startsWith('http')
    ? texto
    : (new DOMParser()
        .parseFromString(texto, 'text/html')
        .querySelector('iframe')
        ?.getAttribute('src') ?? '');

/** Passo 3: o período, o lugar e o mapa */
function FormDateAndLocal({ status }: { status?: EventStatus }) {
  const {
    setError,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = useFormContext<DateAndLocalFormType>();
  const { linkMaps, startDate, endDate, zipCode } = watch();
  const { buscar: buscarCep, buscando } = useBuscaCep();

  const fetchAddressByCep = async (cep: string) => {
    if (!cep) {
      clearErrors('zipCode');
      return;
    }
    const resultado = await buscarCep(cep);

    if (resultado.status === 'nao-encontrado') {
      setError('zipCode', { type: 'manual', message: 'CEP não encontrado.' });
      return;
    }
    if (resultado.status === 'falhou') {
      setError('zipCode', {
        type: 'manual',
        message: 'Falha ao buscar o CEP.',
      });
      return;
    }
    if (resultado.status !== 'ok') return;

    clearErrors('zipCode');
    setValue('address', resultado.endereco.street);
    setValue('neighborhood', resultado.endereco.neighborhood);
    setValue('city', resultado.endereco.city);
    setValue('state', resultado.endereco.state);
  };

  return (
    <>
      <TituloDoPasso titulo="Data e local">
        Quando começa, quando termina e como chegar.
      </TituloDoPasso>

      <Box sx={tresColunas}>
        {/* data passada só é travada em evento aberto ao público: inativo e
            teste são rascunho, e podem repetir uma data que já passou */}
        <SeletorDeIntervalo
          label="Período do evento"
          semHora
          disablePast={status === 'ACTIVE'}
          value={{ de: startDate ?? null, ate: endDate ?? null }}
          onChange={({ de, ate }) => {
            const opcoes = { shouldValidate: true, shouldDirty: true };
            if (de) setValue('startDate', de, opcoes);
            if (ate) setValue('endDate', ate, opcoes);
          }}
          error={!!(errors.startDate || errors.endDate)}
          helperText={errors.startDate?.message ?? errors.endDate?.message}
          sx={{ width: '100%' }}
        />
        <Campo<DateAndLocalFormType>
          className="largo"
          name="localName"
          label="Nome do local"
          opcional
          placeholder="Ex.: Sítio Boa Vista"
        />
      </Box>

      <Bloco titulo="Endereço" nota="opcional">
        <Box sx={tresColunas}>
          <Campo<DateAndLocalFormType>
            name="zipCode"
            label="CEP"
            contador={buscando && 'Buscando...'}
            placeholder="00000-000"
            inputProps={{ inputMode: 'numeric' }}
            value={formatZipCode(zipCode)}
            converte={(texto) => {
              const cep = removeMask(texto);
              fetchAddressByCep(cep);
              return cep;
            }}
          />
          <Campo<DateAndLocalFormType>
            className="largo"
            name="address"
            label="Endereço"
            spellCheck
          />
          <Campo<DateAndLocalFormType> name="neighborhood" label="Bairro" />
          <Campo<DateAndLocalFormType>
            className="par"
            name="city"
            label="Cidade"
          />
          <Campo<DateAndLocalFormType>
            className="par"
            name="number"
            label="Número"
          />
        </Box>
        <Campo<DateAndLocalFormType>
          name="linkMaps"
          label="Link do Google Maps"
          placeholder="Cole o link ou o código de incorporação"
          converte={extractGoogleMapsSrc}
          InputProps={{
            endAdornment: linkMaps && (
              <InputAdornment position="end">
                {errors.linkMaps && <CancelOutlined color="error" />}
                <Tooltip title="Limpar">
                  <IconButton
                    aria-label="Limpar o link"
                    onClick={() =>
                      setValue('linkMaps', '', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <Clear />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          }}
        />
        {linkMaps ? (
          <Box>
            <GoogleMap linkMap={linkMaps} width="100%" height={200} />
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Esse mapa é só uma prévia. Mexer nele não muda o link acima.
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              minHeight: 100,
              px: 2,
              py: 1.5,
              borderRadius: '10px',
              border: '2px dashed',
              borderColor: 'border',
              color: 'text.secondary',
            }}
          >
            <Place />
            <Typography sx={{ maxWidth: '36em', fontSize: 14 }}>
              No Google Maps, abra o local, toque em{' '}
              <strong>Compartilhar</strong> e em{' '}
              <strong>Incorporar um mapa</strong>. Cole aqui e o mapa aparece.
            </Typography>
          </Box>
        )}
      </Bloco>
    </>
  );
}

export { FormDateAndLocal };
