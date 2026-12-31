import { ReactNode } from 'react';
import {
  Box,
  Button,
  ButtonProps,
  IconButton,
  InputAdornment,
  Stack,
  TextFieldProps,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  ArrowBack,
  ArrowForward,
  Check,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from '@mui/icons-material';
import { Input } from '../../../components/input';
import { SimboloCarregando } from '../../../components/loading/simbolo';
import { ACAO, COR_DA_MARCA } from '../../../themes/cores';
import { campoDaEntrada, rotuloNaBorda, sobe } from './estilos';

/**
 * As peças que as telas de fora do sistema (login, recuperação de senha e
 * cadastro) dividem: o campo, o botão principal, a trilha dos passos e as
 * regras da senha.
 */

type CampoDaEntradaProps = Omit<TextFieldProps, 'label'> & {
  label: string;
  errorMessage?: string;
  /** Quase tudo aqui é obrigatório: quem se marca é o que não é */
  opcional?: boolean;
};

export function CampoDaEntrada({
  label,
  opcional = false,
  sx,
  ...props
}: CampoDaEntradaProps) {
  return (
    <Input
      required={!opcional}
      label={opcional ? `${label} (opcional)` : label}
      className="rotulo-na-borda"
      InputLabelProps={rotuloNaBorda}
      sx={[campoDaEntrada, ...(Array.isArray(sx) ? sx : [sx])]}
      {...props}
    />
  );
}

/** O olho do campo de senha */
export function OlhoDaSenha({
  aberta,
  aoAlternar,
}: {
  aberta: boolean;
  aoAlternar: () => void;
}) {
  return (
    <InputAdornment position="end">
      <IconButton
        aria-label={aberta ? 'Esconder a senha' : 'Mostrar a senha'}
        onClick={aoAlternar}
        // o foco continua no campo
        onMouseDown={(event) => event.preventDefault()}
        sx={{ width: { xs: 44, lg: 36 }, height: { xs: 44, lg: 36 } }}
      >
        {aberta ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
      </IconButton>
    </InputAdornment>
  );
}

/** O botão principal; `ocupado` é o que ele diz enquanto o servidor responde */
export function BotaoDaEntrada({
  ocupado,
  disabled,
  apagado = false,
  children,
  sx,
  ...props
}: ButtonProps & { ocupado?: string | false; apagado?: boolean }) {
  return (
    <Button
      variant="contained"
      fullWidth
      type="submit"
      disabled={disabled || !!ocupado}
      // o foco pelo teclado (ou posto por nós) é um contorno, e não uma mancha
      focusRipple={false}
      sx={[
        {
          height: { xs: 48, lg: 44 },
          mt: 3,
          gap: 1.25,
          fontSize: 16,
          borderRadius: '10px',
          boxShadow: `0 10px 20px -8px ${alpha(ACAO.fundo, 0.55)}`,
          '&:hover': {
            boxShadow: `0 14px 26px -8px ${alpha(ACAO.fundo, 0.6)}`,
          },
          '& > svg': { fontSize: 20, transition: 'translate .25s' },
          '&:hover > svg': { translate: '4px 0' },
          '&.Mui-focusVisible': {
            outline: `2px solid ${COR_DA_MARCA.dourado}`,
            outlineOffset: 2,
          },
          // esperando, continua cheio: apagado é só quando não dá para usar
          '&.Mui-disabled': {
            backgroundColor: ACAO.fundo,
            color: ACAO.texto,
            opacity: apagado ? 0.5 : 1,
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    >
      {ocupado ? (
        <>
          <SimboloCarregando tamanho={28} umaCor />
          <span role="status">{ocupado}...</span>
        </>
      ) : (
        <>
          {children}
          <ArrowForward />
        </>
      )}
    </Button>
  );
}

/** O título de cada passo e a explicação embaixo dele */
export function TituloDoPasso({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <>
      <Typography
        component="h1"
        sx={{
          fontSize: 24,
          fontWeight: 600,
          lineHeight: 1.3,
          letterSpacing: '-.025em',
          ...sobe(0),
        }}
      >
        {titulo}
      </Typography>
      <Typography
        sx={{
          mt: 0.75,
          mb: 3,
          fontSize: 14,
          lineHeight: 1.5,
          color: 'text.secondary',
          textWrap: 'pretty',
          ...sobe(1),
        }}
      >
        {children}
      </Typography>
    </>
  );
}

const CORES_DA_TRILHA = [
  COR_DA_MARCA.lilas,
  COR_DA_MARCA.dourado,
  COR_DA_MARCA.laranja,
];

interface TrilhaDePassosProps {
  passo: number;
  total: number;
  /** "Etapa 1 de 3", "2 de 6: Contato" */
  situacao: string;
  /** Embaixo de cada barra; sem eles, só as barras */
  nomes?: string[];
  /** Sem ter para onde voltar, `inicio` fica no lugar do botão */
  aoVoltar?: () => void;
  /** Esperando o servidor: voltar agora perderia a resposta */
  ocupada?: boolean;
  inicio?: string;
}

/** Em que passo a pessoa está, com as três cores da coroa */
export function TrilhaDePassos({
  passo,
  total,
  situacao,
  nomes,
  aoVoltar,
  ocupada,
  inicio,
}: TrilhaDePassosProps) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Stack
        direction="row"
        sx={{
          minHeight: { xs: 44, lg: 36 },
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 0.5,
        }}
      >
        {aoVoltar ? (
          <Button
            variant="text"
            startIcon={<ArrowBack />}
            onClick={aoVoltar}
            disabled={ocupada}
            sx={{
              ml: -1,
              minHeight: { xs: 44, lg: 36 },
              color: 'text.primary',
              fontSize: 14,
            }}
          >
            Voltar
          </Button>
        ) : (
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
            {inicio}
          </Typography>
        )}
        <Typography
          aria-live="polite"
          sx={{
            fontSize: 13,
            color: 'text.secondary',
            // em tela baixa a trilha sobe até a altura do botão do tema
            '@media (min-width: 900px) and (max-height: 819px)': { mr: 5.5 },
          }}
        >
          {situacao}
        </Typography>
      </Stack>

      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${total}, 1fr)`,
          gap: nomes ? 1 : 0.75,
        }}
      >
        {Array.from({ length: total }, (_, i) => (
          <Box key={i}>
            <Box
              sx={{
                height: 4,
                borderRadius: '4px',
                overflow: 'hidden',
                backgroundColor: 'divider',
                '&::after': {
                  content: '""',
                  display: 'block',
                  height: '100%',
                  backgroundColor: CORES_DA_TRILHA[Math.floor((i * 3) / total)],
                  transform: i <= passo ? 'none' : 'scaleX(0)',
                  transformOrigin: '0 50%',
                  transition: 'transform .7s cubic-bezier(.6,0,.2,1)',
                  '@media (prefers-reduced-motion: reduce)': {
                    transition: 'none',
                  },
                },
              }}
            />
            {nomes && (
              <Typography
                sx={{
                  mt: 1,
                  fontSize: 13,
                  lineHeight: 1.4,
                  fontWeight: i === passo ? 600 : 500,
                  color: i === passo ? 'text.primary' : 'text.secondary',
                }}
              >
                {nomes[i]}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** As regras da senha nova, marcadas enquanto a pessoa digita */
export function RegrasDaSenha({
  senha,
  repetida,
}: {
  senha: string;
  repetida: string;
}) {
  const regras = [
    { texto: '8 caracteres ou mais', cumprida: senha.length >= 8 },
    {
      texto: 'As duas senhas são iguais',
      cumprida: !!senha && senha === repetida,
    },
  ];

  return (
    <Stack component="ul" sx={{ gap: 0.75, m: 0, p: 0 }}>
      {regras.map(({ texto, cumprida }) => (
        <Stack
          key={texto}
          component="li"
          direction="row"
          sx={{
            alignItems: 'center',
            gap: 1,
            fontSize: 14,
            color: cumprida ? 'text.primary' : 'text.secondary',
          }}
        >
          <Check
            titleAccess={cumprida ? 'Certo' : 'Falta'}
            sx={{
              fontSize: 18,
              color: cumprida ? 'success.main' : 'inherit',
              opacity: cumprida ? 1 : 0.4,
            }}
          />
          {texto}
        </Stack>
      ))}
    </Stack>
  );
}
