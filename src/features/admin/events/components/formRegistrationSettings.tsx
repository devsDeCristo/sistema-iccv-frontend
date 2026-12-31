import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Popover,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  ArrowDownward,
  ArrowUpward,
  GroupsOutlined,
  Schedule,
} from '@mui/icons-material';
import { Controller, useFormContext } from 'react-hook-form';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { SeletorDeIntervalo } from '../../../../components/seletorDeIntervalo';
import { formatCurrency } from '../../../../utils';
import { estadoDoGrupo, quandoDoGrupo } from '../groups';
import { GroupRole, RegistrationSettingsFormType } from '../types';
import { Campo, CampoDePreco, CampoDeQuantidade } from './cadastro/campos';
import {
  AdicionarNaLista,
  CartaoPicotado,
  Remover,
  TituloDoPasso,
} from './cadastro/pecas';
import { useAbertos } from './cadastro/useAbertos';

type Formulario = RegistrationSettingsFormType;

/**
 * Grupo e valor nascem vazios, mas o schema pede número em `capacity` e
 * `price`: é a validação que cobra o preenchimento, não o valor inicial.
 */
const grupoVazio = (): GroupRole => ({
  name: '',
  capacity: null as unknown as number,
  link: '',
  roles: [],
});

const valorVazio = () => ({
  price: null as unknown as number,
  description: '',
});

const somar = (grupo: GroupRole, parte: 'registered' | 'waitlisted') =>
  (grupo.roles ?? []).reduce((total, valor) => total + (valor[parte] ?? 0), 0);

const plural = (quantidade: number, um: string, varios: string) =>
  `${quantidade} ${quantidade === 1 ? um : varios}`;

/** O que se lê com o grupo fechado: vagas, espera e quanto custa */
function resumoDoGrupo(grupo: GroupRole) {
  const inscritos = somar(grupo, 'registered');
  const espera = somar(grupo, 'waitlisted');
  const precos = (grupo.roles ?? []).map(({ price }) => price ?? 0);
  const [menor, maior] = [Math.min(...precos), Math.max(...precos)];

  return [
    grupo.capacity
      ? `${inscritos ? `${inscritos} de ` : ''}${plural(grupo.capacity, 'vaga', 'vagas')}`
      : inscritos
        ? plural(inscritos, 'inscrito', 'inscritos')
        : 'sem vagas',
    espera && `${espera} na espera`,
    !precos.length
      ? 'nenhum valor'
      : !maior
        ? 'grátis'
        : menor === maior
          ? formatCurrency(maior)
          : `${menor ? formatCurrency(menor) : 'grátis'} a ${formatCurrency(maior)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** O selo do grupo; aberto sem data para encerrar é o normal, e não tem */
function seloDoGrupo(grupo: GroupRole) {
  const estado = estadoDoGrupo(grupo);
  if (estado === 'inativo') return { texto: 'Desligado' };
  if (estado === 'encerrado') return { texto: 'Encerrado' };
  if (estado === 'agendado') {
    return {
      texto: `Abre ${quandoDoGrupo(grupo.opensAt!)}`,
      cor: 'info' as const,
    };
  }
  return grupo.closesAt
    ? {
        texto: `Aberto até ${quandoDoGrupo(grupo.closesAt)}`,
        cor: 'success' as const,
      }
    : null;
}

interface CartaoDoGrupoProps {
  index: number;
  grupo: GroupRole;
  aberto: boolean;
  onAlternar: () => void;
  onRemover: () => void;
  /** Sem ele, já está na ponta da lista */
  onSubir?: () => void;
  onDescer?: () => void;
  onMudarValores: (valores: GroupRole['roles']) => void;
}

function CartaoDoGrupo({
  index,
  grupo,
  aberto,
  onAlternar,
  onRemover,
  onSubir,
  onDescer,
  onMudarValores,
}: CartaoDoGrupoProps) {
  const {
    control,
    setValue,
    formState: { errors, defaultValues },
  } = useFormContext<Formulario>();
  const [ancora, setAncora] = useState<HTMLElement | null>(null);

  const valores = grupo.roles ?? [];
  const inscritos = somar(grupo, 'registered');
  const temInscricoes = inscritos + somar(grupo, 'waitlisted') > 0;
  const nome = grupo.name?.trim() || `Grupo ${index + 1}`;
  const selo = seloDoGrupo(grupo);
  const temDatas = !!grupo.opensAt || !!grupo.closesAt;
  const erroNasDatas = errors.groupRoles?.[index]?.closesAt;
  const precoSalvo = (id?: string) =>
    id &&
    (defaultValues?.groupRoles as GroupRole[] | undefined)
      ?.flatMap(({ roles }) => roles)
      .find((valor) => valor.id === id)?.price;

  const mudarDatas = (de: Date | null, ate: Date | null) => {
    const opcoes = { shouldDirty: true, shouldValidate: true };
    setValue(`groupRoles.${index}.opensAt`, de?.toISOString() ?? null, opcoes);
    setValue(
      `groupRoles.${index}.closesAt`,
      ate?.toISOString() ?? null,
      opcoes
    );
  };

  const setas = [
    { rotulo: 'Subir grupo', Icone: ArrowUpward, faz: onSubir },
    { rotulo: 'Descer grupo', Icone: ArrowDownward, faz: onDescer },
  ];

  return (
    <>
      <CartaoPicotado
        aberto={aberto}
        onAlternar={onAlternar}
        apagado={grupo.active === false}
        resumo={
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 16,
                fontWeight: 600,
                lineHeight: 1.3,
                color:
                  grupo.active === false ? 'text.secondary' : 'text.primary',
              }}
            >
              {nome}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              {resumoDoGrupo(grupo)}
            </Typography>
            {inscritos > 0 && grupo.capacity > 0 && (
              <LinearProgress
                aria-hidden
                variant="determinate"
                value={Math.min(100, (inscritos / grupo.capacity) * 100)}
                color={inscritos >= grupo.capacity ? 'warning' : 'primary'}
                sx={{ maxWidth: 260, mt: 0.5, height: 5, borderRadius: 99 }}
              />
            )}
          </Box>
        }
        acoes={
          <>
            {selo && (
              <Chip
                size="small"
                color={selo.cor}
                label={selo.texto}
                sx={{ mr: { xs: 'auto', md: 0.5 }, ml: { xs: 1, md: 0 } }}
              />
            )}
            {/* juntos: no celular descem inteiros quando o selo é comprido */}
            <Stack direction="row" gap={0.5}>
              {setas.map(({ rotulo, Icone, faz }) => (
                <Tooltip key={rotulo} title={rotulo}>
                  {/* o `span` segura a dica com o botão desabilitado */}
                  <span>
                    <IconButton
                      aria-label={rotulo}
                      disabled={!faz}
                      onClick={faz}
                    >
                      <Icone sx={{ fontSize: 20 }} />
                    </IconButton>
                  </span>
                </Tooltip>
              ))}
              <Tooltip
                title={
                  erroNasDatas
                    ? 'Datas inválidas: confira a abertura automática'
                    : 'Abertura automática'
                }
              >
                <IconButton
                  aria-label="Abertura automática"
                  color={erroNasDatas ? 'error' : temDatas ? 'info' : 'default'}
                  onClick={(e) => setAncora(e.currentTarget)}
                >
                  <Schedule sx={{ fontSize: 20 }} />
                </IconButton>
              </Tooltip>
              <Remover
                rotulo="Remover grupo"
                preso={
                  temInscricoes && 'Grupo com inscrições não pode ser removido'
                }
                onClick={onRemover}
              />
            </Stack>
          </>
        }
        chave={
          <Controller
            control={control}
            name={`groupRoles.${index}.active`}
            render={({ field: { onChange, value } }) => (
              <Tooltip
                title={
                  value !== false
                    ? 'Grupo ligado: recebe inscrições'
                    : 'Grupo desligado: some da inscrição'
                }
              >
                <Switch
                  checked={value !== false}
                  onChange={(_, ligado) => onChange(ligado)}
                  inputProps={{
                    'aria-label': `${nome} recebe inscrições`,
                  }}
                />
              </Tooltip>
            )}
          />
        }
      >
        <Stack gap={2}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr) 104px',
                md: 'minmax(0, 1fr) 104px minmax(0, 1fr)',
              },
              gap: 1.5,
              '& > :last-child': { gridColumn: { xs: '1 / -1', md: 'auto' } },
            }}
          >
            <Campo<Formulario>
              name={`groupRoles.${index}.name`}
              label="Nome do grupo"
              placeholder="Ex.: Completo"
            />
            <CampoDeQuantidade<Formulario>
              name={`groupRoles.${index}.capacity`}
              label="Vagas"
              placeholder="200"
            />
            <Campo<Formulario>
              name={`groupRoles.${index}.link`}
              label="Link do grupo"
              opcional
              placeholder="https://chat.whatsapp.com/..."
            />
          </Box>

          {grupo.capacity > 0 && inscritos > grupo.capacity && (
            <Alert severity="warning">
              {plural(inscritos, 'inscrito', 'inscritos')} para{' '}
              {plural(grupo.capacity, 'vaga', 'vagas')}. Ninguém perde a
              inscrição, mas o grupo fica lotado.
            </Alert>
          )}

          <Stack gap={1} alignItems="flex-start">
            <Typography component="h4" sx={{ fontSize: 14, fontWeight: 600 }}>
              Valores
            </Typography>
            {(!valores.length || temInscricoes) && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {valores.length
                  ? 'O grupo e os valores que já têm inscrições não podem ser removidos.'
                  : 'Sem um valor, ninguém consegue se inscrever neste grupo.'}
              </Typography>
            )}
            {valores.map((valor, i) => {
              const nele = (valor.registered ?? 0) + (valor.waitlisted ?? 0);
              const antes = precoSalvo(valor.id);
              const mudou =
                typeof antes === 'number' &&
                valor.price !== null &&
                valor.price !== antes;

              return (
                <Box
                  key={valor.id ?? `valor-${i}`}
                  sx={{
                    width: '100%',
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr) 112px 48px',
                      sm: 'minmax(0, 1fr) 134px 56px',
                    },
                    gap: 1,
                  }}
                >
                  <Campo<Formulario>
                    name={`groupRoles.${index}.roles.${i}.description`}
                    placeholder="Ex.: 13 a 20 anos"
                    inputProps={{ 'aria-label': 'Para quem é o valor' }}
                  />
                  <CampoDePreco<Formulario>
                    name={`groupRoles.${index}.roles.${i}.price`}
                    inputProps={{ 'aria-label': 'Preço', step: 'any' }}
                  />
                  <Box sx={{ display: 'grid', placeItems: 'center start' }}>
                    <Remover
                      rotulo="Remover valor"
                      preso={
                        nele > 0 && 'Valor com inscrições não pode ser removido'
                      }
                      quantos={nele}
                      onClick={() =>
                        onMudarValores(valores.filter((_, v) => v !== i))
                      }
                    />
                  </Box>
                  {mudou && nele > 0 && (
                    <Typography
                      sx={{
                        gridColumn: '1 / -1',
                        fontSize: 13,
                        color: 'text.secondary',
                      }}
                    >
                      Antes {formatCurrency(antes)}. Vale para quem ainda não
                      pagou.
                    </Typography>
                  )}
                </Box>
              );
            })}
            <Button
              startIcon={<Add />}
              onClick={() => onMudarValores([...valores, valorVazio()])}
            >
              Adicionar valor
            </Button>
          </Stack>
        </Stack>
      </CartaoPicotado>

      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: { p: 2, width: 340, maxWidth: 'calc(100vw - 32px)' },
        }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
          Abertura automática
        </Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          O grupo abre e encerra as inscrições sozinho.
        </Typography>
        {grupo.active === false && (
          <Alert severity="info" sx={{ mt: 1.5 }}>
            O grupo está desligado: as datas só valem com ele ligado.
          </Alert>
        )}
        <SeletorDeIntervalo
          label="Inscrições abertas"
          semInicio="desde já"
          semFim="sem data"
          value={{
            de: grupo.opensAt ? new Date(grupo.opensAt) : null,
            ate: grupo.closesAt ? new Date(grupo.closesAt) : null,
          }}
          onChange={({ de, ate }) => mudarDatas(de, ate)}
          error={!!erroNasDatas}
          helperText={erroNasDatas?.message}
          sx={{ width: '100%', mt: 2 }}
        />
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
          <Button disabled={!temDatas} onClick={() => mudarDatas(null, null)}>
            Limpar datas
          </Button>
          <Button variant="contained" onClick={() => setAncora(null)}>
            Pronto
          </Button>
        </Stack>
      </Popover>
    </>
  );
}

/** Passo 7: os grupos de inscrição e quanto cada um paga */
function FormRegistrationSettings() {
  const { setValue, watch } = useFormContext<Formulario>();
  const grupos = (watch('groupRoles') ?? []) as GroupRole[];
  const { abertos, alternar, mudar } = useAbertos('groupRoles', grupos.length);
  const [aRemover, setARemover] = useState<number | null>(null);

  const atualizar = (proximos: GroupRole[]) =>
    setValue('groupRoles', proximos as Formulario['groupRoles']);

  const adicionar = () => {
    atualizar([...grupos, grupoVazio()]);
    mudar((atual) => [...atual, true]);
  };

  const remover = () => {
    const fica = (_: unknown, i: number) => i !== aRemover;
    atualizar(grupos.filter(fica));
    mudar((atual) => atual.filter(fica));
    setARemover(null);
  };

  /** A ordem da lista é a ordem na página do evento */
  const mover = (index: number, para: number) => {
    const trocar = <T,>(lista: T[]) => {
      const proxima = [...lista];
      [proxima[index], proxima[para]] = [proxima[para], proxima[index]];
      return proxima;
    };
    atualizar(trocar(grupos));
    mudar(trocar);
  };

  const vagas = grupos.reduce((n, { capacity }) => n + (capacity ?? 0), 0);

  return (
    <>
      <TituloDoPasso
        titulo="Grupos e valores"
        total={
          grupos.length > 0 &&
          `${plural(grupos.length, 'grupo', 'grupos')}, ${plural(vagas, 'vaga', 'vagas')}`
        }
      >
        Os grupos separam as pessoas, como “Completo” e “Diárias”. Dentro de
        cada um, os valores mudam por idade ou tipo de ingresso.
      </TituloDoPasso>

      {grupos.length ? (
        <Stack gap={1.5}>
          {grupos.map((grupo, i) => (
            <CartaoDoGrupo
              key={grupo.id ?? `grupo-${i}`}
              index={i}
              grupo={grupo}
              aberto={abertos[i]}
              onAlternar={() => alternar(i)}
              onRemover={() => setARemover(i)}
              onSubir={i > 0 ? () => mover(i, i - 1) : undefined}
              onDescer={
                i < grupos.length - 1 ? () => mover(i, i + 1) : undefined
              }
              onMudarValores={(roles) =>
                atualizar(grupos.map((g, k) => (k === i ? { ...g, roles } : g)))
              }
            />
          ))}
          <AdicionarNaLista onClick={adicionar}>
            Adicionar grupo
          </AdicionarNaLista>
        </Stack>
      ) : (
        <EstadoVazio
          solto
          desenho={<GroupsOutlined color="disabled" />}
          titulo="Nenhum grupo criado"
          acao={
            <Button variant="contained" startIcon={<Add />} onClick={adicionar}>
              Adicionar grupo
            </Button>
          }
        >
          Sem grupo não há como se inscrever no evento.
        </EstadoVazio>
      )}

      <ConfirmModal
        open={aRemover !== null}
        onClose={() => setARemover(null)}
        title="Remover grupo?"
        message={
          aRemover === null
            ? ''
            : `${grupos[aRemover]?.name?.trim() || `Grupo ${aRemover + 1}`} e os valores dele saem do evento.`
        }
        onConfirm={remover}
        confirmLabel="Remover"
        perigo
      />
    </>
  );
}

export { FormRegistrationSettings };
