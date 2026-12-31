import { Document, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  Abertura,
  Estrela,
  Folha,
  LinhaDaTabela,
  periodoNaFaixa,
  Tabela,
  Texto,
  Vazio,
} from '../../../../../components/pdfPurim';
import { Tons, tonsDoPdf } from '../../../../../components/pdfPurim/cores';
import {
  faixaDaCapa,
  marcaPurim,
} from '../../../../../components/pdfPurim/imagens';
import { EventDetails } from '../../types';
import {
  ExportColumn,
  ExportGroup,
  ExportOrientation,
  ExportUser,
} from './types';

const styles = StyleSheet.create({
  nameCell: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '1.5mm',
    rowGap: '0.4mm',
  },
  leaderTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: '0.6mm',
    paddingVertical: '0.4mm',
    paddingLeft: '1.2mm',
    paddingRight: '1.7mm',
    borderRadius: '2mm',
    fontSize: 7.5,
    fontWeight: 600,
  },
  card: { fontSize: 10.5, paddingVertical: '0.4mm' },
  fields: { flexDirection: 'row', flexWrap: 'wrap' },
  field: { marginTop: '0.8mm', paddingRight: '3mm', fontWeight: 400 },
  fieldLabel: { fontSize: 7.5, fontWeight: 600 },
  fieldValue: { fontSize: 8.8 },
});

/** Colunas de texto longo ganham mais espaço que as curtas */
const COLUMN_WEIGHT: Record<string, number> = {
  fullName: 2.4,
  badgeName: 1.4,
  email: 2.2,
  notes: 2.4,
  profession: 1.4,
  teams: 1.4,
  groupsRegistration: 1.4,
  bedrooms: 1.2,
  emergencyContact: 1.3,
  cellphone: 1.35,
  cpf: 1.3,
  diabetes: 0.95,
  hypertensive: 1,
  state: 0.6,
  roleTeam: 0.8,
};

const weightOf = (field: string) => COLUMN_WEIGHT[field] ?? 1;

/** Soma dos pesos que ainda dá uma tabela legível em cada página */
const FITS_IN_TABLE: Record<ExportOrientation, number> = {
  portrait: 10.5,
  landscape: 15,
};

interface PdfUsersExportProps {
  /** com `data.logoBase64` e `data.coverBase64`; sem elas sai a capa padrão */
  event?: EventDetails;
  subtitle: string;
  groups: ExportGroup[];
  columns: ExportColumn[];
  /** marca o líder ao lado do nome, usado no agrupamento por equipe */
  markLeaders: boolean;
  orientation: ExportOrientation;
}

/**
 * A lista de inscritos, em tabela com uma aba por equipe, quarto ou grupo. Com
 * mais colunas do que a página comporta, cada pessoa vira uma ficha: o nome e,
 * embaixo, só os dados preenchidos com o nome de cada um.
 */
function PdfUsersExport({
  event,
  subtitle,
  groups,
  columns,
  markLeaders,
  orientation,
}: PdfUsersExportProps) {
  const total = groups.reduce((acc, group) => acc + group.users.length, 0);
  const tones = tonsDoPdf(event?.data?.colors);
  const { logoBase64: logo, coverBase64: cover } = event?.data ?? {};
  const eventName = event?.name ?? 'Evento';

  const tableColumns = columns.map((column) => ({
    titulo: column.label,
    peso: weightOf(column.field),
  }));
  const asCards =
    tableColumns.reduce((sum, { peso }) => sum + peso, 0) >
    FITS_IN_TABLE[orientation];
  const single = [{ titulo: '' }];

  const nameCell = (user: ExportUser, tone: Tons) => {
    const name = columns[0].getValue(user);
    if (!markLeaders || user.roleTeam !== 'LEADER') return name;
    return (
      <View style={styles.nameCell}>
        <Texto>{name}</Texto>
        <View
          style={[
            styles.leaderTag,
            { backgroundColor: tone.cheia, color: tone.sobre },
          ]}
        >
          <Estrela cor={tone.sobre} lado="2.1mm" />
          <Text>Líder</Text>
        </View>
      </View>
    );
  };

  const row = (user: ExportUser, index: number, tone: Tons) => (
    <LinhaDaTabela
      key={`${user.id}-${index}`}
      colunas={tableColumns}
      celulas={columns.map((column, columnIndex) => {
        if (columnIndex === 0) return nameCell(user, tone);
        const value = column.getValue(user);
        if (value === 'Sim') {
          return (
            <Text key={column.field} style={{ fontWeight: 600 }}>
              {value}
            </Text>
          );
        }
        if (value === 'Não informado') {
          return (
            <Text key={column.field} style={{ color: '#7a7284' }}>
              {value}
            </Text>
          );
        }
        return value;
      })}
    />
  );

  const card = (user: ExportUser, index: number, tone: Tons) => {
    const perLine = orientation === 'portrait' ? 4 : 6;
    const name = nameCell(user, tone);
    return (
      <LinhaDaTabela
        key={`${user.id}-${index}`}
        colunas={single}
        celulas={[
          <View key="card" style={styles.card}>
            {typeof name === 'string' ? <Texto>{name}</Texto> : name}
            <View style={styles.fields}>
              {columns.slice(1).map((column) => {
                const value = column.getValue(user);
                if (!value) return null;
                return (
                  <View
                    key={column.field}
                    style={[
                      styles.field,
                      {
                        width: `${((value.length > 34 ? 2 : 1) / perLine) * 100}%`,
                      },
                    ]}
                  >
                    <Text style={[styles.fieldLabel, { color: tone.forte }]}>
                      {column.label}
                    </Text>
                    <Texto style={styles.fieldValue}>{value}</Texto>
                  </View>
                );
              })}
            </View>
          </View>,
        ]}
      />
    );
  };

  return (
    <Document title={`Lista de inscritos · ${eventName}`} author="Purim">
      <Folha
        orientacao={orientation}
        nome={eventName}
        sobre={event && periodoNaFaixa(event)}
        tipo="Inscritos"
        tons={tones[0]}
        capa={faixaDaCapa(cover, logo)}
        temLogo={!!logo}
        marca={marcaPurim()}
      >
        <Abertura titulo="Lista de inscritos" apoio={[subtitle]} />

        {total === 0 && (
          <Vazio>Ninguém encontrado com os filtros escolhidos.</Vazio>
        )}

        {groups.map(({ title, leader, users }, groupIndex) => {
          if (!users.length) return null;
          const tone = tones[groupIndex % tones.length];
          return (
            <Tabela
              key={`group-${groupIndex}`}
              tons={tone}
              aba={
                title
                  ? {
                      nome: title,
                      resumo: [
                        `${users.length} ${users.length === 1 ? 'pessoa' : 'pessoas'}`,
                        leader && `líder: ${leader}`,
                      ]
                        .filter(Boolean)
                        .join(', '),
                    }
                  : undefined
              }
              colunas={asCards ? [] : tableColumns}
              linhas={users.map((user, index) =>
                (asCards ? card : row)(user, index, tone)
              )}
            />
          );
        })}
      </Folha>
    </Document>
  );
}

export { PdfUsersExport };
