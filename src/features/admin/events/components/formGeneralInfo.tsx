import { Alert, Box, Typography } from '@mui/material';
import {
  PublicOutlined,
  ScienceOutlined,
  VisibilityOffOutlined,
} from '@mui/icons-material';
import { Controller, useFormContext } from 'react-hook-form';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { InputSelect } from '../../../../components/inputSelect';
import { EVENT_STATUS_LABELS } from '../constants';
import { EventStatus, GeneralInfoFormType } from '../types';
import { Campo, CampoDeTexto } from './cadastro/campos';
import { LinhaComChave, TituloDoPasso } from './cadastro/pecas';
import { useIgrejas } from './cadastro/useIgrejas';

const STATUS = [
  {
    valor: 'ACTIVE',
    apoio: 'Aberto ao público',
    Icone: PublicOutlined,
    cor: 'success.main',
  },
  {
    valor: 'TEST',
    apoio: 'Só a administração vê',
    Icone: ScienceOutlined,
    cor: 'warning.main',
  },
  {
    valor: 'INACTIVE',
    apoio: 'Ninguém vê',
    Icone: VisibilityOffOutlined,
    cor: 'text.secondary',
  },
] as const;

/**
 * Passo 2: igreja, nome, status e as descrições. A `igreja` é a do evento, para
 * quem não tem o que escolher.
 */
function FormGeneralInfo({ igreja }: { igreja?: string }) {
  const { control, watch } = useFormContext<GeneralInfoFormType>();

  const { igrejas, escolhe, nenhuma } = useIgrejas();

  return (
    <>
      <TituloDoPasso titulo="Dados do evento">
        O que as pessoas leem primeiro.
      </TituloDoPasso>

      {/* o primeiro campo: decide qual painel enxerga o evento e tudo que vem
          com ele, como inscritos, pagamentos e quartos */}
      {escolhe ? (
        <Controller
          control={control}
          name="churchId"
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <InputSelect
              size="small"
              label="Igreja do evento"
              menuOptions={igrejas.map(({ id, name }) => ({ value: id, name }))}
              value={value ?? ''}
              onChange={onChange}
              helperText={
                nenhuma
                  ? 'Nenhuma igreja cadastrada. Crie uma no menu Igrejas antes de seguir.'
                  : 'O evento e os inscritos dele ficam visíveis só para o painel desta igreja.'
              }
              error={!!error || nenhuma}
              errorMessage={error?.message}
            />
          )}
        />
      ) : (
        igreja && (
          <Alert severity="info">
            Evento de <strong>{igreja}</strong>.
          </Alert>
        )
      )}

      <Campo<GeneralInfoFormType>
        name="name"
        label="Nome do evento"
        placeholder="Ex.: Encontro de Jovens"
        inputProps={{ maxLength: 100, 'aria-required': true }}
      />

      <Controller
        control={control}
        name="status"
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <Box>
            <Typography sx={{ mb: 0.5, fontSize: 14, fontWeight: 500 }}>
              Status
            </Typography>
            <Box
              role="radiogroup"
              aria-label="Status do evento"
              sx={{
                display: 'grid',
                gridTemplateColumns: { sm: 'repeat(3, minmax(0, 1fr))' },
                gap: 1,
              }}
            >
              {STATUS.map(({ valor, apoio, Icone, cor }) => (
                <CartaoDeEscolha
                  key={valor}
                  marcado={value === valor}
                  onEscolher={() => onChange(valor satisfies EventStatus)}
                  titulo={EVENT_STATUS_LABELS[valor]}
                  apoio={apoio}
                  figura={
                    <Icone
                      sx={{ color: value === valor ? cor : 'text.secondary' }}
                    />
                  }
                />
              ))}
            </Box>
            {(error || value === 'TEST') && (
              <Typography
                sx={{
                  mt: 0.5,
                  fontSize: 13,
                  color: error ? 'error.main' : 'text.secondary',
                }}
              >
                {error?.message ??
                  'Evento de teste: aparece na área do usuário só para admin e super admin.'}
              </Typography>
            )}
          </Box>
        )}
      />

      <Campo<GeneralInfoFormType>
        name="shortDescription"
        label="Descrição curta"
        opcional
        contador={`${watch('shortDescription')?.length || 0} de 100`}
        placeholder="Uma frase que aparece junto do nome"
        inputProps={{ maxLength: 100 }}
      />

      <Controller
        control={control}
        name="hideVacancies"
        render={({ field: { onChange, value } }) => (
          <LinhaComChave
            titulo="Ocultar vagas"
            apoio="A página do evento não mostra quantas vagas restam em cada grupo."
            ligado={!!value}
            onMudar={onChange}
          />
        )}
      />

      <CampoDeTexto<GeneralInfoFormType>
        name="description"
        titulo="Descrição detalhada"
      />
    </>
  );
}

export { FormGeneralInfo };
