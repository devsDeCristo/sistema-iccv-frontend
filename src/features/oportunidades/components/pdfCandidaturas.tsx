import { Document, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  Abertura,
  Folha,
  LinhaDaTabela,
  Tabela,
  Texto,
} from '../../../components/pdfPurim';
import {
  CINZA,
  TONS_DE_OPORTUNIDADES as TONS,
} from '../../../components/pdfPurim/cores';
import { marcaPurim } from '../../../components/pdfPurim/imagens';
import { formatarCelular, iniciais } from '../../../components/quadrante/pessoas';
import { formatarSalario, respostaEmTexto } from '../formulario';
import { OportunidadeDaIgreja } from '../types';

const s = StyleSheet.create({
  secao: {
    marginTop: '3mm',
    marginBottom: '2.5mm',
    fontSize: 13,
    fontWeight: 600,
  },
  cartao: {
    flexDirection: 'row',
    gap: '3mm',
    marginBottom: '1.8mm',
    paddingVertical: '1.6mm',
    paddingHorizontal: '3mm',
    border: `0.25mm solid ${TONS.linha}`,
    borderRadius: '2.2mm',
  },
  iniciais: {
    width: '10mm',
    height: '10mm',
    borderRadius: '5mm',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TONS.foto,
    fontSize: 10.5,
    fontWeight: 600,
  },
  quem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: '4mm',
  },
  nome: { flex: 1, fontSize: 11.5, fontWeight: 600 },
  celular: { fontSize: 8.8, color: CINZA },
  respostas: { flexDirection: 'row', flexWrap: 'wrap' },
  resposta: { width: '50%', marginTop: '0.8mm', paddingRight: '3mm' },
  rotulo: {
    marginBottom: '0.3mm',
    color: TONS.forte,
    fontSize: 8.5,
    fontWeight: 600,
  },
  valor: { fontSize: 9.5 },
});

const COLUNAS = [
  { titulo: 'Nome', peso: 2.4 },
  { titulo: 'Celular', peso: 1.3 },
  { titulo: 'E-mail', peso: 2.2 },
];

/** Resposta ou pergunta maior que isto não cabe em meia largura */
const CABE_EM_MEIA = 45;

/**
 * O que o admin manda para quem ofereceu a vaga: a tabela de contato e,
 * depois, um cartão por candidato com as respostas do formulário. Os
 * currículos vão à parte (são arquivos).
 */
export function PdfCandidaturas({ vaga }: { vaga: OportunidadeDaIgreja }) {
  const comRespostas = vaga.interests.filter(
    (i) => Object.keys(i.respostas).length > 0
  );
  const total = vaga.interests.length;

  return (
    <Document title={`Candidaturas · ${vaga.title}`} author="Purim">
      <Folha
        nome="Oportunidades"
        tipo="Candidaturas"
        tons={TONS}
        marca={marcaPurim(true)}
      >
        <Abertura
          titulo={vaga.title}
          apoio={[
            [
              vaga.company,
              formatarSalario(vaga.salario),
              `${total} ${total === 1 ? 'candidatura' : 'candidaturas'}`,
            ]
              .filter(Boolean)
              .join(', '),
          ]}
        />

        <Tabela
          tons={TONS}
          colunas={COLUNAS}
          linhas={vaga.interests.map(({ user }) => (
            <LinhaDaTabela
              key={user.id}
              colunas={COLUNAS}
              celulas={[
                user.fullName,
                formatarCelular(user.cellphone ?? ''),
                user.email,
              ]}
            />
          ))}
        />

        {comRespostas.length > 0 && (
          <Text style={s.secao} minPresenceAhead={60}>
            Respostas
          </Text>
        )}
        {comRespostas.map(({ user, respostas }) => (
          <View key={user.id} style={s.cartao} wrap={false}>
            <View style={s.iniciais}>
              <Text>{iniciais(user.fullName)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={s.quem}>
                <Text style={s.nome}>{user.fullName}</Text>
                <Text style={s.celular}>
                  {formatarCelular(user.cellphone ?? '')}
                </Text>
              </View>
              <View style={s.respostas}>
                {Object.values(respostas).map((r) => {
                  const texto = respostaEmTexto(r);
                  const larga =
                    texto.length > CABE_EM_MEIA ||
                    r.rotulo.length > CABE_EM_MEIA;
                  return (
                    <View
                      key={r.rotulo}
                      style={[s.resposta, larga ? { width: '100%' } : {}]}
                    >
                      <Texto style={s.rotulo}>{r.rotulo}</Texto>
                      <Texto style={s.valor}>{texto}</Texto>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        ))}
      </Folha>
    </Document>
  );
}
