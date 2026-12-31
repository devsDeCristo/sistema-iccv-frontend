import { Box, IconButton, Paper, Skeleton, Tooltip } from '@mui/material';
import { VisibilityOffOutlined, VisibilityOutlined } from '@mui/icons-material';
import { useFiltroSalvo } from '../../../../../hooks/useFiltroSalvo';
import { PaymentResponse } from '../../../../../types/user';
import { formatCurrency } from '../../../../../utils';

const somar = (pagamentos: PaymentResponse[]) =>
  pagamentos.reduce((total, { amount }) => total + amount, 0);

/**
 * O dinheiro do evento inteiro, inscrições e produtos: não muda com a busca. O
 * olho esconde os valores, para a tela aberta em reunião, e fica lembrado.
 */
function DinheiroDoEvento({
  pagamentos,
  carregando,
}: {
  pagamentos: PaymentResponse[];
  carregando: boolean;
}) {
  const [escondidos, setEscondidos] = useFiltroSalvo(
    'tesouraria:esconderValores',
    false,
    (valor): valor is boolean => typeof valor === 'boolean'
  );
  const recebido = somar(pagamentos.filter(({ status }) => status === 'PAID'));
  const total = somar(pagamentos);
  const rotuloDoOlho = escondidos ? 'Mostrar valores' : 'Esconder valores';

  const numero = (nome: string, valor: number, cor?: string) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        columnGap: 1,
        fontSize: 14,
        color: 'text.secondary',
      }}
    >
      <span>
        {cor && (
          <Box
            component="i"
            sx={{
              display: 'inline-block',
              width: 10,
              height: 10,
              mr: 0.75,
              borderRadius: '3px',
              backgroundColor: cor,
            }}
          />
        )}
        {nome}
      </span>
      <Box
        component="b"
        sx={{
          fontSize: { xs: 16, sm: 20 },
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          color: cor === 'success.main' ? cor : 'text.primary',
        }}
      >
        {carregando ? (
          <Skeleton width={104} />
        ) : escondidos ? (
          'R$ ••••••'
        ) : (
          formatCurrency(valor)
        )}
      </Box>
    </Box>
  );

  return (
    <Paper
      component="section"
      aria-label="Dinheiro do evento"
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: { xs: 'wrap', lg: 'nowrap' },
        columnGap: { xs: 2, sm: 4 },
        rowGap: 0.5,
        position: 'relative',
        pl: 2,
        pr: 7,
        py: 1,
        minHeight: 52,
        borderRadius: 3,
      }}
    >
      {numero('Recebido', recebido, 'success.main')}
      {numero('A receber', total - recebido, 'warning.main')}
      {numero('Total', total)}
      {!escondidos && total > 0 && (
        <Box
          aria-hidden
          sx={{
            display: 'flex',
            gap: '2px',
            flex: { xs: '1 0 100%', lg: 1 },
            height: 8,
            my: 0.5,
            overflow: 'hidden',
            borderRadius: 99,
            '& i': { height: 1, borderRadius: '2px' },
          }}
        >
          <Box
            component="i"
            sx={{ flexGrow: recebido, backgroundColor: 'success.main' }}
          />
          <Box
            component="i"
            sx={{
              flexGrow: total - recebido,
              opacity: 0.5,
              backgroundColor: 'warning.main',
            }}
          />
        </Box>
      )}
      <Tooltip title={rotuloDoOlho}>
        <IconButton
          aria-label={rotuloDoOlho}
          aria-pressed={escondidos}
          onClick={() => setEscondidos((antes) => !antes)}
          sx={{
            position: 'absolute',
            top: 4,
            right: 8,
            width: 44,
            height: 44,
          }}
        >
          {escondidos ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
        </IconButton>
      </Tooltip>
    </Paper>
  );
}

export { DinheiroDoEvento };
