import { ReactNode } from 'react';
import { Box, Button, SxProps, Theme, Typography } from '@mui/material';
import { Add, LocalMallOutlined } from '@mui/icons-material';
import { EstadoVazio } from '../../../../components/estadoVazio';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { formatCurrency } from '../../../../utils';
import { EventProduct } from '../../../admin/events/types';
import { tom } from '../../coresDaPagina';
import { emUnidades } from '../../sacola';
import { Sacola } from '../../useSacola';
import { ContadorDaOpcao } from '../contadorDaOpcao';
import { FotosDoProduto } from '../fotosDoProduto';
import { LETRA_DE_CARTAZ } from '../paginaDoEvento/estilos';

interface JanelaDaSacolaProps {
  open: boolean;
  onClose: () => void;
  produtos: EventProduct[];
  sacola: Sacola;
  /** A frase da taxa de serviço, quando há o que pagar pelo site */
  taxa: string | null;
  disabled: boolean;
  /** O mesmo botão de comprar da barra */
  comprar: ReactNode;
  /** Abre a escolha das opções do produto, por cima da sacola */
  onEscolher: (produto: EventProduct) => void;
  onVoltarAoEvento: () => void;
  sx: SxProps<Theme>;
}

/** O que está na sacola, para conferir, mudar e finalizar */
function JanelaDaSacola({
  open,
  onClose,
  produtos,
  sacola,
  taxa,
  disabled,
  comprar,
  onEscolher,
  onVoltarAoEvento,
  sx,
}: JanelaDaSacolaProps) {
  const naSacola = produtos
    .map((produto, posicao) => ({
      produto,
      posicao,
      ...sacola.doProduto(produto),
    }))
    .filter(({ unidades }) => unidades > 0);
  const vazia = naSacola.length === 0;

  const styles = {
    lista: {
      m: 0,
      mt: -2,
      p: 0,
      listStyle: 'none',
      '& li': {
        display: 'grid',
        gridTemplateColumns: {
          xs: '72px minmax(0, 1fr) auto',
          sm: '104px minmax(0, 1fr) auto',
        },
        columnGap: { xs: 1.5, sm: 2 },
        py: 2,
      },
      '& li + li': { borderTop: 1, borderColor: 'divider' },
    },
    foto: {
      gridRow: { sm: '1 / span 3' },
      height: { xs: 72, sm: 104 },
      borderRadius: '14px',
    },
    opcoes: {
      gridColumn: { xs: '1 / -1', sm: '2 / -1' },
      mt: 1,
      '& > div': {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        minHeight: 52,
      },
      '& > div + div': { borderTop: '1px dashed', borderColor: 'border' },
      '& .opcao': {
        px: 1.25,
        py: 0.25,
        borderRadius: '8px',
        border: '1px solid var(--escolhido)',
        backgroundColor:
          'color-mix(in srgb, var(--escolhido) 11%, transparent)',
        color: 'var(--textoDoEscolhido)',
        fontSize: 14,
        fontWeight: 600,
        overflowWrap: 'anywhere',
      },
    },
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      title="Sua sacola"
      subtitulo={
        vazia
          ? undefined
          : `${emUnidades(sacola.unidades)} em ${naSacola.length} ${naSacola.length === 1 ? 'produto' : 'produtos'}`
      }
      sx={sx}
      actions={
        <Box sx={{ width: '100%' }}>
          {!vazia && (
            <Box
              aria-live="polite"
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                mb: 1.5,
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>Total</Typography>
              <Typography
                sx={{
                  fontFamily: LETRA_DE_CARTAZ,
                  fontSize: 30,
                  fontWeight: 900,
                  lineHeight: 1,
                }}
              >
                {formatCurrency(sacola.total)}
              </Typography>
              {taxa && (
                <Typography
                  sx={{
                    flexBasis: '100%',
                    fontSize: 14,
                    color: 'text.secondary',
                  }}
                >
                  {taxa}
                </Typography>
              )}
            </Box>
          )}
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              '& > button': {
                flex: 1,
                minWidth: 0,
                minHeight: { xs: 44, lg: 40 },
              },
            }}
          >
            <Button variant="outlined" onClick={onClose}>
              Mais produtos
            </Button>
            {!vazia && comprar}
          </Box>
        </Box>
      }
    >
      {vazia ? (
        <EstadoVazio
          solto
          desenho={
            <LocalMallOutlined sx={{ color: 'var(--textoDoEscolhido)' }} />
          }
          titulo="Sua sacola está vazia"
        >
          Escolha um produto para começar.
        </EstadoVazio>
      ) : (
        <Box component="ul" sx={styles.lista}>
          {naSacola.map(({ produto, posicao, escolhidas, subtotal }) => (
            <Box component="li" key={produto.id} sx={tom(posicao)}>
              <FotosDoProduto miniatura produto={produto} sx={styles.foto} />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: { xs: 16, sm: 18 },
                    fontWeight: 600,
                    lineHeight: 1.3,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {produto.name}
                </Typography>
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  {formatCurrency(produto.price)} cada
                </Typography>
              </Box>
              <Typography
                sx={{ fontSize: { xs: 16, sm: 18 }, fontWeight: 700 }}
              >
                {formatCurrency(subtotal)}
              </Typography>
              <Box sx={styles.opcoes}>
                {escolhidas.map(({ variante, quantidade }) => (
                  <div key={variante.id}>
                    <span className="opcao">{variante.name}</span>
                    <ContadorDaOpcao
                      comLixeira
                      produto={produto.name}
                      variante={variante}
                      quantidade={quantidade}
                      disabled={disabled}
                      onAlterar={(delta) => sacola.alterar(variante, delta)}
                    />
                  </div>
                ))}
              </Box>
              {escolhidas.length < produto.variants.length && (
                <Button
                  startIcon={<Add />}
                  disabled={disabled}
                  onClick={() => onEscolher(produto)}
                  sx={{
                    gridColumn: { xs: '1 / -1', sm: '2 / -1' },
                    justifySelf: 'start',
                    ml: -1,
                    fontSize: 14,
                  }}
                >
                  Escolher outra opção
                </Button>
              )}
            </Box>
          ))}
        </Box>
      )}
      {/* na tela grande, este fica na barra da sacola */}
      <Button
        fullWidth
        color="inherit"
        onClick={onVoltarAoEvento}
        sx={{ display: { md: 'none' }, color: 'text.secondary' }}
      >
        Voltar ao evento
      </Button>
    </ResponsiveModal>
  );
}

export { JanelaDaSacola };
