import {
  Alert,
  Box,
  Button,
  Stack,
  Switch,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { CheckBoxOutlineBlank } from '@mui/icons-material';
import FileSaver from 'file-saver';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { EventDetails, Team } from '../../types';
import { User } from '../../../../../types/user';
import {
  ALL_GROUPS,
  CUSTOM_TEMPLATE_ID,
  DEFAULT_EXPORT_COLUMNS,
  EXPORT_COLUMNS,
  GROUPING_OPTIONS,
  ORIENTATION_OPTIONS,
  PDF_TEMPLATES,
  SORT_OPTIONS,
} from './constants';
import { buildFileName, exportCsv, exportXlsx } from './exportFile';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { CartaoDeEscolha } from '../../../../../components/cartaoDeEscolha';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { SelectField } from '../../../../../components/selectField';
import { useFiltroSalvo } from '../../../../../hooks/useFiltroSalvo';
import { ChipsDeMarcar } from '../painel/chipsDeMarcar';
import { ladoALado } from '../painel/estilos';
import { Parte } from '../painel/pecasDoPainel';
import {
  ExportFormat,
  ExportGrouping,
  ExportOrientation,
  ExportScope,
  ExportSort,
} from './types';
import {
  buildGroups,
  buildLeaderByTeam,
  buildSheetData,
  filterByBirthdayMonths,
  filterByRegistrationGroup,
  getColumns,
  getEventMonths,
  withTeamRole,
} from './utils';

interface ModalExportUsersProps {
  open: boolean;
  onClose: () => void;
  event?: EventDetails;
  /**
   * Rebusca o evento com a logo em base64, na hora de gerar o PDF.
   *
   * O `event` da prop vem sem ela porque embuti-la custa ~1,5s no servidor e a
   * tela não deve pagar isso só por ter sido aberta. Exportação em planilha nem
   * chama isto.
   */
  loadEventImages?: () => Promise<EventDetails | undefined>;
  teams: Team[];
  /** todos os inscritos do evento, sem filtro */
  allUsers: User[];
  /** os que estão na grade agora (busca, filtros e aba de grupo aplicados) */
  filteredUsers: User[];
  /** os marcados no checkbox da grade */
  selectedUsers: User[];
}

/** Última configuração usada (ao fechar ou exportar), guardada à parte para cada formato */
interface SavedExportConfig {
  scope: ExportScope;
  templateId: string;
  grouping: ExportGrouping;
  registrationGroup: string;
  sort: ExportSort;
  orientation: ExportOrientation;
  showLeader: boolean;
  fields: string[];
}

type SavedExportConfigs = Partial<
  Record<ExportFormat, Partial<SavedExportConfig>>
>;

const isObject = (value: unknown): value is SavedExportConfigs =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const FORMATOS: { valor: ExportFormat; rotulo: string }[] = [
  { valor: 'xlsx', rotulo: 'Excel' },
  { valor: 'csv', rotulo: 'CSV' },
  { valor: 'pdf', rotulo: 'PDF' },
];

function ModalExportUsers({
  open,
  onClose,
  event,
  loadEventImages,
  teams,
  allUsers,
  filteredUsers,
  selectedUsers,
}: ModalExportUsersProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'), {
    noSsr: true,
  });
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const isPdf = format === 'pdf';

  const [scope, setScope] = useState<ExportScope>('filtered');
  const [templateId, setTemplateId] = useState<string>(CUSTOM_TEMPLATE_ID);
  const [grouping, setGrouping] = useState<ExportGrouping>('none');
  const [registrationGroup, setRegistrationGroup] =
    useState<string>(ALL_GROUPS);
  const [sort, setSort] = useState<ExportSort>('alphabetical');
  const [orientation, setOrientation] =
    useState<ExportOrientation>('landscape');
  const [showLeader, setShowLeader] = useState(true);
  const [fields, setFields] = useState<string[]>(DEFAULT_EXPORT_COLUMNS);
  const [isExporting, setIsExporting] = useState(false);
  const [savedConfigs, setSavedConfigs] = useFiltroSalvo<SavedExportConfigs>(
    'eventos:exportar-inscritos',
    {},
    isObject
  );

  const groupNames = useMemo(
    () => (event?.groupRoles ?? []).map((group) => group.name),
    [event]
  );

  /**
   * Aplica o que foi salvo, campo a campo: o que não existe mais (coluna
   * removida, grupo de outro evento) volta ao padrão. `{}` = tudo no padrão.
   */
  function applyConfig(saved: Partial<SavedExportConfig>) {
    const savedFields = (
      Array.isArray(saved.fields) ? saved.fields : []
    ).filter((field) =>
      EXPORT_COLUMNS.some((column) => column.field === field)
    );

    // seleção na grade é intenção do momento: vence o escopo salvo
    setScope(
      selectedUsers.length > 0
        ? 'selected'
        : saved.scope === 'all'
          ? 'all'
          : 'filtered'
    );
    setTemplateId(
      PDF_TEMPLATES.some((item) => item.id === saved.templateId)
        ? (saved.templateId as string)
        : CUSTOM_TEMPLATE_ID
    );
    setGrouping(
      GROUPING_OPTIONS.find((option) => option.value === saved.grouping)
        ?.value ?? 'none'
    );
    setRegistrationGroup(
      saved.registrationGroup && groupNames.includes(saved.registrationGroup)
        ? saved.registrationGroup
        : ALL_GROUPS
    );
    setSort(
      SORT_OPTIONS.find((option) => option.value === saved.sort)?.value ??
        'alphabetical'
    );
    setOrientation(
      ORIENTATION_OPTIONS.find((option) => option.value === saved.orientation)
        ?.value ?? 'landscape'
    );
    setShowLeader(
      typeof saved.showLeader === 'boolean' ? saved.showLeader : true
    );
    setFields(savedFields.length > 0 ? savedFields : DEFAULT_EXPORT_COLUMNS);
  }

  // cada abertura parte da última configuração usada neste formato
  useEffect(() => {
    if (!open) return;
    applyConfig(savedConfigs[format] ?? {});
  }, [open, format]);

  const template = PDF_TEMPLATES.find((item) => item.id === templateId);

  function onChangeTemplate(id: string) {
    setTemplateId(id);
    const selected = PDF_TEMPLATES.find((item) => item.id === id);
    if (!selected) return;
    // o modelo apenas pré-preenche: tudo continua editável
    setGrouping(selected.grouping);
    setSort(selected.sort);
    setFields(selected.columns);
  }

  const usersByScope: Record<ExportScope, User[]> = {
    selected: selectedUsers,
    filtered: filteredUsers,
    all: allUsers,
  };

  /** Usuários finais já com função na equipe e filtros do modal aplicados */
  const resolvedUsers = useMemo(() => {
    let users = withTeamRole(usersByScope[scope] ?? [], teams);

    if (isPdf) {
      users = filterByRegistrationGroup(users, registrationGroup);

      if (template?.onlyBirthdaysInEventMonths) {
        users = filterByBirthdayMonths(
          users,
          getEventMonths(event?.startDate, event?.endDate)
        );
      }
    }

    return users;
  }, [
    scope,
    teams,
    isPdf,
    registrationGroup,
    template,
    event,
    allUsers,
    filteredUsers,
    selectedUsers,
  ]);

  /** Fechar, exportar ou trocar de formato guarda a configuração deste */
  function salvarConfiguracao() {
    setSavedConfigs((current) => ({
      ...current,
      [format]: {
        scope,
        templateId,
        grouping,
        registrationGroup,
        sort,
        orientation,
        showLeader,
        fields,
      },
    }));
  }

  function closeAndSave() {
    salvarConfiguracao();
    onClose();
  }

  async function onExport() {
    if (fields.length === 0) {
      toast.error('Selecione ao menos uma coluna para exportar.');
      return;
    }
    if (resolvedUsers.length === 0) {
      toast.error('Nenhum usuário encontrado para os filtros selecionados.');
      return;
    }

    const columns = getColumns(fields);
    const eventName = event?.name ?? 'Evento';
    setIsExporting(true);

    try {
      if (format === 'pdf') {
        // logo e capa só são baixadas aqui — ver `loadEventImages`
        const eventoComImagens = (await loadEventImages?.()) ?? event;

        // o líder sai do elenco completo da equipe, não dos usuários filtrados
        const leaderByTeam =
          grouping === 'team' && showLeader
            ? buildLeaderByTeam(teams)
            : undefined;
        const groups = buildGroups(resolvedUsers, grouping, sort, {
          leaderByTeam,
        });
        const groupingLabel = GROUPING_OPTIONS.find(
          (option) => option.value === grouping
        )?.label;
        const subtitle = [
          `${resolvedUsers.length} ${
            resolvedUsers.length === 1 ? 'pessoa' : 'pessoas'
          }`,
          grouping !== 'none' ? groupingLabel?.toLowerCase() : null,
          registrationGroup !== ALL_GROUPS
            ? `grupo: ${registrationGroup}`
            : null,
        ]
          .filter(Boolean)
          .join(', ');

        const [{ pdf }, { PdfUsersExport }] = await Promise.all([
          import('@react-pdf/renderer'),
          import('./pdfUsersExport'),
        ]);
        const blob = await pdf(
          <PdfUsersExport
            event={eventoComImagens}
            subtitle={subtitle}
            groups={groups}
            columns={columns}
            markLeaders={grouping === 'team'}
            orientation={orientation}
          />
        ).toBlob();

        FileSaver.saveAs(blob, buildFileName(eventName, 'pdf'));
      } else {
        const data = buildSheetData(resolvedUsers, columns);

        if (format === 'xlsx') {
          await exportXlsx(data, buildFileName(eventName, 'xlsx'));
        } else {
          await exportCsv(data, buildFileName(eventName, 'csv'));
        }
      }

      closeAndSave();
    } catch (error) {
      toast.error('Não foi possível gerar o arquivo. Tente novamente.');
    } finally {
      setIsExporting(false);
    }
  }

  const quantasColunas = fields.length;

  return (
    <ResponsiveModal
      open={open}
      onClose={closeAndSave}
      disableClose={isExporting}
      title="Exportar a lista"
      actions={
        <>
          <Typography
            sx={{
              display: { xs: 'none', sm: 'block' },
              flex: 1,
              alignSelf: 'center',
              fontSize: 14,
              color: 'text.secondary',
            }}
          >
            {resolvedUsers.length}{' '}
            {resolvedUsers.length === 1 ? 'pessoa' : 'pessoas'},{' '}
            {quantasColunas} {quantasColunas === 1 ? 'coluna' : 'colunas'}
          </Typography>
          <Button size="large" onClick={closeAndSave} disabled={isExporting}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={onExport}
            disabled={isExporting}
          >
            {isExporting ? 'Gerando…' : 'Exportar'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Parte titulo="Formato">
          <FiltroEmBotoes
            rotulo="Formato"
            valor={format}
            onChange={(novo) => {
              salvarConfiguracao();
              setFormat(novo);
            }}
            opcoes={FORMATOS}
          />
        </Parte>

        {savedConfigs[format] && (
          <Alert
            severity="info"
            action={
              <Button
                size="small"
                color="inherit"
                onClick={() => applyConfig({})}
                disabled={isExporting}
              >
                Restaurar padrão
              </Button>
            }
          >
            Como na última vez que você exportou neste formato.
          </Alert>
        )}

        {isPdf && (
          <Parte titulo="Modelo">
            <Box role="radiogroup" aria-label="Modelo" sx={ladoALado}>
              {[
                ...PDF_TEMPLATES,
                {
                  id: CUSTOM_TEMPLATE_ID,
                  label: 'Personalizado',
                  description: 'Monte o agrupamento e as colunas do zero.',
                },
              ].map(({ id, label, description }) => (
                <CartaoDeEscolha
                  key={id}
                  marcado={templateId === id}
                  onEscolher={() => onChangeTemplate(id)}
                  titulo={label}
                  apoio={description}
                />
              ))}
            </Box>
          </Parte>
        )}

        <Parte titulo="Quem entra">
          <Box role="radiogroup" aria-label="Quem entra" sx={ladoALado}>
            {(
              [
                ['selected', 'Só os selecionados', selectedUsers],
                ['filtered', 'Os que estão na tela', filteredUsers],
                ['all', 'O evento inteiro', allUsers],
              ] as const
            ).map(([valor, titulo, gente]) => (
              <CartaoDeEscolha
                key={valor}
                marcado={scope === valor}
                onEscolher={() => setScope(valor)}
                titulo={titulo}
                apoio={`${gente.length} ${gente.length === 1 ? 'pessoa' : 'pessoas'}${valor === 'all' ? ', sem os filtros' : ''}`}
                impedido={
                  valor === 'selected' &&
                  !gente.length && <CheckBoxOutlineBlank />
                }
              />
            ))}
          </Box>
        </Parte>

        {isPdf && (
          <Parte titulo="Como organizar">
            <Box sx={{ ...ladoALado, gap: 1.5, pt: 1 }}>
              <SelectField
                label="Agrupamento"
                native={isMobile}
                value={grouping}
                onChange={(value) => setGrouping(value as ExportGrouping)}
                options={GROUPING_OPTIONS}
              />
              <SelectField
                label="Grupo de inscrição"
                native={isMobile}
                value={registrationGroup}
                onChange={setRegistrationGroup}
                options={[
                  { value: ALL_GROUPS, label: 'Todos' },
                  ...groupNames.map((name) => ({ value: name, label: name })),
                ]}
              />
              <SelectField
                label="Ordenação"
                native={isMobile}
                value={sort}
                onChange={(value) => setSort(value as ExportSort)}
                options={SORT_OPTIONS}
              />
              <SelectField
                label="Orientação"
                native={isMobile}
                value={orientation}
                onChange={(value) => setOrientation(value as ExportOrientation)}
                options={ORIENTATION_OPTIONS}
              />
            </Box>
            {grouping === 'team' && (
              <Stack
                component="label"
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={2}
                sx={{ mt: 1, minHeight: 44, fontSize: 14, cursor: 'pointer' }}
              >
                Mostrar o líder ao lado do nome da equipe
                <Switch
                  checked={showLeader}
                  onChange={(e) => setShowLeader(e.target.checked)}
                />
              </Stack>
            )}
          </Parte>
        )}

        <Parte
          titulo={`Colunas (${quantasColunas})`}
          acao={
            <Button
              onClick={() =>
                setFields(
                  quantasColunas === EXPORT_COLUMNS.length
                    ? []
                    : EXPORT_COLUMNS.map((column) => column.field)
                )
              }
            >
              {quantasColunas === EXPORT_COLUMNS.length
                ? 'Limpar todas'
                : 'Selecionar todas'}
            </Button>
          }
        >
          <ChipsDeMarcar
            rotulo="Colunas"
            opcoes={EXPORT_COLUMNS.map(({ field, label }) => ({
              valor: field,
              rotulo: label,
            }))}
            marcados={fields}
            onChange={setFields}
          />
        </Parte>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalExportUsers };
