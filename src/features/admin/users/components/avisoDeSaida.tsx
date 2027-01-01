import { useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button, Stack, Typography } from '@mui/material';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useAvisoAoSair } from '../../events/components/cadastro/useAvisoAoSair';

interface AvisoDeSaidaProps {
  temAlteracao: boolean;
  /** Salva e diz se deu certo; sem sucesso, a pessoa fica na tela */
  onSalvar: () => Promise<boolean>;
}

/**
 * Sair da tela com algo por salvar: pergunta se salva, descarta ou fica. Cobre
 * toda navegação do sistema e o voltar do navegador. Fechar ou recarregar a aba
 * não passa por aqui: o navegador só deixa mostrar o aviso dele.
 */
function AvisoDeSaida({ temAlteracao, onSalvar }: AvisoDeSaidaProps) {
  // some durante o envio, que pode abrir a janela da senha
  const [salvando, setSalvando] = useState(false);
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      temAlteracao && currentLocation.pathname !== nextLocation.pathname
  );
  useAvisoAoSair(temAlteracao);

  if (bloqueio.state !== 'blocked' || salvando) return null;

  const salvarESair = async () => {
    setSalvando(true);
    const salvou = await onSalvar();
    setSalvando(false);
    if (salvou) bloqueio.proceed();
    else bloqueio.reset();
  };

  return (
    <ResponsiveModal
      open
      onClose={() => bloqueio.reset()}
      title="Sair sem salvar?"
      maxWidth="sm"
      actions={
        <Stack
          direction={{ xs: 'column-reverse', sm: 'row' }}
          justifyContent="flex-end"
          gap={1}
          sx={{ width: '100%' }}
        >
          <Button size="large" onClick={() => bloqueio.reset()}>
            Continuar editando
          </Button>
          <Button
            size="large"
            variant="outlined"
            color="error"
            onClick={() => bloqueio.proceed()}
          >
            Sair sem salvar
          </Button>
          <Button
            size="large"
            variant="contained"
            autoFocus
            onClick={salvarESair}
          >
            Salvar e sair
          </Button>
        </Stack>
      }
    >
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Você tem alterações que ainda não foram salvas. Se sair agora, elas
        serão perdidas.
      </Typography>
    </ResponsiveModal>
  );
}

export { AvisoDeSaida };
