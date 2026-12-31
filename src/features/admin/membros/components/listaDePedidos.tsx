import { useState } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { Check } from '@mui/icons-material';
import dayjs from 'dayjs';

import { EstadoVazio } from '../../../../components/estadoVazio';
import { Paginacao } from '../../../../components/paginacao';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatCPF, formatPhoneNumber } from '../../../../utils';
import { Pendente } from '../types';

const POR_PAGINA = [25, 50];

const styles = {
  pedido: {
    display: 'grid',
    gridTemplateColumns: {
      xs: '40px minmax(0, 1fr)',
      lg: '40px minmax(0, 1.2fr) minmax(0, 1.2fr) auto auto',
    },
    alignItems: 'center',
    columnGap: 2,
    rowGap: 0.5,
    px: 2,
    py: 1.5,
    borderRadius: 3,
    // no celular tudo que não é o rosto fica na segunda coluna
    '& > *:not(.rosto)': { gridColumn: { xs: 2, lg: 'auto' } },
    '& > .acoes': { gridColumn: { xs: '1 / -1', lg: 'auto' } },
  },
  apoio: { fontSize: 13, lineHeight: 1.35, color: 'text.secondary' },
  acoes: {
    display: 'flex',
    gap: 1,
    mt: { xs: 1, lg: 0 },
    '& > *': { flex: { xs: 1, lg: 'none' } },
  },
  // o laranja é da ação principal da página; aceitar é uma por pedido
  aceitar: {
    color: 'primary.contrastText',
    backgroundColor: 'primary.main',
    '&:hover': { backgroundColor: 'primary.dark' },
  },
} as const;

interface Props {
  pendentes: Pendente[];
  ocupado: boolean;
  onAceitar: (pessoa: Pendente) => void;
  onRecusar: (pessoa: Pendente) => void;
}

/**
 * Quem escolheu esta igreja na inscrição e espera a confirmação. Aceito, vira
 * membro; recusado, o pedido some (a pessoa continua com o cadastro).
 */
function ListaDePedidos({ pendentes, ocupado, onAceitar, onRecusar }: Props) {
  const [porPagina, setPorPagina] = useState(POR_PAGINA[0]);
  const [paginaPedida, setPagina] = useState(0);
  const pagina = Math.min(
    paginaPedida,
    Math.max(0, Math.ceil(pendentes.length / porPagina) - 1)
  );

  if (!pendentes.length) {
    return (
      <EstadoVazio modulo="membros" titulo="Nenhum pedido esperando">
        Quem escolhe a igreja ao se cadastrar aparece aqui, para você aceitar ou
        recusar.
      </EstadoVazio>
    );
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      {pendentes
        .slice(pagina * porPagina, (pagina + 1) * porPagina)
        .map((pessoa) => (
          <Paper key={pessoa.id} component="article" sx={styles.pedido}>
            <UserAvatar
              name={pessoa.fullName}
              photoUrl={pessoa.profilePhotoUrl}
              className="rosto"
              sx={{ width: 40, height: 40, fontSize: 14 }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
                {pessoa.fullName}
              </Typography>
              <Typography sx={styles.apoio}>{formatCPF(pessoa.cpf)}</Typography>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, lineHeight: 1.35 }}>
                {formatPhoneNumber(pessoa.cellphone)}
              </Typography>
              <Typography sx={styles.apoio} noWrap title={pessoa.email}>
                {pessoa.email}
              </Typography>
            </Box>
            <Typography sx={{ ...styles.apoio, fontSize: 14 }}>
              Pediu em {dayjs(pessoa.createdAt).format('DD/MM/YYYY')}
            </Typography>
            <Box className="acoes" sx={styles.acoes}>
              <Button
                variant="outlined"
                size="large"
                disabled={ocupado}
                aria-label={`Recusar ${pessoa.fullName}`}
                onClick={() => onRecusar(pessoa)}
              >
                Recusar
              </Button>
              <Button
                size="large"
                startIcon={<Check />}
                disabled={ocupado}
                aria-label={`Aceitar ${pessoa.fullName}`}
                onClick={() => onAceitar(pessoa)}
                sx={styles.aceitar}
              >
                Aceitar
              </Button>
            </Box>
          </Paper>
        ))}
      {pendentes.length > POR_PAGINA[0] && (
        <Paper sx={{ borderRadius: 3 }}>
          <Paginacao
            total={pendentes.length}
            pagina={pagina}
            porPagina={porPagina}
            opcoes={POR_PAGINA}
            onPagina={setPagina}
            onPorPagina={(quantos) => {
              setPorPagina(quantos);
              setPagina(0);
            }}
          />
        </Paper>
      )}
    </Box>
  );
}

export { ListaDePedidos };
