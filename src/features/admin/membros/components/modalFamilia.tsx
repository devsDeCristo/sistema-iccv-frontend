import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { HomeOutlined } from '@mui/icons-material';

import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { useJuntarEmFamilia, useRenomearFamilia } from '../api';
import { comCores, CORES_DAS_FAMILIAS } from '../familias';
import { Familia, Membro } from '../types';
import { BlocoDaFamilia } from './blocoDaFamilia';
import { rostoNaCor } from './estilos';

/** "Família Souza", pelo último nome do primeiro escolhido */
const nomeSugerido = (pessoas: Membro[]) => {
  const sobrenome = pessoas[0]?.fullName.trim().split(/\s+/).pop();
  return sobrenome ? `Família ${sobrenome}` : '';
};

interface Props {
  open: boolean;
  churchId: string;
  /** juntar: os membros escolhidos na tabela */
  escolhidos: Membro[];
  familias: Familia[];
  /** todos os da igreja: a prévia mostra quem já está na família */
  membros: Membro[];
  /** renomear: a família; sem ela, a janela junta os escolhidos */
  renomeando?: Familia | null;
  onClose: () => void;
}

/**
 * Juntar membros numa família — nova, com um nome, ou uma que já existe — ou
 * renomear uma família. Quem já estava em outra família sai dela; família
 * que fica vazia some sozinha.
 */
function ModalFamilia({
  open,
  churchId,
  escolhidos,
  familias,
  membros,
  renomeando,
  onClose,
}: Props) {
  const juntar = useJuntarEmFamilia();
  const renomear = useRenomearFamilia();
  const salvando = juntar.isLoading || renomear.isLoading;

  const [destino, setDestino] = useState<'nova' | 'existente'>('nova');
  const [nome, setNome] = useState('');
  const [familiaId, setFamiliaId] = useState('');

  useEffect(() => {
    if (!open) return;
    setDestino('nova');
    setNome(renomeando?.name ?? nomeSugerido(escolhidos));
    setFamiliaId(familias[0]?.id ?? '');
    // os escolhidos só valem na abertura: ao fechar a tabela já limpa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, renomeando]);

  const pronto = renomeando
    ? !!nome.trim()
    : destino === 'nova'
      ? !!nome.trim()
      : !!familiaId;

  const enviar = () => {
    if (renomeando) {
      renomear.mutate(
        { churchId, id: renomeando.id, nome: nome.trim() },
        { onSuccess: onClose }
      );
      return;
    }
    juntar.mutate(
      {
        churchId,
        userIds: escolhidos.map((m) => m.id),
        ...(destino === 'nova' ? { nome: nome.trim() } : { familiaId }),
      },
      { onSuccess: onClose }
    );
  };

  const coloridas = comCores(familias);
  // a prévia: a família de destino, com quem já está nela e quem está chegando
  const destinoAtual = coloridas.find(
    ({ id }) =>
      id === (renomeando?.id ?? (destino === 'existente' ? familiaId : ''))
  );
  const cor =
    destinoAtual?.cor ??
    CORES_DAS_FAMILIAS[coloridas.length % CORES_DAS_FAMILIAS.length];
  const nomeNaPrevia =
    destino === 'existente' && !renomeando ? destinoAtual?.name : nome.trim();
  const chegando = renomeando ? [] : escolhidos;
  const jaEstao = destinoAtual
    ? membros.filter(
        (m) =>
          m.family?.id === destinoAtual.id &&
          !chegando.some(({ id }) => id === m.id)
      )
    : [];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvando}
      maxWidth="sm"
      title={renomeando ? 'Renomear família' : 'Juntar em família'}
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={enviar}
            disabled={salvando || !pronto}
          >
            {salvando ? 'Salvando…' : renomeando ? 'Salvar' : 'Juntar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2}>
        {!renomeando && (
          <FiltroEmBotoes
            rotulo="Qual família"
            valor={destino}
            onChange={setDestino}
            opcoes={[
              { valor: 'nova', rotulo: 'Nova família' },
              {
                valor: 'existente',
                rotulo: 'Família que já existe',
                desabilitada: !familias.length,
              },
            ]}
            sx={{ '&&': { width: '100%' }, '& > button': { flex: 1 } }}
          />
        )}

        {renomeando || destino === 'nova' ? (
          <TextField
            label="Nome da família"
            fullWidth
            autoFocus
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            inputProps={{ maxLength: 80 }}
          />
        ) : (
          <Box
            role="radiogroup"
            aria-label="Escolha a família"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 1,
              // com muitas famílias, a prévia embaixo continua perto
              maxHeight: 232,
              overflowY: 'auto',
              p: '3px',
              m: '-3px',
            }}
          >
            {coloridas.map((familia) => (
              <ButtonBase
                key={familia.id}
                role="radio"
                aria-checked={familia.id === familiaId}
                onClick={() => setFamiliaId(familia.id)}
                sx={(theme) => ({
                  justifyContent: 'flex-start',
                  gap: 1,
                  minHeight: { xs: 44, lg: 40 },
                  pl: 2,
                  pr: 1.5,
                  borderRadius: '9px',
                  border: `1px solid color-mix(in srgb, ${familia.cor} 40%, ${theme.palette.divider})`,
                  backgroundColor: `color-mix(in srgb, ${familia.cor} 7%, ${theme.palette.background.paper})`,
                  boxShadow: `inset 5px 0 0 ${familia.cor}`,
                  fontSize: 14,
                  fontWeight: familia.id === familiaId ? 600 : 500,
                  textAlign: 'left',
                  '&[aria-checked="true"]': {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: 1,
                  },
                  '& > svg': {
                    fontSize: 20,
                    color: `color-mix(in srgb, ${familia.cor} 60%, ${theme.palette.text.primary})`,
                  },
                })}
              >
                <HomeOutlined aria-hidden />
                {familia.name}
                <Box
                  component="small"
                  sx={{ ml: 'auto', fontSize: 13, color: 'text.secondary' }}
                >
                  {familia.membros}
                </Box>
              </ButtonBase>
            ))}
          </Box>
        )}

        <Box>
          <Typography
            component="h3"
            sx={{
              mb: 1,
              fontSize: 14,
              fontWeight: 500,
              color: 'text.secondary',
            }}
          >
            Como vai ficar
          </Typography>
          <BlocoDaFamilia
            cor={cor}
            nome={nomeNaPrevia || 'Sem nome ainda'}
            quantos={jaEstao.length + chegando.length}
          >
            {[...jaEstao, ...chegando].map((pessoa) => {
              const deOutra =
                chegando.includes(pessoa) &&
                pessoa.family &&
                pessoa.family.id !== destinoAtual?.id;
              return (
                <Box
                  key={pessoa.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    minHeight: 52,
                    pl: 2.5,
                    pr: 2,
                    py: 0.5,
                    borderTop: '1px solid var(--linha)',
                  }}
                >
                  <UserAvatar
                    name={pessoa.fullName}
                    photoUrl={pessoa.profilePhotoUrl}
                    disablePreview
                    sx={rostoNaCor(cor)}
                  />
                  <Typography
                    noWrap
                    sx={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600 }}
                  >
                    {pessoa.fullName}
                  </Typography>
                  {deOutra && (
                    <Typography
                      sx={{
                        fontSize: 13,
                        color: 'text.secondary',
                        textAlign: 'right',
                      }}
                    >
                      Sai da {pessoa.family?.name}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </BlocoDaFamilia>
        </Box>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalFamilia };
