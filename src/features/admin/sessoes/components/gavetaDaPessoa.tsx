import { useState } from 'react';
import { Box, Button, Tooltip, Typography, useTheme } from '@mui/material';
import {
  DevicesOutlined,
  History,
  PowerOffOutlined,
  WifiOff,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { ConfirmModal } from '../../../../components/ConfirmModal';
import CustomChip from '../../../../components/customChip';
import { NavTabs } from '../../../../components/navTabs';
import { tempoRelativo } from '../../../../utils';
import { handleResponseThrowError } from '../../../../utils/service';
import {
  Alerta,
  PessoaComSessao,
  Sessao,
  useEncerrarSessoes,
  useEncerrarSessoesDaPessoa,
} from '../api';
import { contarSessoes, emOrdem } from '../utils';
import { CORES_DOS_CABOS } from './cabos';
import { AlertasDaPessoa, CartaoDaSessao } from './cartaoDaSessao';
import { Rosto, roxo } from './celulas';
import { CenaDoPlugue } from './cenaDoPlugue';
import { JanelaLateral } from './janelaLateral';
import { LinhaDoTempo } from './linhaDoTempo';

const corDoCabo = (posicao: number) =>
  CORES_DOS_CABOS[posicao % CORES_DOS_CABOS.length];

const Titulo = ({ children }: { children: string }) => (
  <Typography
    component="h3"
    sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary' }}
  >
    {children}
  </Typography>
);

/**
 * Tudo de uma pessoa: os aparelhos com sessão aberta (cada um encerrável) e
 * a linha do tempo — por onde entrou, que telas abriu e o que mudou. Ação da
 * linha do tempo abre o antes e o depois (`onAbrirAtividade`).
 */
function GavetaDaPessoa({
  pessoa,
  alertas,
  onClose,
  onAbrirAtividade,
}: {
  pessoa: PessoaComSessao | null;
  alertas: Alerta[];
  onClose: () => void;
  onAbrirAtividade: (chave: string) => void;
}) {
  const theme = useTheme();
  const [aba, setAba] = useState<'sessoes' | 'linha'>('sessoes');
  const [confirmar, setConfirmar] = useState<
    { tipo: 'uma'; sessao: Sessao } | { tipo: 'todas' } | null
  >(null);
  const encerrar = useEncerrarSessoes();
  const encerrarTodas = useEncerrarSessoesDaPessoa();
  const encerrando = encerrar.isLoading || encerrarTodas.isLoading;

  const sessoes = emOrdem(pessoa?.sessoes ?? []);
  const temMinha = sessoes.some((sessao) => sessao.minha);
  const daPessoa = alertas.filter(
    (alerta) => alerta.userId === pessoa?.id && !alerta.sessionId
  );

  const saindo = (sessao: Sessao) =>
    encerrando &&
    !sessao.minha &&
    (confirmar?.tipo === 'todas' ||
      (confirmar?.tipo === 'uma' && confirmar.sessao.id === sessao.id));

  const confirmarEncerramento = () => {
    if (!pessoa || !confirmar) return;
    const pedido =
      confirmar.tipo === 'uma'
        ? encerrar.mutateAsync([confirmar.sessao.id])
        : encerrarTodas.mutateAsync(pessoa.id);
    pedido
      .then(({ encerradas }) =>
        toast.success(
          encerradas === 1
            ? 'Sessão encerrada'
            : `${encerradas} sessões encerradas`
        )
      )
      .catch(handleResponseThrowError())
      .finally(() => setConfirmar(null));
  };

  return (
    <>
      <JanelaLateral
        aberta={!!pessoa}
        onFechar={onClose}
        titulo={pessoa?.name ?? ''}
        subtitulo={
          pessoa?.online
            ? 'Usando o sistema agora'
            : pessoa?.ultimoAcesso
              ? `Visto ${tempoRelativo(pessoa.ultimoAcesso)}`
              : 'Sem sessão aberta'
        }
        rosto={pessoa && <Rosto pessoa={pessoa} tamanho={56} />}
        selos={
          <>
            <CustomChip
              size="small"
              label={pessoa?.online ? 'Online' : 'Offline'}
              customColor={
                pessoa?.online
                  ? theme.palette.success.main
                  : theme.palette.text.secondary
              }
            />
            <CustomChip
              size="small"
              label={
                sessoes.length === 1
                  ? '1 sessão ativa'
                  : `${sessoes.length} sessões ativas`
              }
              customColor={theme.palette.text.secondary}
            />
            {pessoa?.bloqueada && (
              <CustomChip
                size="small"
                label="Conta bloqueada"
                customColor={theme.palette.error.main}
              />
            )}
            {temMinha && (
              <CustomChip size="small" label="Você" customColor={roxo(theme)} />
            )}
          </>
        }
        cabos={sessoes.map((sessao, i) => ({
          id: sessao.id,
          cor: corDoCabo(i),
          parado: !sessao.online,
          saindo: saindo(sessao),
        }))}
        abas={
          <NavTabs
            fullWidth
            value={aba}
            onChange={setAba}
            options={[
              {
                value: 'sessoes',
                label: 'Sessões',
                icon: <DevicesOutlined />,
                contagem: sessoes.length,
              },
              { value: 'linha', label: 'Linha do tempo', icon: <History /> },
            ]}
          />
        }
        rodape={
          <Tooltip
            title={
              temMinha ? 'A sua sessão neste navegador continua aberta' : ''
            }
          >
            <span>
              <Button
                fullWidth
                size="large"
                color="error"
                variant="contained"
                startIcon={<PowerOffOutlined />}
                disabled={!sessoes.some((sessao) => !sessao.minha)}
                onClick={() => setConfirmar({ tipo: 'todas' })}
              >
                {temMinha
                  ? 'Encerrar as outras sessões'
                  : 'Encerrar todas as sessões'}
              </Button>
            </span>
          </Tooltip>
        }
      >
        {pessoa && aba === 'linha' && (
          <LinhaDoTempo
            key={pessoa.id}
            userId={pessoa.id}
            onAbrirAtividade={onAbrirAtividade}
          />
        )}
        {pessoa && aba === 'sessoes' && (
          <>
            {daPessoa.length > 0 && (
              <>
                <Titulo>{`Alertas do usuário (${daPessoa.length})`}</Titulo>
                <Box
                  sx={{
                    overflow: 'hidden',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 3,
                  }}
                >
                  <AlertasDaPessoa alertas={daPessoa} />
                </Box>
              </>
            )}
            <Titulo>{contarSessoes(sessoes.length)}</Titulo>
            {sessoes.length === 0 && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 2,
                  border: '1px dashed',
                  borderColor: 'border',
                  borderRadius: 3,
                  fontSize: 14,
                  color: 'text.secondary',
                }}
              >
                <WifiOff sx={{ fontSize: 20 }} />
                Nenhuma sessão ativa agora. Veja o que aconteceu na Linha do
                tempo.
              </Box>
            )}
            {sessoes.map((sessao, i) => (
              <CartaoDaSessao
                key={sessao.id}
                sessao={sessao}
                numero={i + 1}
                cor={corDoCabo(i)}
                alertas={alertas.filter(
                  ({ sessionId }) => sessionId === sessao.id
                )}
                saindo={saindo(sessao)}
                onEncerrar={() => setConfirmar({ tipo: 'uma', sessao })}
              />
            ))}
          </>
        )}
      </JanelaLateral>

      <ConfirmModal
        open={!!confirmar}
        onClose={() => setConfirmar(null)}
        onConfirm={confirmarEncerramento}
        confirmLabel="Encerrar"
        perigo
        arte={
          <CenaDoPlugue
            tipo={
              (confirmar?.tipo === 'uma'
                ? confirmar.sessao
                : sessoes.find((sessao) => !sessao.minha)
              )?.dispositivo.tipo ?? 'celular'
            }
            encerrando={encerrando}
          />
        }
        title={
          confirmar?.tipo === 'uma'
            ? 'Encerrar esta sessão?'
            : 'Encerrar as sessões?'
        }
        message={
          confirmar?.tipo === 'uma'
            ? `O aparelho "${confirmar.sessao.dispositivo.resumo ?? 'não identificado'}" sai na próxima ação e precisa entrar de novo.`
            : `${pessoa?.name ?? 'A pessoa'} sai de ${temMinha ? 'todos os outros aparelhos' : 'todos os aparelhos'} na próxima ação e precisa entrar de novo.`
        }
        alerta="Encerrar não bloqueia a conta: a pessoa pode entrar de novo com a senha. Para impedir, bloqueie a conta em Usuários."
      />
    </>
  );
}

export { GavetaDaPessoa };
