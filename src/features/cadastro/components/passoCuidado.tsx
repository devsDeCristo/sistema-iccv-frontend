import { useId } from 'react';
import {
  Box,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { OPTIONS_BOOLEAN } from '../../admin/users/constants';
import { CadastroFormType } from '../constants';
import { Campo } from './campo';
import { Marcacao } from './marcacao';

function SimOuNao({
  nome,
  pergunta,
}: {
  nome: 'diabetes' | 'hypertensive';
  pergunta: string;
}) {
  const { control } = useFormContext<CadastroFormType>();
  const id = useId();

  return (
    <div>
      <Typography id={id} sx={{ mb: 0.5, fontSize: 14, fontWeight: 500 }}>
        {pergunta}
      </Typography>
      <Controller
        name={nome}
        control={control}
        render={({ field: { onChange, value } }) => (
          <ToggleButtonGroup
            exclusive
            fullWidth
            aria-labelledby={id}
            value={value}
            // clicar no que já está marcado viria vazio
            onChange={(_, novo) => novo !== null && onChange(novo)}
            sx={{
              '& .MuiToggleButton-root': {
                height: { xs: 44, lg: 40 },
                borderColor: 'border',
                borderRadius: '10px',
                fontSize: 14,
                fontWeight: 500,
                color: 'text.primary',
                textTransform: 'none',
                '&.Mui-selected, &.Mui-selected:hover': {
                  backgroundColor: 'primary.main',
                  borderColor: 'primary.main',
                  color: 'background.paper',
                  fontWeight: 600,
                },
              },
            }}
          >
            {OPTIONS_BOOLEAN.map((opcao) => (
              <ToggleButton key={opcao.value} value={opcao.value}>
                {opcao.name}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        )}
      />
    </div>
  );
}

/**
 * Saúde e religião só existem com o consentimento específico (LGPD, art. 11):
 * sem ele as perguntas nem aparecem, e o servidor descarta o que vier.
 */
export function PassoCuidado() {
  const { watch } = useFormContext<CadastroFormType>();

  return (
    <>
      <Marcacao nome="sensitiveDataConsent" emCaixa>
        <Box component="strong" sx={{ display: 'block', fontWeight: 600 }}>
          Autorizo o uso dos dados de saúde e de religião deste cadastro
        </Box>
        <Box
          component="span"
          sx={{
            display: 'block',
            mt: 0.5,
            fontSize: 13,
            color: 'text.secondary',
          }}
        >
          Servem só para organizar os eventos e cuidar da saúde do participante
          durante eles. Você pode retirar a autorização a qualquer momento. Sem
          ela, esses dados não são guardados.
        </Box>
      </Marcacao>

      {watch('sensitiveDataConsent') && (
        <>
          <Box className="linha">
            <SimOuNao nome="diabetes" pergunta="Possui diabetes?" />
            <SimOuNao nome="hypertensive" pergunta="Possui hipertensão?" />
          </Box>
          <Campo
            nome="religion"
            label="Religião"
            opcional
            placeholder="Ex.: Evangélica"
          />
        </>
      )}

      <Campo
        nome="notes"
        label="Observações"
        opcional
        multiline
        minRows={2}
        placeholder="Alguma alergia ou algo parecido"
      />
    </>
  );
}
