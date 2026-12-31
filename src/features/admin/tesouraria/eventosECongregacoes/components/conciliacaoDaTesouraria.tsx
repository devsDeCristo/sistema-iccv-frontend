import { useState } from 'react';
import { MenuItem, TextField, Typography } from '@mui/material';
import {
  AccountBalanceOutlined,
  ArrowForward,
  CallSplit,
  CheckCircleOutline,
  EditNote,
  LabelOutlined,
  LinkOff,
  MoneyOff,
  ReceiptLongOutlined,
  SyncAlt,
  Undo,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { BarraDeSelecao } from '../../../../../components/barraDeSelecao';
import { formatCurrency } from '../../../../../utils';
import { CaixaDoDiff } from '../../components/diff/caixaDoDiff';
import { EsqueletoDoDiff } from '../../components/diff/esqueletoDoDiff';
import {
  BotaoDaLinha,
  Caixinha,
  LancamentoNaLinha,
} from '../../components/diff/pecasDaLinha';
import { ErroAoBuscar } from '../../components/erroAoBuscar';
import { ResumoEmFaixa } from '../../components/resumoEmFaixa';
import {
  CATEGORIAS,
  EstadoDaLinha,
  LinhaDaConciliacao,
  LinhaLivre,
  nomeDosBancos,
  ROTULO_DA_ORIGEM,
  saldoDe,
  SEM_CATEGORIA,
  TipoDaTesouraria,
  TipoDoLancamento,
} from '../modelo';
import {
  useClassificar,
  useConciliacaoDaTesouraria,
  useConciliarNaTesouraria,
  useDesfazerNaTesouraria,
  useDevolver,
  useDistribuir,
  useNaoConsta,
} from '../api';
import { ModalRateio } from './modalRateio';

/** O que muda entre a tesouraria de um evento e a de uma congregação */
const TEXTOS: Record<
  TipoDaTesouraria,
  Record<'lancamentos' | 'so' | 'paraEste' | 'paraO' | 'mais', string>
> = {
  EVENT: {
    lancamentos: 'Lançamentos do evento',
    so: 'Só no evento',
    paraEste: 'para este evento',
    paraO: 'para o evento',
    mais: 'mais de um evento',
  },
  CONGREGATION: {
    lancamentos: 'Lançamentos da congregação',
    so: 'Só na congregação',
    paraEste: 'para esta congregação',
    paraO: 'para a congregação',
    mais: 'mais de uma congregação',
  },
};

interface Props {
  tipo: TipoDaTesouraria;
  churchId: string;
  tesourariaId: string;
  /** Tesouraria fechada: só leitura */
  fechada: boolean;
}

/**
 * A conciliação de uma tesouraria de evento ou de congregação, no desenho da
 * Administrativa: um diff, com o que veio do banco (o Pluggy) à esquerda e os
 * lançamentos da tesouraria à direita, cada par na mesma linha e as duas
 * tabelas rolando juntas. O lado que falta fica hachurado.
 *
 * - Só no banco: o movimento da conta que não foi para tesouraria nenhuma.
 *   Marcado, ele vem **para cá** ("Trazer", inteiro, ou "Ratear e trazer",
 *   só uma parte) — e vira, ele mesmo, um lançamento daqui, na mesma linha.
 * - Só no evento: o pagamento das inscrições e dos produtos, ou o lançamento
 *   manual, que ainda não achou o banco. Marcado junto com um movimento do
 *   banco, concilia.
 * - Sugerido: o movimento e o lançamento de mesmo valor e data próxima, na
 *   mesma linha, com o conciliar na ponta (a regra da Administrativa).
 * - Não consta no banco: o que nunca vai passar por ele (dinheiro em espécie).
 *
 * A congregação não tem pagamentos nem manuais: o lado direito é só o que
 * veio do banco.
 */
function ConciliacaoDaTesouraria({
  tipo,
  churchId,
  tesourariaId,
  fechada,
}: Props) {
  const [bancoMarcados, setBancoMarcados] = useState<string[]>([]);
  const [daquiMarcados, setDaquiMarcados] = useState<string[]>([]);
  const [rateando, setRateando] = useState<LinhaLivre[]>([]);

  const t = TEXTOS[tipo];
  const comSistema = tipo === 'EVENT';
  const {
    data: conciliacao,
    isError,
    refetch,
  } = useConciliacaoDaTesouraria(churchId, tesourariaId);
  const linhas = conciliacao?.linhas ?? [];
  const daTesouraria = { churchId, id: tesourariaId };
  const distribuir = useDistribuir();
  const devolver = useDevolver();
  const classificar = useClassificar();
  const conciliar = useConciliarNaTesouraria();
  const desfazer = useDesfazerNaTesouraria();
  const marcarNaoConsta = useNaoConsta();
  const ocupado = [
    distribuir,
    devolver,
    classificar,
    conciliar,
    desfazer,
    marcarNaoConsta,
  ].some((m) => m.isLoading);
  const doEstado = (estado: EstadoDaLinha) =>
    linhas.filter((l) => l.estado === estado);
  const soBanco = doEstado('so_banco');
  const soDaqui = doEstado('so_evento');
  const semCategoria = linhas.filter(
    (l) => l.tesouraria?.de === 'extrato' && !l.tesouraria.alocacao.categoria
  );

  const limpar = () => {
    setBancoMarcados([]);
    setDaquiMarcados([]);
  };
  const alternar = (setter: typeof setBancoMarcados) => (id: string) =>
    setter((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]
    );

  const trazer = () =>
    distribuir.mutate(
      {
        ...daTesouraria,
        partes: bancoMarcados.map((movimentoId) => ({ movimentoId })),
      },
      {
        onSuccess: () => {
          toast.success(
            bancoMarcados.length === 1
              ? `Movimento trazido ${t.paraO}`
              : `${bancoMarcados.length} movimentos trazidos ${t.paraO}`
          );
          limpar();
        },
      }
    );

  const ratear = (partes: { movimentoId: string; valor: number }[]) =>
    distribuir.mutate(
      { ...daTesouraria, partes },
      {
        onSuccess: () => {
          toast.success(
            `${formatCurrency(
              partes.reduce((s, p) => s + p.valor, 0)
            )} trazidos ${t.paraO}`
          );
          setRateando([]);
          limpar();
        },
      }
    );

  const conciliarCom = (movimentoId: string, lancamentoIds: string[]) =>
    conciliar.mutate(
      { ...daTesouraria, movimentoId, lancamentoIds },
      { onSuccess: limpar }
    );

  const conciliarMarcados = () => {
    if (bancoMarcados.length !== 1) {
      toast.error('Marque um movimento do banco só');
      return;
    }
    conciliarCom(bancoMarcados[0], daquiMarcados);
  };

  /** O id do lançamento do sistema de uma linha (o da sugestão também) */
  const idDaqui = (l: LinhaDaConciliacao) =>
    l.tesouraria?.de === 'sistema' ? l.tesouraria.lancamento.id : l.chave;

  const todosNaoConstam = daquiMarcados.every((id) =>
    linhas.some((l) => idDaqui(l) === id && l.estado === 'nao_consta')
  );
  const naoConsta = () =>
    marcarNaoConsta.mutate(
      {
        ...daTesouraria,
        lancamentoIds: daquiMarcados,
        naoConsta: !todosNaoConstam,
      },
      {
        onSuccess: () => {
          toast.success(
            todosNaoConstam
              ? 'De volta para a conciliação'
              : 'Marcado como não consta no banco'
          );
          limpar();
        },
      }
    );

  // o que a barra oferece depende do que está marcado
  const acoes = (() => {
    if (daquiMarcados.length && bancoMarcados.length) {
      return {
        acao: {
          rotulo: 'Conciliar',
          rotuloCurto: 'Conciliar',
          icone: <SyncAlt />,
          onClick: conciliarMarcados,
        },
      };
    }
    if (daquiMarcados.length) {
      return {
        acao: todosNaoConstam
          ? {
              rotulo: 'Voltar para a conciliação',
              rotuloCurto: 'Voltar',
              icone: <Undo />,
              onClick: naoConsta,
            }
          : {
              rotulo: 'Não consta no banco',
              rotuloCurto: 'Não consta',
              icone: <MoneyOff />,
              onClick: naoConsta,
            },
      };
    }
    if (bancoMarcados.length) {
      return {
        acaoSecundaria: {
          rotulo: 'Ratear e trazer',
          rotuloCurto: 'Ratear',
          icone: <CallSplit />,
          onClick: () =>
            setRateando(
              linhas
                .filter(
                  (l) =>
                    !!l.banco &&
                    (l.estado === 'so_banco' || l.estado === 'sugerido') &&
                    bancoMarcados.includes(l.banco.movimento.id)
                )
                .map((l): LinhaLivre => ({
                  movimento: l.banco!.movimento,
                  restante: l.banco!.valor,
                }))
            ),
        },
        acao: {
          rotulo: `Trazer ${t.paraEste}`,
          rotuloCurto: 'Trazer',
          icone: <ArrowForward />,
          onClick: trazer,
        },
      };
    }
    return {};
  })();

  const seletor = (
    alocacao: { id: string; categoria: string | null },
    doTipo: TipoDoLancamento,
    descricao: string
  ) => (
    <TextField
      select
      variant="standard"
      disabled={fechada || ocupado}
      value={alocacao.categoria ?? ''}
      onChange={(e) =>
        classificar.mutate({
          ...daTesouraria,
          alocacaoId: alocacao.id,
          categoria: e.target.value || null,
        })
      }
      inputProps={{ 'aria-label': `Categoria de ${descricao}` }}
      InputProps={{ disableUnderline: true }}
      SelectProps={{
        displayEmpty: true,
        renderValue: () => alocacao.categoria || SEM_CATEGORIA,
      }}
      sx={{
        maxWidth: '100%',
        verticalAlign: 'baseline',
        '& .MuiInputBase-root': { m: 0, minHeight: 0 },
        '& .MuiSelect-select.MuiSelect-select': {
          minHeight: 0,
          fontSize: 12,
          // no toque, a área é maior que o texto e não empurra a linha
          py: { xs: 1.5, lg: 0 },
          my: { xs: -1.5, lg: 0 },
          color: alocacao.categoria ? 'text.secondary' : 'chips.alert',
          fontWeight: alocacao.categoria ? 400 : 600,
        },
      }}
    >
      {CATEGORIAS[tipo][doTipo].map((c) => (
        <MenuItem key={c} value={c}>
          {c}
        </MenuItem>
      ))}
    </TextField>
  );

  /** O botão entre os dois lados: ligar a sugestão, ou soltar o que está ligado */
  const elo = ({ estado, banco, continua, tesouraria }: LinhaDaConciliacao) => {
    // na continuação, a linha de cima já tem o desfazer do movimento
    if (fechada || continua || !banco || !tesouraria) return null;
    if (tesouraria.de === 'extrato') {
      const { id } = tesouraria.alocacao;
      return (
        <BotaoDaLinha
          dica={`Devolver ${banco.movimento.descricao} para o banco`}
          icone={<Undo />}
          desligado={ocupado}
          onClick={() =>
            devolver.mutate(
              { ...daTesouraria, alocacaoId: id },
              { onSuccess: limpar }
            )
          }
        />
      );
    }
    const l = tesouraria.lancamento;
    if (estado === 'sugerido') {
      return (
        <BotaoDaLinha
          dica={`Conciliar ${l.descricao} com o banco`}
          icone={<SyncAlt />}
          desligado={ocupado}
          onClick={() => conciliarCom(banco.movimento.id, [l.id])}
        />
      );
    }
    return tesouraria.situacao === 'CONCILIADO' ? (
      <BotaoDaLinha
        dica={`Desfazer a conciliação de ${l.descricao}`}
        icone={<LinkOff />}
        desligado={ocupado}
        onClick={() =>
          desfazer.mutate(
            { ...daTesouraria, movimentoId: banco.movimento.id },
            { onSuccess: limpar }
          )
        }
      />
    ) : null;
  };

  const doBanco = ({ estado, banco }: LinhaDaConciliacao) => {
    if (!banco) return null;
    const { movimento: m, valor } = banco;
    return (
      <LancamentoNaLinha
        dia={m.data}
        titulo={m.descricao}
        legenda={`${m.banco} · ${
          m.pagador ?? (m.tipo === 'INCOME' ? 'Entrada' : 'Saída')
        }`}
        entrada={m.tipo === 'INCOME'}
        valor={valor}
        // o rateio: a parte não é o movimento inteiro
        nota={
          valor < m.valor
            ? `${estado === 'so_banco' ? 'falta' : 'parte'} de ${formatCurrency(m.valor)}`
            : undefined
        }
      />
    );
  };

  const daqui = ({ estado, banco, tesouraria: d }: LinhaDaConciliacao) => {
    if (d?.de === 'extrato' && banco) {
      const m = banco.movimento;
      return (
        <LancamentoNaLinha
          dia={m.data}
          titulo={m.pagador ? `${m.descricao} — ${m.pagador}` : m.descricao}
          legenda={
            <>
              {ROTULO_DA_ORIGEM.BANCO} ·{' '}
              {seletor(d.alocacao, m.tipo, m.descricao)}
            </>
          }
          entrada={m.tipo === 'INCOME'}
          valor={d.alocacao.valor}
        />
      );
    }
    if (d?.de !== 'sistema') return null;
    const l = d.lancamento;
    const situacao =
      estado === 'sugerido'
        ? 'Sugerido: mesmo valor no banco'
        : d.situacao === 'CONCILIADO'
          ? d.automatica
            ? 'Conciliado pelo código'
            : 'Conciliado'
          : d.situacao === 'NAO_CONSTA'
            ? 'Não consta no banco'
            : l.codigo
              ? 'Aguardando o banco'
              : 'A conciliar';
    return (
      <LancamentoNaLinha
        dia={l.data}
        titulo={l.descricao}
        legenda={[ROTULO_DA_ORIGEM[l.origem], l.forma, situacao]
          .filter(Boolean)
          .join(' · ')}
        entrada={l.tipo === 'INCOME'}
        valor={l.valor}
      />
    );
  };

  const celula = (linha: LinhaDaConciliacao, lado: 'banco' | 'tesouraria') => {
    if (!linha[lado]) return <div className="celula vazia" />;
    const ehBanco = lado === 'banco';
    if (ehBanco && linha.continua) {
      // o mesmo movimento da linha de cima: só a cor liga as duas
      return <div className="celula segue">↳ o mesmo movimento</div>;
    }
    const { estado } = linha;
    const id = ehBanco ? linha.banco?.movimento.id : idDaqui(linha);
    // marca-se o que ainda não tem par; o clique na linha também marca
    const marcavel =
      !fechada &&
      (estado === 'sugerido' ||
        (ehBanco
          ? estado === 'so_banco'
          : estado === 'so_evento' || estado === 'nao_consta'));
    const marcado =
      !!id && (ehBanco ? bancoMarcados : daquiMarcados).includes(id);
    const marcar = () =>
      id && alternar(ehBanco ? setBancoMarcados : setDaquiMarcados)(id);

    return (
      <div
        className={`celula${marcavel ? ' marcavel' : ''}${marcado ? ' marcada' : ''}`}
        onClick={marcavel ? marcar : undefined}
      >
        <span className="marca">
          {marcavel ? (
            <Caixinha
              rotulo={
                (ehBanco
                  ? linha.banco?.movimento.descricao
                  : linha.tesouraria?.de === 'sistema' &&
                    linha.tesouraria.lancamento.descricao) || ''
              }
              marcada={marcado}
              onMarcar={marcar}
            />
          ) : estado === 'conciliado' ? (
            <CheckCircleOutline />
          ) : (
            estado === 'nao_consta' && <MoneyOff />
          )}
        </span>
        {ehBanco ? doBanco(linha) : daqui(linha)}
      </div>
    );
  };

  const quanto = (doEstado: LinhaDaConciliacao[]) =>
    formatCurrency(
      saldoDe(
        doEstado.map((l) =>
          l.banco
            ? { tipo: l.banco.movimento.tipo, valor: l.banco.valor }
            : l.tesouraria?.de === 'sistema'
              ? l.tesouraria.lancamento
              : { tipo: 'INCOME' as const, valor: 0 }
        )
      )
    );

  if (isError && !conciliacao) {
    return <ErroAoBuscar oQue="a conciliação" onTentar={() => refetch()} />;
  }

  const lancamentosDaqui = {
    rotulo: t.lancamentos,
    icone: <ReceiptLongOutlined />,
  };
  const juntos = `Banco e ${t.lancamentos.toLowerCase()}`;

  return (
    <>
      <ResumoEmFaixa
        carregando={!conciliacao}
        itens={[
          {
            rotulo: 'Conciliados',
            valor: String(doEstado('conciliado').length),
            apoio: 'Banco e lançamento ligados',
            icone: <CheckCircleOutline />,
            tom: 'certo',
          },
          {
            rotulo: 'Só no banco',
            valor: String(soBanco.length),
            apoio: `Saldo ${quanto(soBanco)}`,
            icone: <AccountBalanceOutlined />,
            tom: 'atencao',
          },
          ...(comSistema
            ? ([
                {
                  rotulo: t.so,
                  valor: String(soDaqui.length),
                  apoio: `Saldo ${quanto(soDaqui)}`,
                  icone: <EditNote />,
                  tom: soDaqui.length ? 'atencao' : 'sugerido',
                },
                {
                  rotulo: 'Não consta no banco',
                  valor: String(doEstado('nao_consta').length),
                  apoio: 'Dinheiro em espécie',
                  icone: <MoneyOff />,
                  tom: 'neutro',
                },
              ] as const)
            : []),
          {
            rotulo: 'Sem categoria',
            valor: String(semCategoria.length),
            apoio: 'Do banco, falta classificar',
            icone: <LabelOutlined />,
            tom: semCategoria.length ? 'atencao' : 'sugerido',
          },
        ]}
      />

      <Typography
        sx={{
          mb: 1.5,
          fontSize: 13,
          lineHeight: 1.55,
          color: 'text.secondary',
          '& b': { color: 'text.primary' },
        }}
      >
        À esquerda, o que veio de{' '}
        <b>{nomeDosBancos(conciliacao?.bancos ?? [])}</b> pelo Pluggy; à
        direita, os {t.lancamentos.toLowerCase()}. O movimento que é daqui e não
        tem par: marque e traga — inteiro, ou só uma parte quando é de {t.mais}{' '}
        (<b>Ratear e trazer</b>).
        {comSistema &&
          ' Pagamento e lançamento com o mesmo valor de um movimento, em data próxima, vêm sugeridos (em azul): confira e concilie na linha. Os outros, marque junto com o movimento do banco que é o mesmo dinheiro. O que nunca passa pelo banco, marque como "não consta no banco".'}
      </Typography>

      {!conciliacao ? (
        <EsqueletoDoDiff daqui={lancamentosDaqui} juntos={juntos} />
      ) : (
        <CaixaDoDiff
          noBanco={linhas.filter((l) => l.banco && !l.continua).length}
          daqui={{
            ...lancamentosDaqui,
            quantos: linhas.filter((l) => l.tesouraria).length,
          }}
          juntos={{ rotulo: juntos, quantos: linhas.length }}
          elo="direita"
          rotulo={juntos}
          vazio={
            linhas.length ? undefined : `Nada na conta nem ${t.paraEste} ainda.`
          }
        >
          {linhas.map((linha) => (
            <div
              key={linha.chave}
              className={`linha ${linha.estado}${linha.continua ? ' continua' : ''}`}
            >
              {celula(linha, 'banco')}
              <div
                className={
                  linha.banco && linha.tesouraria ? 'elo ligado' : 'elo'
                }
              >
                {elo(linha)}
              </div>
              {celula(linha, 'tesouraria')}
            </div>
          ))}
        </CaixaDoDiff>
      )}

      {/* espaço da barra flutuante, para ela não cobrir as últimas linhas */}
      {!!(bancoMarcados.length + daquiMarcados.length) && (
        <div style={{ height: 80 }} />
      )}
      <BarraDeSelecao
        quantos={bancoMarcados.length + daquiMarcados.length}
        rotuloDaRegiao="Lançamentos marcados"
        onLimpar={limpar}
        {...acoes}
      />

      <ModalRateio
        linhas={rateando}
        paraEste={t.paraEste}
        onClose={() => setRateando([])}
        onTrazer={ratear}
      />
    </>
  );
}

export { ConciliacaoDaTesouraria };
