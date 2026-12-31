import { useEffect } from 'react';
import { Alert, Box, ButtonBase, Typography } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { formatCurrency } from '../../../../utils';
import { tom } from '../../../events/coresDaPagina';
import {
  furos,
  linhaDoPicote,
  sombraDoIngresso,
} from '../../../events/components/ingresso';
import { MarcaDeEscolha } from '../../../events/components/marcaDeEscolha';
import { GroupRole, SelectRoleFormType } from '../types';
import { MinorTermNotice } from './minorTermNotice';

const RAIO_DO_FURO = 9;

interface BilheteProps {
  ingresso: GroupRole['roles'][number];
  escolhido: boolean;
  onEscolher: () => void;
}

/**
 * O ingresso como um bilhete: o corpo com o nome e o canhoto com o preço.
 * Escolhido, o canhoto se destaca, na cor do grupo.
 */
function Bilhete({ ingresso, escolhido, onEscolher }: BilheteProps) {
  const styles = {
    bilhete: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr) 112px',
        sm: 'minmax(0, 1fr) 158px',
      },
      alignItems: 'stretch',
      width: '100%',
      minHeight: 72,
      mt: 1.5,
      textAlign: 'left',
      filter: sombraDoIngresso,
      transition: 'translate .2s',
      '&:hover': { translate: '4px 0' },
      '&.Mui-focusVisible': {
        outline: '3px solid var(--c)',
        outlineOffset: '4px',
        borderRadius: '12px',
      },
      '@media (prefers-reduced-motion: reduce)': {
        transition: 'none',
        '& > *': { transition: 'none' },
      },
    },
    parte: {
      display: 'flex',
      alignItems: 'center',
      transition:
        'background-color .25s, transform .5s cubic-bezier(.3, 1.5, .5, 1)',
    },
    corpo: {
      gap: { xs: 1.25, sm: 1.5 },
      px: { xs: 1.5, sm: 2 },
      py: 1.5,
      borderRadius: '12px 0 0 12px',
      backgroundColor: 'background.paper',
      ...(escolhido && {
        backgroundImage:
          'linear-gradient(color-mix(in srgb, var(--c) 11%, transparent), color-mix(in srgb, var(--c) 11%, transparent))',
      }),
      ...furos('direita', RAIO_DO_FURO),
      '& .tipo': {
        display: 'block',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '.09em',
        color: 'var(--t)',
      },
      '& strong': {
        fontSize: 16,
        fontWeight: 600,
        lineHeight: 1.25,
        overflowWrap: 'anywhere',
      },
    },
    canhoto: {
      flexDirection: 'column',
      justifyContent: 'center',
      px: 0.5,
      py: 1.25,
      borderRadius: '0 12px 12px 0',
      borderLeft: linhaDoPicote,
      textAlign: 'center',
      transformOrigin: '0 100%',
      backgroundColor: 'background.paper',
      backgroundImage:
        'linear-gradient(color-mix(in srgb, var(--c) 13%, transparent), color-mix(in srgb, var(--c) 13%, transparent))',
      ...furos('esquerda', RAIO_DO_FURO),
      '& b': {
        fontSize: { xs: 16, sm: 20 },
        fontWeight: 700,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      },
      '& small': { fontSize: 13, lineHeight: 1.3 },
    },
    destacado: {
      backgroundImage: 'none',
      backgroundColor: 'var(--p)',
      color: 'var(--q)',
      borderLeftColor: 'color-mix(in srgb, var(--q) 45%, transparent)',
      transform: 'translateX(6px) rotate(2.6deg)',
    },
  };

  return (
    <ButtonBase
      disableRipple
      role="radio"
      aria-checked={escolhido}
      onClick={onEscolher}
      sx={styles.bilhete}
    >
      <Box component="span" sx={{ ...styles.parte, ...styles.corpo }}>
        <MarcaDeEscolha marcada={escolhido} redonda />
        <Box component="span" sx={{ minWidth: 0 }}>
          <span className="tipo">INGRESSO</span>
          <strong>{ingresso.description}</strong>
        </Box>
      </Box>
      <Box
        component="span"
        sx={{
          ...styles.parte,
          ...styles.canhoto,
          ...(escolhido && styles.destacado),
        }}
      >
        <b>{ingresso.price ? formatCurrency(ingresso.price) : 'Grátis'}</b>
        {!!ingresso.price && <small>por pessoa</small>}
      </Box>
    </ButtonBase>
  );
}

interface FormSelectRoleProps {
  groupRoles: GroupRole[] | null;
  /** A posição de cada grupo no evento, para a cor ser a mesma do 1º passo */
  posicaoDoGrupo: (id?: string) => number;
  /** Participante terá menos de `idadeDoTermo` anos na data do evento */
  isMinor: boolean;
  /** Até que idade o evento exige o termo (16 ou 18) */
  idadeDoTermo: number;
  /** Termo em branco anexado ao evento, para download */
  minorTermUrl?: string | null;
  /** Termo assinado escolhido nesta tela; dá para enviar depois em Minhas Inscrições */
  signedTermFile: File | null;
  onSignedTermFileChange: (file: File | null) => void;
  /** O aviso do termo foi lido; a inscrição de menor não segue sem isso */
  avisoLido: boolean;
  onAvisoLidoChange: (lido: boolean) => void;
}

/** Segundo passo: um ingresso em cada grupo escolhido. */
function FormSelectRole({
  groupRoles,
  posicaoDoGrupo,
  isMinor,
  idadeDoTermo,
  minorTermUrl,
  signedTermFile,
  onSignedTermFileChange,
  avisoLido,
  onAvisoLidoChange,
}: FormSelectRoleProps) {
  const {
    control,
    formState: { errors },
    reset,
  } = useFormContext<SelectRoleFormType>();

  useEffect(() => {
    if (!groupRoles) return;
    reset({
      groupRole: groupRoles.map((gr) => ({ groupRoleId: gr.id, roleIds: [] })),
    });
  }, [groupRoles, reset]);

  if (!groupRoles) return null;

  const erroDeAlgumGrupo =
    Array.isArray(errors?.groupRole) &&
    errors.groupRole.find((g) => !!g?.roleIds?.message)?.roleIds?.message;

  return (
    <Box>
      <Typography
        component="h2"
        sx={{ fontSize: { xs: 18, sm: 20 }, fontWeight: 600 }}
      >
        Escolha o seu ingresso
      </Typography>
      <Typography color="text.secondary">
        {groupRoles.length > 1
          ? 'Escolha o ingresso que corresponde a você em cada grupo.'
          : 'Escolha o ingresso que corresponde a você.'}
      </Typography>

      {groupRoles.map((groupRole, indice) => (
        <Box
          key={groupRole.id}
          role="radiogroup"
          aria-label={`Ingressos de ${groupRole.name}`}
          sx={{ ...tom(posicaoDoGrupo(groupRole.id)), mt: 2 }}
        >
          <Typography
            component="h3"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              fontSize: 16,
              fontWeight: 600,
              '&::before': {
                content: '""',
                flexShrink: 0,
                width: 12,
                height: 12,
                borderRadius: '4px',
                backgroundColor: 'var(--p)',
                boxShadow: 'inset 0 0 0 1px var(--c)',
              },
            }}
          >
            {groupRole.name}
          </Typography>

          <Controller
            name={`groupRole.${indice}.roleIds`}
            control={control}
            rules={{ required: 'Selecione ao menos uma opção' }}
            render={({ field }) => (
              <>
                {groupRole.roles?.map((role) => {
                  if (role.id === undefined) return null;
                  const escolhido = field.value?.includes(role.id) ?? false;
                  return (
                    <Bilhete
                      key={role.id}
                      ingresso={role}
                      escolhido={escolhido}
                      // um só por grupo; clicar de novo desmarca
                      onEscolher={() =>
                        field.onChange(escolhido ? [] : [role.id])
                      }
                    />
                  );
                })}
              </>
            )}
          />
        </Box>
      ))}

      {erroDeAlgumGrupo && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {erroDeAlgumGrupo}
        </Alert>
      )}

      {isMinor && (
        <MinorTermNotice
          idade={idadeDoTermo}
          minorTermUrl={minorTermUrl}
          signedTermFile={signedTermFile}
          onSignedTermFileChange={onSignedTermFileChange}
          lido={avisoLido}
          onLidoChange={onAvisoLidoChange}
        />
      )}
    </Box>
  );
}

export { FormSelectRole };
