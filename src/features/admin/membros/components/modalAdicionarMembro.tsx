import { useEffect, useState } from 'react';
import { Block } from '@mui/icons-material';
import { alpha, Box, Button, Stack, Typography } from '@mui/material';

import { CampoDeBusca } from '../../../../components/campoDeBusca';
import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { SimboloCarregando } from '../../../../components/loading/simbolo';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { buscaValida, useAdicionarMembro, useBuscarPessoas } from '../api';
import { PessoaEncontrada } from '../types';

/** A situação da pessoa, numa linha: por que dá ou não dá para colocar */
function situacao(p: PessoaEncontrada, churchId: string) {
  if (p.membroDe?.id === churchId) return 'Já é membro desta igreja';
  if (p.membroDe) return `Membro de ${p.membroDe.name}`;
  if (p.pediuEsta) return 'Pediu para entrar nesta igreja';
  if (p.outraIgreja) return `Disse ser de: ${p.outraIgreja}`;
  return 'Sem igreja';
}

interface Props {
  open: boolean;
  churchId: string;
  onClose: () => void;
}

/**
 * Coloca uma pessoa do sistema como membro. A busca é pelo CPF completo ou
 * por pelo menos dois nomes — o sistema é de todas as igrejas, e um nome só
 * traria gente demais. Quem já é membro de outra igreja aparece, mas não dá
 * para escolher: lá precisam tirá-la antes.
 */
function ModalAdicionarMembro({ open, churchId, onClose }: Props) {
  const adicionar = useAdicionarMembro();
  const [busca, setBusca] = useState('');
  const [buscaEnviada, setBuscaEnviada] = useState('');
  const [pessoa, setPessoa] = useState<PessoaEncontrada | null>(null);

  useEffect(() => {
    if (!open) return;
    setBusca('');
    setBuscaEnviada('');
    setPessoa(null);
  }, [open]);

  // a busca vai para o servidor: espera a pessoa parar de digitar
  useEffect(() => {
    const id = setTimeout(() => setBuscaEnviada(busca), 300);
    return () => clearTimeout(id);
  }, [busca]);

  const { data: encontradas = [], isFetching } = useBuscarPessoas(
    open ? churchId : null,
    buscaEnviada
  );

  // entre parar de digitar e a resposta, a lista ainda é a da busca de antes
  const esperando =
    buscaValida(busca) && (isFetching || busca.trim() !== buscaEnviada.trim());

  const enviar = () =>
    pessoa &&
    adicionar.mutate({ churchId, id: pessoa.id }, { onSuccess: onClose });

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={adicionar.isLoading}
      maxWidth="sm"
      fullWidth
      title="Adicionar membro"
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={adicionar.isLoading}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={adicionar.isLoading || !pessoa}
          >
            {adicionar.isLoading ? 'Adicionando…' : 'Adicionar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Busque pelo CPF completo ou por pelo menos dois nomes (ex.: Maria
          Souza). Quem é membro de outra igreja precisa sair de lá antes.
        </Typography>
        <CampoDeBusca
          valor={busca}
          onChange={(valor) => {
            setBusca(valor);
            // quem estava escolhido pode não estar na próxima lista
            setPessoa(null);
          }}
          exemplo="CPF ou nome e sobrenome"
          rotulo="Buscar pessoa"
          autoFocus
          sx={{ flex: 'none' }}
        />
        {encontradas.length > 0 && !esperando ? (
          <Stack gap={1} role="radiogroup" aria-label="Pessoas encontradas">
            {encontradas.map((p) => (
              <CartaoDeEscolha
                key={p.id}
                marcado={pessoa?.id === p.id}
                onEscolher={() => setPessoa(p)}
                titulo={p.fullName}
                apoio={`${p.cpf} · ${situacao(p, churchId)}`}
                figura={
                  <UserAvatar
                    name={p.fullName}
                    photoUrl={p.profilePhotoUrl}
                    disablePreview
                    sx={{ width: 36, height: 36, fontSize: 13 }}
                  />
                }
                impedido={p.membroDe && <Block />}
              />
            ))}
          </Stack>
        ) : (
          <Box
            role="status"
            sx={(theme) => ({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              p: 2,
              borderRadius: '10px',
              fontSize: 14,
              color: 'text.secondary',
              backgroundColor: alpha(theme.palette.text.secondary, 0.08),
            })}
          >
            {!buscaValida(busca) ? (
              'Digite o CPF completo ou dois nomes'
            ) : esperando ? (
              <>
                <SimboloCarregando tamanho={24} /> Buscando…
              </>
            ) : (
              'Ninguém encontrado'
            )}
          </Box>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalAdicionarMembro };
