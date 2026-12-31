import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { CheckBoxOutlineBlank } from '@mui/icons-material';
import FileSaver from 'file-saver';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { CartaoDeEscolha } from '../../../../../components/cartaoDeEscolha';
import { FiltroEmBotoes } from '../../../../../components/filtroEmBotoes';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { SelectField } from '../../../../../components/selectField';
import { useFiltroSalvo } from '../../../../../hooks/useFiltroSalvo';
import { PdfNameCase } from '../../../../../types/pdf';
import { User } from '../../../../../types/user';
import { EventDetails, Team } from '../../types';
import { EnvelopeKind, PdfDocType, PdfGroupBy, PdfScope } from './types';
import { postGenerateBadges } from '../../api/postGenerateBadges';
import { LinhaComChave } from '../cadastro/pecas';
import { ChipsDeMarcar } from '../painel/chipsDeMarcar';
import { ladoALado } from '../painel/estilos';
import { Parte } from '../painel/pecasDoPainel';
import { ProgressoDoPdf } from './progressoDoPdf';
import {
  buildSections,
  filterByGroups,
  filterByTeams,
  userTeamNames,
} from './utils';

interface ModalGeneratePdfProps {
  open: boolean;
  type: PdfDocType | null;
  onClose: () => void;
  event?: EventDetails;
  /**
   * Rebusca o evento com logo e capa em base64, na hora de gerar.
   *
   * O `event` da prop vem sem as imagens porque embuti-las custa ~1,5s no
   * servidor e a tela não deve pagar isso só por ter sido aberta. Aqui o custo
   * cai dentro do loading do PDF, que já existe.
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

const NAME_CASE_OPTIONS: { value: PdfNameCase; label: string }[] = [
  { value: 'capitalize', label: 'Primeira letra maiúscula' },
  { value: 'upper', label: 'MAIÚSCULO' },
  { value: 'lower', label: 'minúsculo' },
];

const GROUP_BY_OPTIONS: { value: PdfGroupBy; label: string }[] = [
  { value: 'none', label: 'Não agrupar' },
  { value: 'registrationGroup', label: 'Grupo de inscrição' },
  { value: 'team', label: 'Equipe' },
];

/** Última configuração usada (ao fechar ou gerar), à parte para crachá e envelope */
interface SavedPdfConfig {
  envelopeKind: EnvelopeKind;
  scope: PdfScope;
  scopeTeams: string[];
  scopeGroups: string[];
  blankCount: number;
  alphabetical: boolean;
  groupBy: PdfGroupBy;
  nameCase: PdfNameCase;
  withQrCode: boolean;
}

type SavedPdfConfigs = Partial<Record<PdfDocType, Partial<SavedPdfConfig>>>;

const isObject = (value: unknown): value is SavedPdfConfigs =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const SAVED_SCOPES: PdfScope[] = [
  'filtered',
  'all',
  'teams',
  'groups',
  'blank',
];

/** Mantém só os nomes que ainda existem neste evento */
const keepKnown = (saved: unknown, known: string[]) =>
  Array.isArray(saved) ? saved.filter((name) => known.includes(name)) : [];

const emOpcoes = (nomes: string[]) =>
  nomes.map((nome) => ({ valor: nome, rotulo: nome }));
const pessoas = (gente: User[]) =>
  `${gente.length} ${gente.length === 1 ? 'pessoa' : 'pessoas'}`;

function ModalGeneratePdf({
  open,
  type,
  onClose,
  event,
  loadEventImages,
  teams,
  allUsers,
  filteredUsers,
  selectedUsers,
}: ModalGeneratePdfProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'), {
    noSsr: true,
  });
  const isBadge = type === 'badge';
  const itemLabel = isBadge ? 'crachás' : 'envelopes';

  const [envelopeKind, setEnvelopeKind] = useState<EnvelopeKind>('letter');
  const [scope, setScope] = useState<PdfScope>('filtered');
  const [scopeTeams, setScopeTeams] = useState<string[]>([]);
  const [scopeGroups, setScopeGroups] = useState<string[]>([]);
  const [blankCount, setBlankCount] = useState<number>(1);
  const [alphabetical, setAlphabetical] = useState(true);
  const [groupBy, setGroupBy] = useState<PdfGroupBy>('none');
  const [nameCase, setNameCase] = useState<PdfNameCase>('capitalize');
  const [withQrCode, setWithQrCode] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [savedConfigs, setSavedConfigs] = useFiltroSalvo<SavedPdfConfigs>(
    'eventos:pdf-inscritos',
    {},
    isObject
  );

  /** Equipes vêm da query; se ela não carregou, sobra o que os inscritos têm */
  const teamNames = useMemo(() => {
    const fromQuery = (teams ?? []).map((team) => team.name).filter(Boolean);
    if (fromQuery.length > 0) return fromQuery;

    const fromUsers = new Set<string>();
    for (const user of allUsers) {
      for (const name of userTeamNames(user)) fromUsers.add(name);
    }
    return Array.from(fromUsers);
  }, [teams, allUsers]);

  const groupNames = useMemo(
    () => (event?.groupRoles ?? []).map((group) => group.name),
    [event]
  );

  /**
   * Aplica o que foi salvo, campo a campo: o que não existe mais (equipe ou
   * grupo de outro evento) volta ao padrão. `{}` = tudo no padrão.
   */
  function applyConfig(saved: Partial<SavedPdfConfig>) {
    setEnvelopeKind(saved.envelopeKind === 'photo' ? 'photo' : 'letter');
    // seleção na grade é intenção do momento: vence o escopo salvo
    setScope(
      selectedUsers.length > 0
        ? 'selected'
        : saved.scope && SAVED_SCOPES.includes(saved.scope)
          ? saved.scope
          : 'filtered'
    );
    setScopeTeams(keepKnown(saved.scopeTeams, teamNames));
    setScopeGroups(keepKnown(saved.scopeGroups, groupNames));
    setBlankCount(
      typeof saved.blankCount === 'number' && saved.blankCount >= 1
        ? saved.blankCount
        : 1
    );
    setAlphabetical(
      typeof saved.alphabetical === 'boolean' ? saved.alphabetical : true
    );
    setGroupBy(
      GROUP_BY_OPTIONS.find((option) => option.value === saved.groupBy)
        ?.value ?? 'none'
    );
    setNameCase(
      NAME_CASE_OPTIONS.find((option) => option.value === saved.nameCase)
        ?.value ?? 'capitalize'
    );
    setWithQrCode(
      typeof saved.withQrCode === 'boolean' ? saved.withQrCode : true
    );
  }

  // cada abertura parte da última configuração usada neste tipo de PDF
  useEffect(() => {
    if (!open || !type) return;
    applyConfig(savedConfigs[type] ?? {});
  }, [open, type]);

  /** Toda saída do modal guarda a configuração: gerando ou não */
  function closeAndSave() {
    if (type) {
      setSavedConfigs((current) => ({
        ...current,
        [type]: {
          envelopeKind,
          scope,
          scopeTeams,
          scopeGroups,
          blankCount,
          alphabetical,
          groupBy,
          nameCase,
          withQrCode,
        },
      }));
    }
    onClose();
  }

  const resolvedUsers = useMemo(() => {
    switch (scope) {
      case 'selected':
        return selectedUsers;
      case 'filtered':
        return filteredUsers;
      case 'all':
        return allUsers;
      case 'teams':
        return filterByTeams(allUsers, scopeTeams);
      case 'groups':
        return filterByGroups(allUsers, scopeGroups);
      default:
        return [];
    }
  }, [scope, scopeTeams, scopeGroups, allUsers, filteredUsers, selectedUsers]);

  const isBlankScope = scope === 'blank';
  /** Envelope de foto não imprime nome: formatação e alfabética não valem */
  const usesNames = isBadge || envelopeKind === 'letter';
  const blanks = isBlankScope ? blankCount : 0;

  /** o que vai de fato no PDF: crachá sem nome de crachá fica de fora */
  const quantidade = isBlankScope
    ? blankCount
    : resolvedUsers.filter((user) => !isBadge || !!user.badgeName).length;
  const tituloDoProgresso = `Gerando ${quantidade} ${
    quantidade === 1 ? itemLabel.slice(0, -1) : itemLabel
  }`;

  async function onGenerate() {
    if (scope === 'teams' && scopeTeams.length === 0) {
      toast.error('Selecione ao menos uma equipe.');
      return;
    }
    if (scope === 'groups' && scopeGroups.length === 0) {
      toast.error('Selecione ao menos um grupo de inscrição.');
      return;
    }
    if (isBlankScope && blankCount < 1) {
      toast.error(`Informe a quantidade de ${itemLabel} sem nome.`);
      return;
    }
    if (!isBlankScope && resolvedUsers.length === 0) {
      toast.error('Nenhum usuário encontrado para os filtros selecionados.');
      return;
    }
    if (!event) return;

    // o envelope não agrupa: a arte ocupa a folha e não sobra lugar para o título
    const sections = isBlankScope
      ? []
      : buildSections(resolvedUsers, isBadge ? groupBy : 'none', alphabetical);

    setIsGenerating(true);
    // o react-pdf trava a tela enquanto monta: dá um frame para o loading pintar
    setTimeout(async () => {
      try {
        let blob: Blob;
        let fileName: string;

        if (isBadge) {
          // o crachá é gerado no servidor, que busca capa e logo sozinho
          blob = await postGenerateBadges({
            eventId: event.id,
            sections,
            nameCase,
            blankCount: blanks,
            withQrCode,
          });
          fileName = 'crachas.pdf';
        } else if (envelopeKind === 'letter') {
          // logo e capa só são baixadas aqui — ver `loadEventImages`
          const eventoComImagens = (await loadEventImages?.()) ?? event;

          const [{ pdf }, { default: PdfEnvelope }] = await Promise.all([
            import('@react-pdf/renderer'),
            import('../../../../../components/pdfEnvelope'),
          ]);
          blob = await pdf(
            <PdfEnvelope
              data={[]}
              event={eventoComImagens}
              sections={sections}
              nameCase={nameCase}
              blankCount={blanks}
            />
          ).toBlob();
          fileName = 'envelopes-cartas.pdf';
        } else {
          const eventoComImagens = (await loadEventImages?.()) ?? event;
          const [{ pdf }, { default: PdfEnvelopePhoto }] = await Promise.all([
            import('@react-pdf/renderer'),
            import('../../../../../components/pdfEnvelopePhoto'),
          ]);
          blob = await pdf(
            <PdfEnvelopePhoto
              event={eventoComImagens}
              sections={sections}
              blankCount={blanks}
            />
          ).toBlob();
          fileName = 'envelopes-fotos.pdf';
        }

        FileSaver.saveAs(blob, fileName);
        closeAndSave();
      } catch (error) {
        // o crachá traz o motivo do servidor; o envelope, a mensagem de sempre
        toast.error(
          isBadge
            ? (error as Error).message
            : 'Não foi possível gerar o PDF. Tente novamente.'
        );
      } finally {
        setIsGenerating(false);
      }
    }, 50);
  }

  const quemEntra: { valor: PdfScope; titulo: string; apoio: string }[] = [
    {
      valor: 'selected',
      titulo: 'Só os selecionados',
      apoio: pessoas(selectedUsers),
    },
    {
      valor: 'filtered',
      titulo: 'Os que estão na tela',
      apoio: pessoas(filteredUsers),
    },
    {
      valor: 'all',
      titulo: 'O evento inteiro',
      apoio: `${pessoas(allUsers)}, sem os filtros`,
    },
    { valor: 'teams', titulo: 'Por equipe', apoio: 'Escolha as equipes' },
    { valor: 'groups', titulo: 'Por grupo', apoio: 'Escolha os grupos' },
    {
      valor: 'blank',
      titulo: 'Sem nome',
      apoio: `${isBadge ? 'Crachás' : 'Envelopes'} em branco`,
    },
  ];

  return (
    <ResponsiveModal
      open={open}
      onClose={closeAndSave}
      disableClose={isGenerating}
      title={isBadge ? 'PDF dos crachás' : 'PDF dos envelopes'}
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
            {quantidade} {quantidade === 1 ? itemLabel.slice(0, -1) : itemLabel}
          </Typography>
          <Button size="large" onClick={closeAndSave} disabled={isGenerating}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={onGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? 'Gerando…' : 'Gerar PDF'}
          </Button>
        </>
      }
    >
      <ProgressoDoPdf ativo={isGenerating} titulo={tituloDoProgresso}>
        <Stack gap={2}>
          {type && savedConfigs[type] && (
            <Alert
              severity="info"
              action={
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => applyConfig({})}
                  disabled={isGenerating}
                >
                  Restaurar padrão
                </Button>
              }
            >
              Como na última vez que você gerou {itemLabel}.
            </Alert>
          )}

          {!isBadge && (
            <Parte titulo="Tipo">
              <FiltroEmBotoes
                rotulo="Tipo"
                valor={envelopeKind}
                onChange={setEnvelopeKind}
                opcoes={[
                  { valor: 'letter', rotulo: 'Cartas (com nome)' },
                  { valor: 'photo', rotulo: 'Fotos (sem nome)' },
                ]}
              />
            </Parte>
          )}

          <Parte titulo="Quem entra">
            <Box role="radiogroup" aria-label="Quem entra" sx={ladoALado}>
              {quemEntra.map(({ valor, titulo, apoio }) => (
                <CartaoDeEscolha
                  key={valor}
                  marcado={scope === valor}
                  onEscolher={() => setScope(valor)}
                  titulo={titulo}
                  apoio={apoio}
                  impedido={
                    valor === 'selected' &&
                    !selectedUsers.length && <CheckBoxOutlineBlank />
                  }
                />
              ))}
            </Box>
          </Parte>

          {scope === 'teams' && (
            <Parte titulo="Equipes">
              {teamNames.length ? (
                <ChipsDeMarcar
                  rotulo="Equipes"
                  opcoes={emOpcoes(teamNames)}
                  marcados={scopeTeams}
                  onChange={setScopeTeams}
                />
              ) : (
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  Nenhuma equipe cadastrada.
                </Typography>
              )}
            </Parte>
          )}
          {scope === 'groups' && (
            <Parte titulo="Grupos de inscrição">
              {groupNames.length ? (
                <ChipsDeMarcar
                  rotulo="Grupos de inscrição"
                  opcoes={emOpcoes(groupNames)}
                  marcados={scopeGroups}
                  onChange={setScopeGroups}
                />
              ) : (
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                  Nenhum grupo cadastrado.
                </Typography>
              )}
            </Parte>
          )}
          {isBlankScope && (
            <TextField
              type="number"
              label="Quantidade"
              value={blankCount}
              onChange={(e) =>
                setBlankCount(Math.max(0, Number(e.target.value)))
              }
              inputProps={{ min: 1, inputMode: 'numeric' }}
              sx={{ width: { xs: 1, sm: 160 } }}
            />
          )}

          <Parte titulo="Como sai no papel">
            <Stack gap={1.5}>
              {!isBlankScope && (
                <LinhaComChave
                  titulo="Ordem alfabética"
                  apoio="Pelo nome da pessoa"
                  ligado={alphabetical}
                  onMudar={setAlphabetical}
                />
              )}
              {isBadge && (
                <LinhaComChave
                  titulo="QR code"
                  apoio="O leitor do check-in acha a pessoa por ele"
                  ligado={withQrCode}
                  onMudar={setWithQrCode}
                />
              )}
              {!isBlankScope && usesNames && (
                <Box sx={{ ...ladoALado, gap: 1.5, pt: 1 }}>
                  {isBadge && (
                    <SelectField
                      label="Agrupar por"
                      native={isMobile}
                      value={groupBy}
                      onChange={(value) => setGroupBy(value as PdfGroupBy)}
                      options={GROUP_BY_OPTIONS}
                    />
                  )}
                  <SelectField
                    label="Formatação dos nomes"
                    native={isMobile}
                    value={nameCase}
                    onChange={(value) => setNameCase(value as PdfNameCase)}
                    options={NAME_CASE_OPTIONS}
                  />
                </Box>
              )}
            </Stack>
          </Parte>

          {isBadge && !withQrCode && (
            <Alert severity="warning">
              Sem QR code o crachá sai só com o nome, e a entrada não pode ser
              registrada pelo leitor: a conferência tem que ser na lista.
            </Alert>
          )}

          {isBadge && groupBy !== 'none' && !isBlankScope && (
            <Alert severity="info">
              O nome{' '}
              {groupBy === 'team' ? 'da equipe' : 'do grupo de inscrição'} sai
              em letra minúscula no cabeçalho de todas as folhas, fora da área
              do crachá. Cada {groupBy === 'team' ? 'equipe' : 'grupo'} começa
              em uma folha nova.
            </Alert>
          )}
        </Stack>
      </ProgressoDoPdf>
    </ResponsiveModal>
  );
}

export { ModalGeneratePdf };
