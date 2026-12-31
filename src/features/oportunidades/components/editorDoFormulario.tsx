import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  ListSubheader,
  Menu,
  MenuItem,
  Switch,
  TextField,
  Theme,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  ArrowDownward,
  ArrowDropDownCircleOutlined,
  ArrowUpward,
  CheckBoxOutlineBlank,
  CheckBoxOutlined,
  Close,
  DeleteOutline,
  DescriptionOutlined,
  LinkOutlined,
  NotesOutlined,
  PaymentsOutlined,
  RadioButtonChecked,
  RadioButtonUnchecked,
  ShortTextOutlined,
} from '@mui/icons-material';
import {
  DE_ESCOLHA,
  LIMITES,
  NOME_DO_TIPO,
  TIPOS_PROPRIOS,
  padraoQueFaltam,
} from '../formulario';
import { Campo, TipoDeCampo } from '../types';

const ICONE_DO_TIPO: Record<TipoDeCampo, typeof Add> = {
  CURRICULO: DescriptionOutlined,
  PRETENSAO_SALARIAL: PaymentsOutlined,
  MENSAGEM: ShortTextOutlined,
  REDE_SOCIAL: LinkOutlined,
  TEXTO: NotesOutlined,
  SELECAO: ArrowDropDownCircleOutlined,
  CAIXAS: CheckBoxOutlined,
  OPCAO_UNICA: RadioButtonChecked,
};

/** O cartão de um campo: a faixa do módulo marca o que está sendo editado */
const cartaoSx = ({ palette }: Theme) => ({
  position: 'relative',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gridTemplateAreas: '"nome mover" "meio meio" "chave chave"',
  alignItems: 'start',
  gap: 1.5,
  py: 1.5,
  pl: 2,
  pr: 1.5,
  border: `1px solid ${palette.divider}`,
  borderRadius: 3,
  transition: 'box-shadow .2s',
  '&::before': {
    content: '""',
    position: 'absolute',
    left: '-1px',
    top: 12,
    bottom: 12,
    width: 4,
    borderRadius: '0 4px 4px 0',
    backgroundColor: palette.secondary.main,
    transform: 'scaleY(0)',
    transition: 'transform .25s cubic-bezier(.3, 1.3, .5, 1)',
  },
  '&:focus-within': {
    boxShadow: `0 4px 14px ${alpha(palette.secondary.main, 0.14)}`,
    '&::before': { transform: 'none' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    '&, &::before': { transition: 'none' },
  },
});

/** O campo pronto só tem a chave: na tela larga, uma linha basta */
const prontoSx = {
  gridTemplateAreas: {
    xs: '"nome mover" "chave chave"',
    sm: '"nome chave mover"',
  },
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr) auto',
    sm: 'minmax(0, 1fr) auto auto',
  },
  alignItems: 'center',
  py: { sm: 1 },
};

function BotaoDoCampo({
  titulo,
  nome,
  perigo,
  disabled,
  onClick,
  children,
}: {
  titulo: string;
  nome: string;
  perigo?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip title={titulo}>
      <span>
        <IconButton
          disabled={disabled}
          onClick={onClick}
          aria-label={`${titulo} ${nome}`}
          sx={{
            width: { xs: 44, lg: 32 },
            height: { xs: 44, lg: 32 },
            color: 'text.secondary',
            '& svg': { fontSize: 18 },
            ...(perigo && { '&:hover': { color: 'error.main' } }),
          }}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}

const novoId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now()}`;

/**
 * As opções de uma pergunta de escolha, uma por campo, como no Google Forms:
 * o marcador do tipo (círculo, quadrado ou número), o texto e o X. Enter na
 * última cria a próxima; "Adicionar opção" também.
 */
function EditorDeOpcoes({
  tipo,
  opcoes,
  onChange,
}: {
  tipo: TipoDeCampo;
  opcoes: string[];
  onChange: (opcoes: string[]) => void;
}) {
  const campos = useRef<(HTMLInputElement | null)[]>([]);
  const [focar, setFocar] = useState<number | null>(null);
  const cheio = opcoes.length >= LIMITES.opcoes;

  // foca a opção recém-criada depois que ela existe na tela
  useEffect(() => {
    if (focar === null) return;
    campos.current[focar]?.focus();
    setFocar(null);
  }, [focar]);

  const adicionar = () => {
    if (cheio) return;
    onChange([...opcoes, '']);
    setFocar(opcoes.length);
  };

  const marcador = (i: number) =>
    tipo === 'OPCAO_UNICA' ? (
      <RadioButtonUnchecked sx={{ fontSize: 20 }} />
    ) : tipo === 'CAIXAS' ? (
      <CheckBoxOutlineBlank sx={{ fontSize: 20 }} />
    ) : (
      <Typography sx={{ fontSize: 13 }}>{i + 1}.</Typography>
    );
  const linhaSx = {
    display: 'grid',
    gridTemplateColumns: { xs: '24px 1fr 44px', lg: '24px 1fr 36px' },
    alignItems: 'center',
    gap: 1,
    color: 'text.secondary',
    '& > :first-of-type': { justifySelf: 'center' },
  };

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      {opcoes.map((opcao, i) => (
        <Box key={i} sx={linhaSx}>
          <Box display="grid">{marcador(i)}</Box>
          <TextField
            fullWidth
            placeholder={`Opção ${i + 1}`}
            value={opcao}
            inputRef={(el) => (campos.current[i] = el)}
            onChange={(e) =>
              onChange(opcoes.map((o, j) => (j === i ? e.target.value : o)))
            }
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (i === opcoes.length - 1) adicionar();
              else campos.current[i + 1]?.focus();
            }}
            inputProps={{ maxLength: 100, 'aria-label': `Opção ${i + 1}` }}
          />
          <Tooltip title="Remover opção">
            <IconButton
              onClick={() => onChange(opcoes.filter((_, j) => j !== i))}
              aria-label={`Remover opção ${i + 1}`}
            >
              <Close sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>
      ))}
      {!cheio && (
        <Box sx={linhaSx}>
          <Box display="grid">{marcador(opcoes.length)}</Box>
          <Button onClick={adicionar} sx={{ justifySelf: 'start', px: 1 }}>
            Adicionar opção
          </Button>
        </Box>
      )}
    </Box>
  );
}

/**
 * O formulário de candidatura da vaga. Já vem com os campos prontos
 * (currículo, pretensão salarial, mensagem e um por rede social), que o admin
 * pode tirar ou exigir; e ele acrescenta perguntas próprias. A ordem daqui é
 * a da página de candidatura.
 */
export function EditorDoFormulario({
  campos,
  onChange,
}: {
  campos: Campo[];
  onChange: (campos: Campo[]) => void;
}) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const faltam = padraoQueFaltam(campos);
  const cheio = campos.length >= LIMITES.campos;

  const mudar = (i: number, parte: Partial<Campo>) =>
    onChange(campos.map((c, j) => (j === i ? { ...c, ...parte } : c)));
  const mover = (i: number, para: number) => {
    const nova = [...campos];
    [nova[i], nova[para]] = [nova[para], nova[i]];
    onChange(nova);
  };
  const adicionar = (campo: Campo) => {
    onChange([...campos, campo]);
    setMenu(null);
  };

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {campos.length === 0 && (
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Sem campos: a candidatura é só um clique, com nome, celular e e-mail
          do perfil.
        </Typography>
      )}

      {campos.map((campo, i) => {
        const proprio = TIPOS_PROPRIOS.includes(campo.tipo);
        const nome = campo.rotulo || `pergunta ${i + 1}`;
        return (
          <Box
            component="section"
            aria-label={nome}
            key={campo.id}
            sx={proprio ? cartaoSx : [cartaoSx, prontoSx]}
          >
            {proprio ? (
              <TextField
                label={`Pergunta ${i + 1}`}
                value={campo.rotulo}
                onChange={(e) => mudar(i, { rotulo: e.target.value })}
                inputProps={{ maxLength: LIMITES.rotulo }}
                sx={{ gridArea: 'nome' }}
              />
            ) : (
              <Box sx={{ gridArea: 'nome', minWidth: 0 }}>
                <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
                  {campo.rotulo}
                </Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {NOME_DO_TIPO[campo.tipo]}
                </Typography>
              </Box>
            )}

            <Box sx={{ gridArea: 'mover', display: 'flex', mr: -0.5 }}>
              <BotaoDoCampo
                titulo="Subir"
                nome={nome}
                disabled={i === 0}
                onClick={() => mover(i, i - 1)}
              >
                <ArrowUpward />
              </BotaoDoCampo>
              <BotaoDoCampo
                titulo="Descer"
                nome={nome}
                disabled={i === campos.length - 1}
                onClick={() => mover(i, i + 1)}
              >
                <ArrowDownward />
              </BotaoDoCampo>
              <BotaoDoCampo
                titulo="Remover"
                nome={nome}
                perigo
                onClick={() => onChange(campos.filter((_, j) => j !== i))}
              >
                <DeleteOutline />
              </BotaoDoCampo>
            </Box>

            {proprio && (
              <Box sx={{ gridArea: 'meio', display: 'grid', gap: 1.5 }}>
                <TextField
                  select
                  label="Tipo de resposta"
                  value={campo.tipo}
                  onChange={(e) => {
                    const tipo = e.target.value as TipoDeCampo;
                    mudar(i, {
                      tipo,
                      // trocar para escolha começa com uma opção para digitar
                      ...(DE_ESCOLHA.includes(tipo) &&
                        !campo.opcoes?.length && { opcoes: [''] }),
                    });
                  }}
                >
                  {TIPOS_PROPRIOS.map((t) => (
                    <MenuItem key={t} value={t}>
                      {NOME_DO_TIPO[t]}
                    </MenuItem>
                  ))}
                </TextField>
                {DE_ESCOLHA.includes(campo.tipo) && (
                  <EditorDeOpcoes
                    tipo={campo.tipo}
                    opcoes={campo.opcoes ?? []}
                    onChange={(opcoes) => mudar(i, { opcoes })}
                  />
                )}
              </Box>
            )}

            <FormControlLabel
              sx={{
                gridArea: 'chave',
                justifySelf: 'end',
                gap: 1,
                m: 0,
                '& .MuiFormControlLabel-label': {
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'text.secondary',
                },
              }}
              labelPlacement="start"
              label="Obrigatório"
              control={
                <Switch
                  inputProps={{ 'aria-label': `Obrigatório: ${nome}` }}
                  checked={campo.obrigatorio}
                  onChange={(e) => mudar(i, { obrigatorio: e.target.checked })}
                />
              }
            />
          </Box>
        );
      })}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Button
          variant="outlined"
          startIcon={<Add />}
          disabled={cheio}
          onClick={(e) => setMenu(e.currentTarget)}
        >
          Adicionar campo
        </Button>
        {cheio && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            Até {LIMITES.campos} campos
          </Typography>
        )}
        <Menu
          anchorEl={menu}
          open={!!menu}
          onClose={() => setMenu(null)}
          slotProps={{
            paper: {
              sx: {
                width: 260,
                maxHeight: 360,
                '& .MuiListSubheader-root': {
                  fontSize: 12,
                  fontWeight: 600,
                  lineHeight: '28px',
                  color: 'text.secondary',
                  backgroundColor: 'transparent',
                },
                '& .MuiMenuItem-root': {
                  gap: 1.5,
                  minHeight: { xs: 44, lg: 36 },
                  fontSize: 14,
                  fontWeight: 500,
                  '& svg': {
                    fontSize: 18,
                    color: 'primary.main',
                    transition: 'transform .2s',
                  },
                  '&:hover svg': { transform: 'scale(1.14)' },
                },
              },
            },
          }}
        >
          <ListSubheader>Pergunta própria</ListSubheader>
          {TIPOS_PROPRIOS.map((tipo) => {
            const Icone = ICONE_DO_TIPO[tipo];
            return (
              <MenuItem
                key={tipo}
                onClick={() =>
                  adicionar({
                    id: novoId(),
                    tipo,
                    rotulo: '',
                    obrigatorio: false,
                    ...(DE_ESCOLHA.includes(tipo) && { opcoes: [''] }),
                  })
                }
              >
                <Icone />
                {NOME_DO_TIPO[tipo]}
              </MenuItem>
            );
          })}
          {faltam.length > 0 && <ListSubheader>Campos prontos</ListSubheader>}
          {faltam.map((campo) => {
            const Icone = ICONE_DO_TIPO[campo.tipo];
            return (
              <MenuItem key={campo.id} onClick={() => adicionar(campo)}>
                <Icone />
                {campo.rotulo}
              </MenuItem>
            );
          })}
        </Menu>
      </Box>
    </Box>
  );
}
