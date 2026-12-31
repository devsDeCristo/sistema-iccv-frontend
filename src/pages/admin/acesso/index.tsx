import { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { Header } from '../../../components/header';
import { PageStyle } from '../../../components/pageStyle';
import { useRole } from '../../../hooks/useRole';
import {
  LogPerson,
  ResumoDaSessao,
  useGetLog,
} from '../../../features/admin/logs/api/getLogs';
import { DetalheDaAtividade } from '../../../features/admin/logs/components/detalheDaAtividade';
import { ListLogs } from '../../../features/admin/logs/components/list';
import { ListLoginAttempts } from '../../../features/admin/logs/components/listLoginAttempts';
import {
  Nivel,
  PessoaComSessao,
  useGetPainelDeSessoes,
} from '../../../features/admin/sessoes/api';
import {
  AbaDoAcesso,
  AbasDoControle,
} from '../../../features/admin/sessoes/components/abasDoControle';
import { ListaDeAlertas } from '../../../features/admin/sessoes/components/alertas';
import { GavetaDaPessoa } from '../../../features/admin/sessoes/components/gavetaDaPessoa';
import { PainelDeSessoes } from '../../../features/admin/sessoes/components/painelDeSessoes';
import { HistoricoDaSessao } from '../../../features/admin/sessoes/components/historicoDaSessao';
import { ModalPanico } from '../../../features/admin/sessoes/components/modalPanico';
import {
  NIVEIS,
  ROTULO_DO_NIVEL,
  useCorDoNivel,
} from '../../../features/admin/sessoes/components/nivel';
import {
  ResumoEmTomadas,
  TomadaDoResumo,
} from '../../../features/admin/sessoes/components/resumoEmTomadas';
import { ICONE_DO_MODULO } from '../../../constants/identidadeDosModulos';
import { Loading } from '../../../components/loading';

export type { AbaDoAcesso };

const DESCRICAO: Record<AbaDoAcesso, string> = {
  sessoes: 'Quem está usando o sistema agora, de onde e com que aparelho',
  alertas:
    'O que fugiu do normal nas sessões abertas e nos logins das últimas 24h',
  logins: 'Todas as tentativas de entrada, aceitas ou recusadas',
  atividades: 'Tudo que foi criado, alterado ou removido no sistema',
};

/** Quantos alertas de cada nível, embaixo do total */
function AlertasPorNivel({ alertas }: { alertas: Record<Nivel, number> }) {
  const cor = useCorDoNivel();
  return (
    <Box sx={{ display: 'flex', gap: 0.5 }}>
      {NIVEIS.map((nivel) => (
        <Box
          key={nivel}
          component="span"
          aria-label={`${ROTULO_DO_NIVEL[nivel]}: ${alertas[nivel]}`}
          sx={{
            minWidth: 18,
            px: 0.5,
            borderRadius: '6px',
            fontWeight: 700,
            lineHeight: '18px',
            textAlign: 'center',
            color: 'background.paper',
            backgroundColor: cor[nivel],
          }}
        >
          {alertas[nivel]}
        </Box>
      ))}
    </Box>
  );
}

/**
 * Controle de Acesso: sessões, alertas, logins e atividades num módulo só.
 *
 * A janela da pessoa mora aqui, e não em cada aba: clicar em alguém nas
 * sessões, num alerta, num login ou numa atividade abre a mesma janela, com
 * os aparelhos e a linha do tempo. Ela é do dev (a API de sessões é só dele);
 * para o super admin, que só tem Atividades, os nomes não abrem nada.
 */
function ControleDeAcesso({ aba }: { aba: AbaDoAcesso }) {
  const { isDev } = useRole();
  const painel = useGetPainelDeSessoes(isDev);
  const navigate = useNavigate();
  // a aba Logins manda para Sessões já com a pessoa da sessão ativa aberta
  const { state } = useLocation() as { state: { pessoa?: LogPerson } | null };
  const [aberta, setAberta] = useState<LogPerson | null>(state?.pessoa ?? null);
  const [historico, setHistorico] = useState<string | null>(null);
  // trocar de aba reaproveita esta mesma página: o estado inicial não roda de novo
  useEffect(() => {
    if (state?.pessoa) setAberta(state.pessoa);
  }, [state]);
  const [atividade, setAtividade] = useState<string | null>(null);
  const [panico, setPanico] = useState(false);
  const { data: detalhe } = useGetLog(atividade);

  const alertas = useMemo(() => painel.data?.alertas ?? [], [painel.data]);

  /**
   * Guardar só a pessoa (e não a linha do painel) mantém a janela em dia com
   * o painel que se atualiza. Quem não tem sessão aberta (veio de um login ou
   * de uma atividade) abre com a lista de aparelhos vazia, e a linha do tempo
   * continua valendo.
   */
  const pessoa: PessoaComSessao | null = useMemo(() => {
    if (!aberta) return null;
    return (
      painel.data?.usuarios.find((u) => u.id === aberta.id) ?? {
        ...aberta,
        role: 0,
        bloqueada: false,
        online: false,
        ultimoAcesso: null,
        sessoes: [],
        alertas: [],
      }
    );
  }, [aberta, painel.data]);

  const abrir = isDev ? setAberta : undefined;

  /**
   * A coluna Sessão de Logins e Atividades: ativa leva para Sessões com a
   * pessoa aberta; encerrada ou vencida abre o histórico dela. Só o dev (as
   * rotas de sessão são dele); para o super admin a coluna só mostra o estado.
   */
  const abrirSessao = isDev
    ? (sessao: ResumoDaSessao, pessoa: LogPerson | null) => {
        if (sessao.estado === 'ativa' && pessoa) {
          navigate('/admin/acesso/sessoes', { state: { pessoa } });
        } else {
          setHistorico(sessao.id);
        }
      }
    : undefined;

  // cada aba tem os números dela: a lista chama com os seus
  const topo = (tomadas: TomadaDoResumo[]) => (
    <>
      <Header
        modulo="acesso"
        title="Controle de Acesso"
        description={DESCRICAO[aba]}
        fundo={
          <Box
            sx={{
              height: '100%',
              background:
                'linear-gradient(98deg, transparent, #8B5CF621 46%, #2F8FE021 72%, #F26B4A2E)',
              '& svg': {
                position: 'absolute',
                top: { xs: -46, sm: -22 },
                right: { xs: -20, sm: 'auto' },
                left: { sm: 300 },
                fontSize: 190,
                opacity: 0.13,
              },
            }}
          >
            <ICONE_DO_MODULO.acesso umaCor />
          </Box>
        }
        resumo={<ResumoEmTomadas tomadas={tomadas} />}
        resumoEmbaixo
      />
      <AbasDoControle aba={aba} alertas={alertas.length} />
    </>
  );
  const resumo = painel.data?.resumo;

  return (
    <PageStyle>
      {(aba === 'sessoes' || aba === 'alertas') &&
        topo([
          {
            valor: resumo?.online,
            rotulo: 'online agora',
            dica: 'Pessoas usando o sistema nos últimos 5 minutos',
            cor: '#0FA58A',
            aoVivo: painel.aoVivo,
          },
          {
            valor: resumo?.sessoesAbertas,
            rotulo: 'sessões abertas',
            dica: 'Aparelhos com sessão que ainda vale',
            cor: '#8B5CF6',
          },
          {
            valor: resumo?.usuariosComSessao,
            rotulo: 'pessoas com sessão',
            dica: 'Quem tem pelo menos um aparelho conectado',
            cor: '#2F8FE0',
          },
          {
            valor:
              resumo &&
              NIVEIS.reduce((total, nivel) => total + resumo.alertas[nivel], 0),
            rotulo: 'alertas',
            dica: 'Por nível: alto, médio e baixo',
            cor: '#F26B4A',
            detalhe: resumo && <AlertasPorNivel alertas={resumo.alertas} />,
          },
        ])}
      {aba === 'sessoes' && (
        <PainelDeSessoes
          data={painel.data}
          carregando={painel.isFetching}
          aoVivo={painel.aoVivo}
          onPanico={() => setPanico(true)}
          onAbrir={setAberta}
        />
      )}
      {aba === 'alertas' &&
        (painel.data ? (
          <ListaDeAlertas alertas={alertas} onAbrir={setAberta} />
        ) : (
          <Loading frase="Buscando os alertas" minHeight={280} />
        ))}
      {aba === 'logins' && (
        <ListLoginAttempts
          topo={topo}
          onAbrirPessoa={abrir}
          onAbrirSessao={abrirSessao}
        />
      )}
      {aba === 'atividades' && (
        <ListLogs
          topo={topo}
          onAbrirPessoa={abrir}
          onAbrirSessao={abrirSessao}
        />
      )}

      {isDev && (
        <GavetaDaPessoa
          pessoa={pessoa}
          alertas={alertas}
          onClose={() => setAberta(null)}
          onAbrirAtividade={setAtividade}
        />
      )}
      <HistoricoDaSessao
        sessaoId={historico}
        onClose={() => setHistorico(null)}
        onAbrirAtividade={setAtividade}
      />
      {isDev && (
        <ModalPanico
          aberto={panico}
          sessoesAbertas={painel.data?.resumo.sessoesAbertas}
          onFechar={() => setPanico(false)}
        />
      )}
      {/* por cima da janela da pessoa: o antes e o depois de uma ação da linha do tempo */}
      <DetalheDaAtividade
        detalhe={atividade ? detalhe : null}
        onClose={() => setAtividade(null)}
      />
    </PageStyle>
  );
}

export { ControleDeAcesso };
