import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ChurchOutlined,
  DeleteOutline,
  EditOutlined,
} from '@mui/icons-material';

import { IconeNovo } from '../../../components/iconeNovo';
import { PageStyle } from '../../../components/pageStyle';
import { Header } from '../../../components/header';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { EstadoVazio } from '../../../components/estadoVazio';
import { Buscando } from '../../../components/loading';
import { MODULOS } from '../../../constants/modulos';
import { Plano, useGetPlanos, useRemoverPlano } from './api';
import { CartaoDoPlano } from './components/cartaoDoPlano';
import { EsqueletoDosPlanos } from './components/esqueletoDosPlanos';
import { gradeDosPlanos } from './components/estilos';
import { ModalPlano } from './components/modalPlano';

const quantasIgrejas = (quantas: number) =>
  quantas === 0
    ? 'Nenhuma igreja'
    : `${quantas} ${quantas === 1 ? 'igreja' : 'igrejas'}`;

/**
 * Os planos das igrejas: o que cada uma pode usar no sistema. Só dev e super
 * admin. O plano de cada igreja se escolhe em Igrejas; igreja sem plano não
 * tem módulo nenhum.
 */
function Planos() {
  const { data: planos, isLoading } = useGetPlanos();
  const remover = useRemoverPlano();
  const [editando, setEditando] = useState<Plano | null>(null);
  const [criando, setCriando] = useState(false);
  const [apagando, setApagando] = useState<Plano | null>(null);

  const novo = (
    <Button
      variant="contained"
      size="large"
      startIcon={<IconeNovo />}
      onClick={() => setCriando(true)}
    >
      Novo plano
    </Button>
  );

  const cartao = (plano: Plano, ordem: number) => {
    const igrejas = plano._count.churches;
    return (
      <CartaoDoPlano
        key={plano.id}
        plano={plano}
        ordem={ordem}
        apoio={
          <Typography
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              fontSize: 12,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            <ChurchOutlined sx={{ fontSize: 14 }} />
            {quantasIgrejas(igrejas)}
          </Typography>
        }
        rodape={
          <>
            <Typography
              sx={{ mr: 'auto', fontSize: 12, color: 'text.secondary' }}
            >
              {plano.modules.length} de {MODULOS.length} módulos
            </Typography>
            <Tooltip title="Editar">
              <IconButton
                size="small"
                aria-label={`Editar o plano ${plano.name}`}
                onClick={() => setEditando(plano)}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip
              title={
                igrejas
                  ? 'Em uso: troque o plano das igrejas dele antes de apagar'
                  : 'Apagar'
              }
            >
              {/* span: Tooltip não ouve botão desligado */}
              <span>
                <IconButton
                  size="small"
                  aria-label={`Apagar o plano ${plano.name}`}
                  disabled={!!igrejas}
                  onClick={() => setApagando(plano)}
                >
                  <DeleteOutline fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </>
        }
      />
    );
  };

  return (
    <PageStyle>
      <Header
        title="Planos"
        description="O que cada igreja pode usar no sistema"
        modulo="planos"
        resumo={isLoading && <Buscando>Buscando planos…</Buscando>}
      >
        {novo}
      </Header>

      <Alert severity="info" sx={{ mb: 2 }}>
        O plano de cada igreja se escolhe em Igrejas. Igreja sem plano não tem
        módulo nenhum: só o painel básico (Início, Usuários e Membros, que toda
        igreja tem).
      </Alert>

      {isLoading ? (
        <EsqueletoDosPlanos />
      ) : planos?.length ? (
        <Box sx={gradeDosPlanos}>{planos.map(cartao)}</Box>
      ) : (
        <EstadoVazio modulo="planos" titulo="Nenhum plano ainda" acao={novo}>
          Crie o primeiro e escolha-o nas igrejas.
        </EstadoVazio>
      )}

      <ModalPlano
        open={criando || !!editando}
        plano={editando}
        onClose={() => {
          setCriando(false);
          setEditando(null);
        }}
      />

      <ConfirmModal
        open={!!apagando}
        onClose={() => setApagando(null)}
        title="Apagar plano?"
        message={`O plano "${apagando?.name}" sai do sistema. Nenhuma igreja usa ele.`}
        confirmLabel="Apagar"
        perigo
        onConfirm={() => {
          if (apagando) remover.mutate(apagando.id);
          setApagando(null);
        }}
      />
    </PageStyle>
  );
}

export { Planos };
