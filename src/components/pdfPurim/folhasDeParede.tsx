import {
  Document,
  G,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';
import { textoSobre } from '../../features/events/coresDaPagina';
import { EventDetails } from '../../features/admin/events/types';
import { CARVAO } from '../../themes/cores';
import { Estrela, MarcaNoPe, NumeroDaPagina, Texto } from '.';
import {
  CINZA,
  CINZA_DA_LINHA,
  coresDasFitas,
  Tons,
  tonsDoPdf,
} from './cores';
import { marcaPurim, topoDaCapa } from './imagens';

const estilos = StyleSheet.create({
  pagina: { paddingBottom: '13mm', fontFamily: 'Outfit', color: CARVAO },
  alto: { height: '50mm' },
  capa: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '210mm',
    height: '40mm',
  },
  fitas: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '210mm',
    height: '53mm',
  },
  // bem mais larga que a folha, com o meio no meio dela: o nome repetido passa
  // das duas bordas numa linha só
  nomeNaFita: {
    position: 'absolute',
    top: '35.2mm',
    left: '-395mm',
    width: '1000mm',
    height: '7.4mm',
    justifyContent: 'center',
    transform: 'rotate(-2.577deg)',
    fontSize: 10.5,
    fontWeight: 600,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  titulo: {
    paddingTop: '1.5mm',
    paddingBottom: '2mm',
    paddingHorizontal: '10mm',
    fontWeight: 600,
    textAlign: 'center',
  },
  resumo: {
    paddingHorizontal: '10mm',
    paddingBottom: '4mm',
    gap: '0.6mm',
    fontSize: 13,
    color: CINZA,
    textAlign: 'center',
  },
  parte: {
    paddingHorizontal: '10mm',
    paddingBottom: '1.5mm',
    fontSize: 12,
    fontWeight: 600,
  },
  linha: { flexDirection: 'row', gap: '8mm', paddingHorizontal: '10mm' },
  pessoa: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: '4.6mm',
    paddingVertical: '1mm',
    borderBottom: `0.2mm solid ${CINZA_DA_LINHA}`,
  },
  selo: {
    width: '8.4mm',
    height: '8.4mm',
    borderRadius: '4.2mm',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 11,
    fontWeight: 600,
  },
});

/** As duas fitas cruzadas no pé da capa, com o nome do evento na da frente */
function Fitas({ nome, cores }: { nome: string; cores: [string, string] }) {
  const [frente, tras] = cores;
  const y = (inclinacao: number, x: number) => 40 + inclinacao * (x - 84);
  const fita = (cor: string, inclinacao: number) => {
    const [a, b] = [y(inclinacao, -1), y(inclinacao, 211)];
    const borda = (desvio: number) => `M-1 ${a + desvio}L211 ${b + desvio}`;
    return (
      <G>
        <Path
          fill={cor}
          d={`M-1 ${a - 3.7}L211 ${b - 3.7}L211 ${b + 3.7}L-1 ${a + 3.7}z`}
        />
        <Path
          d={borda(-2.8) + borda(2.8)}
          stroke="#FFFFFF"
          strokeOpacity={0.35}
          strokeWidth={0.2}
        />
      </G>
    );
  };
  // ímpar: uma cópia fica no centro, e as dos lados passam da borda
  const copias = 2 * Math.ceil(90 / (nome.length * 2.2 + 5)) + 1;

  return (
    <>
      <Svg viewBox="0 0 210 53" style={estilos.fitas}>
        <Path
          fill="#FFFFFF"
          d={`M-1 ${y(0.05, -1)}L84 40L211 ${y(-0.045, 211)}V53H-1z`}
        />
        {fita(tras, 0.05)}
        {fita(frente, -0.045)}
      </Svg>
      <View style={[estilos.nomeNaFita, { color: textoSobre(frente) }]}>
        <Text>
          {Array(copias)
            .fill(nome.toUpperCase().replace(/ /g, '\u00a0'))
            .join('\u00a0\u00a0•\u00a0\u00a0')}
        </Text>
      </View>
    </>
  );
}

type Pessoa = { fullName?: string | null };

export type FolhaDeParede = {
  nome: string;
  nota?: string | null;
  lideres?: Pessoa[];
  pessoas: Pessoa[];
};

interface FolhasDeParedeProps {
  event?: EventDetails;
  folhas: FolhaDeParede[];
  /** o que vai escrito sobre a lista: "Membros", "Participantes" */
  titulo: string;
  vazia: string;
  /** tamanho do nome em pontos e altura da linha */
  letra: number;
  alturaDaLinha: string;
  /** passando disto, a lista vai em duas colunas e letra menor */
  cabeEmUma: number;
}

/**
 * Folhas para pregar na parede, uma por equipe ou quarto: a capa do evento, as
 * fitas nas cores dele e os nomes grandes. O que passa de uma página continua
 * na seguinte, com o mesmo alto.
 */
export function FolhasDeParede({
  event,
  folhas,
  titulo,
  vazia,
  letra,
  alturaDaLinha,
  cabeEmUma,
}: FolhasDeParedeProps) {
  const data = event?.data;
  const tons = tonsDoPdf(data?.colors);
  const fitas = coresDasFitas(data?.colors);
  const topo = topoDaCapa(data?.coverBase64, data?.logoBase64);
  const marca = marcaPurim();

  const pessoa = (
    { fullName }: Pessoa,
    numero: number | null,
    cor: Tons,
    duas: boolean
  ) => (
    <View
      key={numero}
      style={[
        estilos.pessoa,
        {
          fontSize: duas ? 12 : letra,
          minHeight: duas ? '10mm' : alturaDaLinha,
          fontWeight: numero ? 400 : 600,
        },
      ]}
    >
      <View
        style={[
          estilos.selo,
          numero
            ? { backgroundColor: cor.fundo, color: cor.forte }
            : { backgroundColor: cor.cheia },
        ]}
      >
        {numero ? (
          <Text>{String(numero)}</Text>
        ) : (
          <Estrela cor={cor.sobre} lado="4.5mm" />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Texto>{fullName ?? ''}</Texto>
      </View>
    </View>
  );

  return (
    <Document title={`${titulo} · ${event?.name ?? 'Evento'}`} author="Purim">
      {folhas.map(({ nome, nota, lideres = [], pessoas }, indice) => {
        const cor = tons[indice % tons.length];
        const total = lideres.length + pessoas.length;
        const duas = total > cabeEmUma;
        const porLinha = duas ? 2 : 1;
        const linhas = Array.from(
          { length: Math.ceil(pessoas.length / porLinha) },
          (_, i) => pessoas.slice(i * porLinha, (i + 1) * porLinha)
        );

        return (
          <Page key={indice} size="A4" style={estilos.pagina}>
            <View fixed>
              <View style={estilos.alto}>
                <Image style={estilos.capa} src={topo} />
                <Fitas nome={event?.name ?? 'Evento'} cores={fitas} />
              </View>
              <View
                style={[
                  estilos.titulo,
                  { fontSize: nome.length > 26 ? 22 : 32 },
                ]}
              >
                <Text>{nome}</Text>
              </View>
            </View>

            <View style={estilos.resumo}>
              {nota ? <Text>{nota}</Text> : null}
              <Text>{`${total} ${total === 1 ? 'pessoa' : 'pessoas'}`}</Text>
            </View>

            {lideres.length ? (
              <View style={{ marginBottom: '5mm' }}>
                <Text style={[estilos.parte, { color: cor.forte }]}>
                  {lideres.length > 1 ? 'Líderes' : 'Líder'}
                </Text>
                {lideres.map((lider, i) => (
                  <View key={i} style={estilos.linha} wrap={false}>
                    {pessoa(lider, null, cor, duas)}
                  </View>
                ))}
              </View>
            ) : null}

            {pessoas.length ? (
              <Text
                style={[estilos.parte, { color: cor.forte }]}
                minPresenceAhead={40}
              >
                {titulo}
              </Text>
            ) : null}
            {linhas.map((lado, i) => (
              <View key={i} style={estilos.linha} wrap={false}>
                {lado.map((quem, j) =>
                  pessoa(quem, i * porLinha + j + 1, cor, duas)
                )}
                {lado.length < porLinha ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
            {total ? null : (
              <View style={estilos.resumo}>
                <Text>{vazia}</Text>
              </View>
            )}

            <MarcaNoPe marca={marca} />
            <NumeroDaPagina />
          </Page>
        );
      })}
    </Document>
  );
}
