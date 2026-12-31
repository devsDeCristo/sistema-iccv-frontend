import { ReactNode } from 'react';
import {
  Alert,
  Box,
  ButtonBase,
  Theme,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Check,
  GroupsOutlined,
  LockOutlined,
  ScheduleOutlined,
} from '@mui/icons-material';
import { Controller, useFormContext } from 'react-hook-form';
import { MarcaDeEscolha } from '../../../events/components/marcaDeEscolha';
import { tom } from '../../../events/coresDaPagina';
import { ocupacao, Ocupacao } from '../../../events/utils';
import {
  EventDetails,
  GroupRole,
  PayLoadGroup,
  SelectGroupRoleFormType,
} from '../types';
import {
  EstadoDoGrupo,
  estadoDoGrupo,
  quandoDoGrupo,
  useAgoraDosGrupos,
} from '../groups';

/** O raio do anel das vagas; `pathLength` o conta de 0 a 100 */
const RAIO = 27.5;

type CorDaEtiqueta = 'success' | 'info' | 'warning' | 'neutra';

interface SituacaoDoGrupo {
  /** Não dá para escolher: já inscrito, na espera ou fora do prazo */
  travado: boolean;
  etiqueta?: { texto: string; cor: CorDaEtiqueta };
  /** No lugar do anel, quando não há vagas a mostrar */
  icone: ReactNode;
}

function situacaoDoGrupo(
  grupo: GroupRole,
  estado: EstadoDoGrupo,
  vagas: Ocupacao,
  grupos?: PayLoadGroup
): SituacaoDoGrupo {
  if (grupos?.present?.some((g) => g.id === grupo.id)) {
    return {
      travado: true,
      etiqueta: { texto: 'Você já está inscrito', cor: 'success' },
      icone: <Check />,
    };
  }
  if (grupos?.waitlist?.some((g) => g.id === grupo.id)) {
    return {
      travado: true,
      etiqueta: { texto: 'Na lista de espera', cor: 'info' },
      icone: <GroupsOutlined />,
    };
  }
  if (estado === 'agendado') {
    return {
      travado: true,
      etiqueta: { texto: `Abre ${quandoDoGrupo(grupo.opensAt!)}`, cor: 'info' },
      icone: <ScheduleOutlined />,
    };
  }
  if (estado !== 'aberto') {
    return {
      travado: true,
      etiqueta: { texto: 'Inscrições encerradas', cor: 'neutra' },
      icone: <LockOutlined />,
    };
  }
  return {
    travado: false,
    etiqueta:
      // nula é sem limite ou com as vagas ocultas, e não lotado
      grupo.capacity != null && vagas.situacao === 'esgotado'
        ? { texto: 'Só lista de espera', cor: 'warning' }
        : undefined,
    icone: <GroupsOutlined />,
  };
}

const Etiqueta = ({
  cor,
  children,
}: {
  cor: CorDaEtiqueta;
  children: string;
}) => (
  <Box
    component="span"
    sx={(theme) => {
      const tinta =
        cor === 'neutra'
          ? theme.palette.text.secondary
          : theme.palette[cor].main;
      return {
        px: 1.25,
        py: '2px',
        borderRadius: 99,
        fontSize: 13,
        fontWeight: 600,
        lineHeight: 1.45,
        color: tinta,
        backgroundColor: `color-mix(in srgb, ${tinta} 14%, transparent)`,
      };
    }}
  >
    {children}
  </Box>
);

const suave = (theme: Theme, parte: number) =>
  `color-mix(in srgb, ${theme.palette.text.secondary} ${parte}%, ${theme.palette.background.paper})`;

interface CartaoDoGrupoProps {
  grupo: GroupRole;
  posicao: number;
  situacao: SituacaoDoGrupo;
  vagas: Ocupacao;
  mostrarVagas: boolean;
  escolhido: boolean;
  onAlternar: () => void;
}

function CartaoDoGrupo({
  grupo,
  posicao,
  situacao,
  vagas,
  mostrarVagas,
  escolhido,
  onAlternar,
}: CartaoDoGrupoProps) {
  const theme = useTheme();
  const { travado, etiqueta, icone } = situacao;
  const comAnel = !travado && mostrarVagas;
  // poucas vagas, ou nenhuma: o anel sai na cor de atenção
  const apertado = vagas.situacao !== 'aberto';

  const styles = {
    cartao: {
      ...tom(posicao),
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'grid',
      gridTemplateColumns: {
        xs: '54px minmax(0, 1fr) auto',
        sm: '60px minmax(0, 1fr) auto',
      },
      alignItems: 'center',
      justifyContent: 'stretch',
      gap: { xs: 1.5, sm: 2 },
      minHeight: 84,
      p: { xs: 1.5, sm: 2 },
      borderRadius: '16px',
      border: '1px solid',
      borderColor: escolhido ? 'var(--c)' : 'divider',
      backgroundColor: 'background.paper',
      textAlign: 'left',
      boxShadow: escolhido
        ? 'inset 0 0 0 1px var(--c), 0 14px 26px -18px color-mix(in srgb, var(--c) 80%, #1A1024)'
        : '0 1px 2px rgba(40, 24, 50, .05), 0 10px 22px -18px rgba(40, 24, 50, .4)',
      transition: 'translate .25s, border-color .25s, box-shadow .25s',
      // o brilho na cor do grupo, por trás do anel
      '&::before, &::after': {
        content: '""',
        position: 'absolute',
        zIndex: -1,
        inset: 0,
        transition: 'opacity .3s',
      },
      '&::before': {
        backgroundImage:
          'radial-gradient(150px 130px at 46px 50%, color-mix(in srgb, var(--p) 17%, transparent), transparent 72%)',
      },
      '&::after': {
        opacity: escolhido ? 1 : 0,
        backgroundImage:
          'linear-gradient(100deg, color-mix(in srgb, var(--p) 21%, transparent), color-mix(in srgb, var(--p) 7%, transparent) 70%)',
      },
      '&:hover': { translate: '0 -3px', borderColor: 'var(--c)' },
      '&.Mui-focusVisible': {
        outline: '3px solid var(--c)',
        outlineOffset: '2px',
      },
      '@keyframes chegar': { from: { opacity: 0, translate: '0 14px' } },
      '@media (prefers-reduced-motion: no-preference)': {
        animation: `chegar .5s ${posicao * 60}ms cubic-bezier(.2, .7, .2, 1) backwards`,
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    travado: {
      cursor: 'default',
      boxShadow: 'none',
      borderColor: 'divider',
      backgroundColor: suave(theme, 6),
      '&::before': { opacity: 0 },
      '&:hover': {},
    },
    anel: {
      display: 'grid',
      placeItems: 'center',
      width: { xs: 54, sm: 60 },
      height: { xs: 54, sm: 60 },
      borderRadius: '50%',
      color: travado ? 'text.secondary' : 'var(--t)',
      backgroundColor: travado ? suave(theme, 11) : 'background.paper',
      '& > *': { gridArea: '1 / 1' },
      '& .arcos': {
        width: '100%',
        height: '100%',
        rotate: '-90deg',
        overflow: 'visible',
        fill: 'none',
        strokeWidth: 4,
      },
      '& .fundo': { stroke: suave(theme, 20) },
      '& .arco': {
        stroke: apertado ? theme.palette.warning.main : 'var(--c)',
        strokeLinecap: 'round',
        '@keyframes desenhar': { from: { strokeDasharray: '0 200' } },
        '@media (prefers-reduced-motion: no-preference)': {
          animation: `desenhar 1s ${150 + posicao * 60}ms cubic-bezier(.2, .7, .2, 1) backwards`,
        },
      },
      '& b': {
        fontSize: { xs: 18, sm: 20 },
        fontWeight: 600,
        lineHeight: 1,
        color: apertado ? 'warning.main' : 'text.primary',
        fontVariantNumeric: 'tabular-nums',
      },
    },
  };

  return (
    <ButtonBase
      disableRipple
      role="checkbox"
      aria-checked={escolhido}
      aria-disabled={travado}
      onClick={travado ? undefined : onAlternar}
      sx={travado ? { ...styles.cartao, ...styles.travado } : styles.cartao}
    >
      <Box component="span" aria-hidden sx={styles.anel}>
        {comAnel ? (
          <>
            <svg className="arcos" viewBox="0 0 60 60">
              <circle className="fundo" cx="30" cy="30" r={RAIO} />
              {vagas.restantes > 0 && (
                <circle
                  className="arco"
                  cx="30"
                  cy="30"
                  r={RAIO}
                  pathLength={100}
                  strokeDasharray={`${100 - vagas.percentual} 200`}
                />
              )}
            </svg>
            <b>{vagas.restantes}</b>
          </>
        ) : (
          icone
        )}
      </Box>

      <Box
        component="span"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 1.25,
          rowGap: 0.5,
          minWidth: 0,
          '& strong': {
            width: '100%',
            fontSize: { xs: 16, sm: 18 },
            fontWeight: 600,
            lineHeight: 1.25,
            overflowWrap: 'anywhere',
            color: travado ? 'text.secondary' : 'text.primary',
          },
          '& .vagas': {
            fontSize: 14,
            lineHeight: 1.4,
            color: 'text.secondary',
          },
        }}
      >
        <strong>{grupo.name}</strong>
        {comAnel && (
          <span className="vagas">
            {vagas.restantes === 1 ? 'vaga livre' : 'vagas livres'} de{' '}
            {grupo.capacity}
          </span>
        )}
        {!travado && !mostrarVagas && !etiqueta && (
          <span className="vagas">Inscrições abertas</span>
        )}
        {etiqueta && <Etiqueta cor={etiqueta.cor}>{etiqueta.texto}</Etiqueta>}
      </Box>

      {!travado && <MarcaDeEscolha marcada={escolhido} />}
    </ButtonBase>
  );
}

interface FormSelectGroupRoleProps {
  event: EventDetails;
  groups?: PayLoadGroup;
}

/**
 * Primeiro passo: de quais grupos a pessoa quer participar. Cada grupo é um
 * cartão inteiro clicável, na cor dele, com o anel das vagas que sobram.
 */
function FormSelectGroupRole({ event, groups }: FormSelectGroupRoleProps) {
  const {
    control,
    formState: { errors },
  } = useFormContext<SelectGroupRoleFormType>();
  const escondeVagas = !!event.data?.hideVacancies;
  // o grupo agendado libera sozinho na hora, sem recarregar a página
  const agora = useAgoraDosGrupos(event.groupRoles, event.endDate);

  const visiveis = (event.groupRoles ?? []).flatMap((grupo, posicao) => {
    if (grupo.id === undefined) return [];
    const inscritos = (grupo.roles ?? []).reduce(
      (total, role) => total + (role.registered ?? 0),
      0
    );
    const vagas = ocupacao(inscritos, grupo.capacity);
    const estado = estadoDoGrupo(grupo, agora, event.endDate);
    const situacao = situacaoDoGrupo(grupo, estado, vagas, groups);
    const participa = [
      ...(groups?.present ?? []),
      ...(groups?.waitlist ?? []),
    ].some((g) => g.id === grupo.id);
    // desligado some; quem já está nele ainda vê o próprio grupo
    if (estado === 'inativo' && !participa) return [];
    return [{ grupo, id: grupo.id, posicao, vagas, situacao }];
  });

  return (
    <Box>
      <Typography
        component="h2"
        sx={{ fontSize: { xs: 18, sm: 20 }, fontWeight: 600 }}
      >
        De quais grupos você quer participar?
      </Typography>
      <Typography color="text.secondary">
        Dá para escolher mais de um.
      </Typography>

      <Controller
        name="groupRoleId"
        control={control}
        render={({ field }) => (
          <Box
            role="group"
            aria-label="Grupos do evento"
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md:
                  visiveis.length > 1
                    ? 'repeat(2, minmax(0, 1fr))'
                    : 'minmax(0, 1fr)',
              },
              gap: 1.5,
              mt: { xs: 1.5, sm: 2 },
            }}
          >
            {visiveis.map(({ grupo, id, posicao, vagas, situacao }) => {
              const escolhido = field.value?.includes(id) ?? false;
              return (
                <CartaoDoGrupo
                  key={id}
                  grupo={grupo}
                  posicao={posicao}
                  situacao={situacao}
                  vagas={vagas}
                  mostrarVagas={!escondeVagas && (grupo.capacity ?? 0) > 0}
                  escolhido={escolhido}
                  onAlternar={() =>
                    field.onChange(
                      escolhido
                        ? field.value.filter((outro) => outro !== id)
                        : [...(field.value ?? []), id]
                    )
                  }
                />
              );
            })}
          </Box>
        )}
      />

      {errors.groupRoleId && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {errors.groupRoleId.message}
        </Alert>
      )}
    </Box>
  );
}

export { FormSelectGroupRole };
