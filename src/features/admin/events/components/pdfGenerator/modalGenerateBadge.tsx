import {
  Alert,
  Button,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import FileSaver from 'file-saver';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { SelectField } from '../../../../../components/selectField';
import { useFiltroSalvo } from '../../../../../hooks/useFiltroSalvo';
import { PdfNameCase } from '../../../../../types/pdf';
import { User } from '../../../../../types/user';
import { EventDetails } from '../../types';
import { postGenerateBadges } from '../../api/postGenerateBadges';
import { ProgressoDoPdf } from './progressoDoPdf';

const NAME_CASE_OPTIONS: { value: PdfNameCase; label: string }[] = [
  { value: 'capitalize', label: 'Primeira letra maiúscula' },
  { value: 'upper', label: 'MAIÚSCULO' },
  { value: 'lower', label: 'minúsculo' },
];

/** Nome de arquivo sem acento, espaço nem barra — o sistema de arquivos agradece */
function nomeArquivo(nome?: string) {
  const limpo = (nome ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

  return limpo ? `cracha-${limpo}.pdf` : 'cracha.pdf';
}

interface ModalGenerateBadgeProps {
  open: boolean;
  onClose: () => void;
  /** o inscrito da linha; o modal só abre com ele em mãos */
  user: User | null;
  event?: EventDetails;
}

/**
 * Crachá de um inscrito só, com as mesmas opções do PDF em massa que fazem
 * sentido para uma folha: QR e formatação do nome. Antes o item do menu baixava
 * direto, sem perguntar nada.
 */
function ModalGenerateBadge({
  open,
  onClose,
  user,
  event,
}: ModalGenerateBadgeProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'), {
    noSsr: true,
  });

  const [withQrCode, setWithQrCode] = useState(true);
  const [nameCase, setNameCase] = useState<PdfNameCase>('capitalize');
  const [isGenerating, setIsGenerating] = useState(false);
  const [saved, setSaved] = useFiltroSalvo<{
    withQrCode?: unknown;
    nameCase?: unknown;
  }>(
    'eventos:pdf-cracha-individual',
    {},
    (value): value is object =>
      typeof value === 'object' && value !== null && !Array.isArray(value)
  );

  // cada abertura parte da última configuração usada (ao fechar ou gerar)
  useEffect(() => {
    if (!open) return;
    setWithQrCode(
      typeof saved.withQrCode === 'boolean' ? saved.withQrCode : true
    );
    setNameCase(
      NAME_CASE_OPTIONS.find((option) => option.value === saved.nameCase)
        ?.value ?? 'capitalize'
    );
  }, [open]);

  function closeAndSave() {
    setSaved({ withQrCode, nameCase });
    onClose();
  }

  async function onGenerate() {
    if (!user || !event) return;

    if (!user.badgeName) {
      toast.error('Este inscrito não tem nome de crachá cadastrado.');
      return;
    }

    setIsGenerating(true);
    try {
      const blob = await postGenerateBadges({
        eventId: event.id,
        sections: [{ title: null, users: [user] }],
        nameCase,
        withQrCode,
      });

      FileSaver.saveAs(blob, nomeArquivo(user.badgeName || user.fullName));
      closeAndSave();
    } catch (erro) {
      toast.error((erro as Error).message);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <ResponsiveModal
      open={open}
      onClose={closeAndSave}
      disableClose={isGenerating}
      mobileMode="bottomSheet"
      maxWidth="sm"
      title="PDF Crachá"
      actions={
        <>
          <Button
            onClick={closeAndSave}
            disabled={isGenerating}
            fullWidth={isMobile}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={onGenerate}
            disabled={isGenerating}
            fullWidth={isMobile}
          >
            {isGenerating ? 'Gerando...' : 'Gerar PDF'}
          </Button>
        </>
      }
    >
      <ProgressoDoPdf
        ativo={isGenerating}
        titulo={`Gerando o crachá de ${user?.badgeName || user?.fullName}`}
      >
        <Stack gap={3}>
          <Typography variant="body2" color="text.secondary">
            Crachá de <strong>{user?.badgeName || user?.fullName}</strong>.
          </Typography>

          <FormControlLabel
            control={
              <Switch
                checked={withQrCode}
                onChange={(e) => setWithQrCode(e.target.checked)}
              />
            }
            label="QR code"
          />

          <SelectField
            label="Formatação do nome"
            native={isMobile}
            value={nameCase}
            onChange={(value) => setNameCase(value as PdfNameCase)}
            options={NAME_CASE_OPTIONS}
          />

          {!withQrCode && (
            <Alert severity="warning">
              Sem QR code o crachá sai só com o nome, e a entrada não pode ser
              registrada pelo leitor — a conferência tem que ser na lista.
            </Alert>
          )}
        </Stack>
      </ProgressoDoPdf>
    </ResponsiveModal>
  );
}

export { ModalGenerateBadge };
