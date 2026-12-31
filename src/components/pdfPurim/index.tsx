import { ReactNode } from 'react';
import {
  Font,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';
import outfit400 from '../../assets/pdf/outfit-400.ttf';
import outfit600 from '../../assets/pdf/outfit-600.ttf';
import {
  EventoNoTopo,
  periodoDoEvento,
} from '../../features/events/eventoNoTopo';
import { CARVAO } from '../../themes/cores';
import { CINZA, CINZA_DA_LINHA, NOITE, Tons } from './cores';

/**
 * As peças comuns dos relatórios em PDF feitos no navegador: a letra, a faixa
 * do alto com o evento, o pé com a marca e a página, e a tabela.
 */

Font.register({
  family: 'Outfit',
  fonts: [
    { src: outfit400, fontWeight: 400 },
    { src: outfit600, fontWeight: 600 },
  ],
});

type Estilo = NonNullable<Parameters<typeof StyleSheet.create>[0][string]>;

const estilos = StyleSheet.create({
  folha: {
    paddingTop: '19mm',
    paddingBottom: '13mm',
    paddingHorizontal: '10mm',
    fontFamily: 'Outfit',
    fontSize: 9,
    color: CARVAO,
  },
  faixa: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '16.2mm',
    paddingRight: '10mm',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NOITE,
    color: '#FFFFFF',
  },
  capa: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '297mm',
    height: '15mm',
  },
  marcaNaFaixa: { width: '23mm', marginLeft: '10mm' },
  textosDaFaixa: { flex: 1, paddingRight: '8mm' },
  nome: { fontSize: 10.5, fontWeight: 600 },
  sobre: { fontSize: 8.5, marginTop: 1.5 },
  tipo: { fontSize: 12, fontWeight: 600 },
  marcaNoPe: {
    position: 'absolute',
    left: '10mm',
    bottom: '3.7mm',
    width: '14.76mm',
    opacity: 0.75,
  },
  pagina: {
    position: 'absolute',
    right: '10mm',
    bottom: '4mm',
    fontSize: 8,
    color: CINZA,
  },
  titulo: { marginTop: '1.5mm', fontSize: 18, fontWeight: 600 },
  apoio: { marginTop: 1.5, fontSize: 9.5, color: CINZA },
  emPedacos: { flexDirection: 'row', flexWrap: 'wrap' },
  vazio: { fontSize: 11, color: CINZA },
  tabela: { marginBottom: '3mm' },
  cabecalho: { flexDirection: 'row', alignItems: 'flex-end' },
  linha: {
    flexDirection: 'row',
    borderBottom: `0.15mm solid ${CINZA_DA_LINHA}`,
  },
  celula: {
    paddingVertical: '0.65mm',
    paddingHorizontal: '1.6mm',
    fontSize: 8.8,
  },
  tituloDaColuna: {
    paddingVertical: '1.3mm',
    paddingHorizontal: '1.6mm',
    fontSize: 8.5,
    fontWeight: 600,
  },
  numero: { textAlign: 'right' },
  aba: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: '2.5mm',
    maxWidth: '100%',
    minHeight: '7.5mm',
    paddingVertical: '1mm',
    paddingHorizontal: '4mm',
    borderTopLeftRadius: '2.6mm',
    borderTopRightRadius: '2.6mm',
  },
  nomeDaAba: { fontSize: 12.5, fontWeight: 600 },
});

/** Sem quebrar palavra no meio: a hifenização da biblioteca é a do inglês */
const palavraInteira = (palavra: string) => [palavra];

/** Texto que não cabe na linha sem espaço (e-mail) parte depois de um sinal */
const MAIOR_PALAVRA = 18;

/**
 * Um texto do relatório. A palavra comprida é escrita em pedaços lado a lado,
 * que passam para a linha de baixo sem hífen: num e-mail, ele viraria parte do
 * endereço.
 */
export function Texto({
  children,
  style = {},
}: {
  children: string;
  style?: Estilo;
}) {
  const palavras = children.split(' ');
  if (!palavras.some((palavra) => palavra.length > MAIOR_PALAVRA)) {
    return (
      <Text style={style} hyphenationCallback={palavraInteira}>
        {children}
      </Text>
    );
  }
  const pedacos = palavras.flatMap((palavra, i) => {
    const partes =
      palavra.length > MAIOR_PALAVRA
        ? palavra.match(/@?[^-._/@]{1,18}[-._/]?|./gu)!
        : [palavra];
    if (i < palavras.length - 1) partes[partes.length - 1] += '\u00a0';
    return partes;
  });
  return (
    <View style={[estilos.emPedacos, style]}>
      {pedacos.map((pedaco, i) => (
        <Text key={i} hyphenationCallback={palavraInteira}>
          {pedaco}
        </Text>
      ))}
    </View>
  );
}

export const Estrela = ({ cor, lado }: { cor: string; lado: string }) => (
  <Svg viewBox="0 0 24 24" style={{ width: lado, height: lado }}>
    <Path
      fill={cor}
      d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z"
    />
  </Svg>
);

export const NumeroDaPagina = () => (
  <Text
    style={estilos.pagina}
    fixed
    render={({ pageNumber, totalPages }) =>
      `Página ${pageNumber} de ${totalPages}`
    }
  />
);

export const MarcaNoPe = ({ marca }: { marca: Promise<string> }) => (
  <Image style={estilos.marcaNoPe} src={marca} fixed />
);

/** "De 3 a 6 de junho de 2027", como nos PDFs do servidor */
export const periodoNaFaixa = (evento: EventoNoTopo) =>
  periodoDoEvento(evento, true).replace(/^(\d.* a )/, 'De $1');

interface FolhaProps {
  orientacao?: 'portrait' | 'landscape';
  nome: string;
  sobre?: string;
  /** o que é a lista, no canto da faixa: "Inscritos" */
  tipo: string;
  tons: Tons;
  /** a faixa montada com a capa; sem ela, a marca do Purim no escuro */
  capa?: Promise<string>;
  /** com a logo na capa, o texto da faixa começa depois dela */
  temLogo?: boolean;
  /** a clara, para a faixa sem capa; a escura, para o pé */
  marca: Promise<string>;
  children: ReactNode;
}

/** A página dos relatórios, com a faixa e o pé repetidos em todas */
export function Folha({
  orientacao = 'portrait',
  nome,
  sobre,
  tipo,
  tons,
  capa,
  temLogo,
  marca,
  children,
}: FolhaProps) {
  return (
    <Page size="A4" orientation={orientacao} style={estilos.folha}>
      <View
        style={[
          estilos.faixa,
          { borderBottom: `1.2mm solid ${tons.cheia}` },
        ]}
        fixed
      >
        {capa ? (
          <Image style={estilos.capa} src={capa} />
        ) : (
          <Image style={estilos.marcaNaFaixa} src={marca} />
        )}
        <View
          style={[
            estilos.textosDaFaixa,
            { marginLeft: !capa ? '13mm' : temLogo ? '60mm' : '10mm' },
          ]}
        >
          <Text style={estilos.nome}>{nome}</Text>
          {sobre ? <Text style={estilos.sobre}>{sobre}</Text> : null}
        </View>
        <Text style={estilos.tipo}>{tipo}</Text>
      </View>

      {children}

      {capa ? <MarcaNoPe marca={marca} /> : null}
      <NumeroDaPagina />
    </Page>
  );
}

/** O título da lista e o que ela recorta, no começo da primeira página */
export const Abertura = ({
  titulo,
  apoio,
}: {
  titulo: string;
  apoio: string[];
}) => (
  <View style={{ marginBottom: '4mm' }}>
    <Texto style={estilos.titulo}>{titulo}</Texto>
    {apoio.map((linha, i) => (
      <Text key={i} style={estilos.apoio}>
        {linha}
      </Text>
    ))}
  </View>
);

export const Vazio = ({ children }: { children: string }) => (
  <Text style={estilos.vazio}>{children}</Text>
);

export type Coluna = {
  titulo: string;
  /** quanto da largura a coluna leva, em relação às outras (padrão 1) */
  peso?: number;
  /** número alinhado à direita */
  numero?: boolean;
};

const larguraDaColuna = (colunas: Coluna[], indice: number) => {
  const soma = colunas.reduce((total, { peso = 1 }) => total + peso, 0);
  return `${((colunas[indice].peso ?? 1) / soma) * 100}%`;
};

interface TabelaProps {
  tons: Tons;
  /** nome e resumo na aba de cima; sem ela, só as colunas */
  aba?: { nome: string; resumo: string };
  /** vazio quando cada linha é uma ficha, sem colunas para nomear */
  colunas: Coluna[];
  linhas: ReactNode[];
}

/**
 * A tabela com a aba e os títulos repetidos em cada página. Nada fica sozinho:
 * a aba leva junto a primeira linha, e a última linha, a penúltima.
 */
export function Tabela({ tons, aba, colunas, linhas }: TabelaProps) {
  return (
    <>
      {/* a aba é `fixed`, e `fixed` não sabe esperar a primeira linha */}
      <View minPresenceAhead={aba ? 70 : 45} />
      <View style={estilos.tabela}>
        <View fixed>
          {aba ? (
            <View
              style={[
                estilos.aba,
                { backgroundColor: tons.cheia, color: tons.sobre },
              ]}
            >
              <Text style={estilos.nomeDaAba}>{aba.nome}</Text>
              <Text style={{ flexShrink: 1 }}>{aba.resumo}</Text>
            </View>
          ) : null}
          <View
            style={[
              estilos.cabecalho,
              aba ? { borderTop: `0.8mm solid ${tons.cheia}` } : {},
              colunas.length
                ? {
                    backgroundColor: tons.fundo,
                    color: tons.forte,
                    borderBottom: `0.35mm solid ${tons.cheia}`,
                  }
                : {},
            ]}
          >
            {colunas.map((coluna, i) => (
              <Text
                key={i}
                hyphenationCallback={palavraInteira}
                style={[
                  estilos.tituloDaColuna,
                  { width: larguraDaColuna(colunas, i) },
                  coluna.numero ? estilos.numero : {},
                ]}
              >
                {coluna.titulo}
              </Text>
            ))}
          </View>
        </View>
        {linhas.slice(0, -2)}
        <View wrap={false}>{linhas.slice(-2)}</View>
      </View>
    </>
  );
}

interface LinhaProps {
  colunas: Coluna[];
  /** uma por coluna: o texto ou a célula já montada */
  celulas: ReactNode[];
  /** por cima do estilo comum da linha e das células dela */
  estilo?: Estilo;
  estiloDaCelula?: Estilo;
}

/** Uma linha da tabela, com a primeira coluna em destaque */
export function LinhaDaTabela({
  colunas,
  celulas,
  estilo = {},
  estiloDaCelula = {},
}: LinhaProps) {
  return (
    <View style={[estilos.linha, estilo]} wrap={false}>
      {celulas.map((celula, i) => {
        const estiloDesta: Estilo = {
          ...estilos.celula,
          width: larguraDaColuna(colunas, i),
          ...(i === 0 ? { fontWeight: 600 } : {}),
          ...(colunas[i].numero
            ? { ...estilos.numero, paddingRight: '5mm' }
            : {}),
          ...estiloDaCelula,
        };
        // texto direto na linha: uma caixa a mais por célula dobra o tempo da
        // lista de centenas de pessoas
        return typeof celula === 'string' ? (
          <Texto key={i} style={estiloDesta}>
            {celula}
          </Texto>
        ) : (
          <View key={i} style={estiloDesta}>
            {celula}
          </View>
        );
      })}
    </View>
  );
}
