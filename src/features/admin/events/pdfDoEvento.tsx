import { Document } from '@react-pdf/renderer';
import {
  Abertura,
  Coluna,
  Folha,
  LinhaDaTabela,
  Tabela,
  Vazio,
} from '../../../components/pdfPurim';
import { CoresDoCadastro, tonsDoPdf } from '../../../components/pdfPurim/cores';
import {
  faixaDaCapa,
  marcaPurim,
} from '../../../components/pdfPurim/imagens';

export type ColunaDoRelatorio = Coluna;

export type LinhaDoRelatorio = {
  valores: (string | number)[];
  /** subtotal de um grupo ou total geral: negrito, com linha em cima */
  tipo?: 'subtotal' | 'total';
};

export type RelatorioDoEvento = {
  /** o que é o relatório: "Pedidos de produtos, com comprador" */
  titulo: string;
  evento: { nome: string; igreja?: string; periodo?: string };
  /** data URI da capa do evento (`data.coverBase64`); opcional */
  capa?: string;
  /** data URI da logo do evento (`data.logoBase64`); opcional */
  logo?: string;
  /** a paleta do evento (`data.colors`); sem ela, as cores do Purim */
  cores?: CoresDoCadastro;
  /** linhas soltas embaixo do título: filtros aplicados, quem exportou */
  detalhes: string[];
  colunas: ColunaDoRelatorio[];
  linhas: LinhaDoRelatorio[];
  /** muitas colunas pedem a página deitada */
  orientacao?: 'portrait' | 'landscape';
  /** o que a lista conta: "4 compras" */
  rodape: string;
};

/**
 * PDF de uma lista do evento, com a cara **do evento**: a faixa do alto, em
 * toda página, é um pedaço da capa com a logo e o nome por cima, e a cor
 * principal da paleta tinge o cabeçalho da tabela e os totais. Evento sem capa
 * usa a padrão do sistema; sem paleta, as cores do Purim.
 *
 * Embaixo, o que é o relatório, os filtros que valeram, quem exportou e a
 * contagem; a tabela tem o cabeçalho repetido em toda página.
 */
function PdfDoEvento({
  titulo,
  evento,
  capa,
  logo,
  cores,
  detalhes,
  colunas,
  linhas,
  orientacao,
  rodape,
}: RelatorioDoEvento) {
  const [tons] = tonsDoPdf(cores);

  /** o estilo da linha e o das células dela */
  const estilos = {
    subtotal: [
      { borderBottom: `0.35mm solid ${tons.linha}`, color: tons.forte },
      { fontWeight: 600 },
    ],
    total: [
      {
        borderTop: `0.35mm solid ${tons.cheia}`,
        borderBottom: 0,
        backgroundColor: tons.fundo,
      },
      { fontSize: 10, fontWeight: 600, paddingVertical: '1.7mm' },
    ],
  };

  return (
    <Document title={`${titulo} · ${evento.nome}`} author="Purim">
      <Folha
        orientacao={orientacao}
        nome={evento.nome}
        sobre={[evento.igreja, evento.periodo].filter(Boolean).join(' · ')}
        tipo="Pedidos"
        tons={tons}
        capa={faixaDaCapa(capa, logo)}
        temLogo={!!logo}
        marca={marcaPurim()}
      >
        <Abertura titulo={titulo} apoio={[...detalhes, rodape]} />
        {linhas.some((linha) => !linha.tipo) ? (
          <Tabela
            tons={tons}
            colunas={colunas}
            linhas={linhas.map(({ valores, tipo }, indice) => {
              const [estilo, estiloDaCelula] = tipo ? estilos[tipo] : [];
              return (
                <LinhaDaTabela
                  key={indice}
                  colunas={colunas}
                  celulas={colunas.map((_, i) => String(valores[i] ?? ''))}
                  estilo={estilo}
                  estiloDaCelula={estiloDaCelula}
                />
              );
            })}
          />
        ) : (
          <Vazio>Nada a listar com os filtros atuais.</Vazio>
        )}
      </Folha>
    </Document>
  );
}

export { PdfDoEvento };
