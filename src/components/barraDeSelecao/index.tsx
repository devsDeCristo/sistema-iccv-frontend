import {
  AvatarGroup,
  Box,
  Button,
  IconButton,
  Slide,
  Theme,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { ReactNode } from 'react';
import { Close } from '@mui/icons-material';
import { CARVAO, CORES, PAPEL } from '../../themes/cores';
import { UserAvatar } from '../userAvatar';

/** O que dá para fazer com os marcados de uma vez */
export type AcaoDaSelecao = {
  rotulo: string;
  /** no celular, onde a barra ocupa a largura e não cabe o rótulo inteiro */
  rotuloCurto: string;
  icone: ReactNode;
  onClick: () => void;
};

type Pessoa = { id: string; fullName: string; profilePhotoUrl?: string | null };

const { escuro } = CORES;

// a barra é escura nos dois temas: destaca da tabela que passa por baixo
const styles = {
  // o contêiner fixo centraliza; a barra anima dentro dele (o `Slide` usa o
  // `transform`, e centralizar com `translateX` brigaria com a animação)
  lugar: {
    position: 'fixed',
    zIndex: (theme: Theme) => theme.zIndex.appBar + 1,
    bottom: { xs: 16, lg: 24 },
    left: 0,
    right: 0,
    px: { xs: 1, sm: 2 },
    display: 'flex',
    justifyContent: 'center',
    // a faixa vazia em volta não rouba clique da tabela
    pointerEvents: 'none',
  },
  barra: {
    pointerEvents: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: { xs: 0.75, sm: 1.5 },
    width: { xs: '100%', sm: 'auto' },
    maxWidth: '100%',
    py: 1.25,
    pl: { xs: 1.25, sm: 2 },
    pr: { xs: 0.5, sm: 1.25 },
    borderRadius: '15px',
    color: PAPEL,
    backgroundColor: CARVAO,
    border: `1px solid ${escuro.borda}`,
    boxShadow: '0 18px 44px rgba(20, 10, 30, .42)',
  },
  quantos: {
    flexShrink: 0,
    minWidth: 30,
    height: 30,
    px: 1,
    borderRadius: '9px',
    fontSize: 14,
    fontWeight: 700,
    lineHeight: '30px',
    textAlign: 'center',
    color: CARVAO,
    backgroundColor: escuro.destaque,
  },
  pessoas: {
    display: { xs: 'none', md: 'flex' },
    '& .MuiAvatar-root': {
      width: 32,
      height: 32,
      fontSize: 12,
      color: PAPEL,
      borderColor: CARVAO,
      backgroundColor: escuro.linha,
    },
  },
  // no aperto o texto corta, e não empurra o botão para fora
  oQue: { flex: 1, minWidth: 0, fontSize: 14, color: 'inherit' },
  botao: {
    flexShrink: 0,
    px: { xs: 1.25, sm: 2 },
    whiteSpace: 'nowrap',
    '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } },
  },
  contorno: {
    color: PAPEL,
    borderColor: 'rgba(245, 240, 231, .34)',
    '&:hover': {
      borderColor: PAPEL,
      backgroundColor: 'rgba(245, 240, 231, .1)',
    },
  },
  limpar: {
    flexShrink: 0,
    width: { xs: 44, lg: 36 },
    height: { xs: 44, lg: 36 },
    color: 'inherit',
    '&:hover': { backgroundColor: 'rgba(245, 240, 231, .1)' },
  },
} as const;

/**
 * Barra dos itens marcados numa lista (usuários, eventos): a quantidade e o que
 * dá para fazer com eles de uma vez. Flutua no pé da tela, para seguir visível
 * enquanto a pessoa rola e marca mais.
 *
 * Quem usa reserva o espaço dela no fim da página: a página rola o bastante
 * para a tabela e a paginação saírem de trás da barra — no celular, onde ela
 * ocupa a largura, era o que a deixava cobrindo as últimas linhas.
 */
function BarraDeSelecao({
  quantos,
  oQue = ['selecionado', 'selecionados'],
  pessoas,
  acao,
  acaoSecundaria,
  onLimpar,
  rotuloDaRegiao = 'Itens selecionados',
}: {
  quantos: number;
  /** o que está marcado, no singular e no plural: ['pessoa', 'pessoas'] */
  oQue?: [string, string];
  /** quem está marcado, para mostrar os rostos */
  pessoas?: Pessoa[];
  /** ausente para quem não pode agir: a barra só conta e limpa */
  acao?: AcaoDaSelecao;
  /** o que mais dá para fazer com eles, contornado, antes da principal */
  acaoSecundaria?: AcaoDaSelecao | AcaoDaSelecao[];
  onLimpar: () => void;
  /** o que o leitor de tela anuncia, ex.: "Usuários selecionados" */
  rotuloDaRegiao?: string;
}) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));

  const barra = (
    <Box role="region" aria-label={rotuloDaRegiao} sx={styles.barra}>
      <Box sx={styles.quantos}>{quantos}</Box>
      {!!pessoas?.length && (
        <AvatarGroup max={4} sx={styles.pessoas}>
          {pessoas.map((pessoa) => (
            <UserAvatar
              key={pessoa.id}
              name={pessoa.fullName}
              photoUrl={pessoa.profilePhotoUrl}
              disablePreview
            />
          ))}
        </AvatarGroup>
      )}
      <Typography noWrap sx={styles.oQue}>
        {oQue[quantos === 1 ? 0 : 1]}
      </Typography>

      {[acaoSecundaria ?? []].flat().map((outra) => (
        <Button
          key={outra.rotulo}
          variant="outlined"
          size="large"
          startIcon={outra.icone}
          onClick={outra.onClick}
          sx={{ ...styles.botao, ...styles.contorno }}
        >
          {celular ? outra.rotuloCurto : outra.rotulo}
        </Button>
      ))}
      {acao && (
        <Button
          variant="contained"
          size="large"
          startIcon={acao.icone}
          onClick={acao.onClick}
          sx={styles.botao}
        >
          {celular ? acao.rotuloCurto : acao.rotulo}
        </Button>
      )}

      <Tooltip title="Limpar seleção">
        <IconButton
          onClick={onLimpar}
          aria-label="Limpar seleção"
          sx={styles.limpar}
        >
          <Close sx={{ fontSize: 20 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );

  return (
    <Box sx={styles.lugar}>
      <Slide in={quantos > 0} direction="up" mountOnEnter unmountOnExit>
        {barra}
      </Slide>
    </Box>
  );
}

export { BarraDeSelecao };
