import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  ButtonBase,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  CheckCircle,
  DescriptionOutlined,
  FamilyRestroomOutlined,
  InsertDriveFileOutlined,
  UploadFileOutlined,
} from '@mui/icons-material';
import CustomChip from '../../../../components/customChip';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { User } from '../../../../types/user';
import { usePutGuardianApproval } from '../api/putGuardianApproval';
import { usePostGuardianTerm } from '../api/postGuardianTerm';
import { extensionFromDataUri, triggerDownload } from '../../../../utils';

interface ModalGuardianApprovalProps {
  open: boolean;
  user: User | null;
  eventId: string;
  /** idade na data do evento, que é a que pede a liberação */
  idade?: number | null;
  onClose: () => void;
}

const SITUACAO = {
  PENDING: { rotulo: 'Aguardando', cor: 'alert' },
  APPROVED: { rotulo: 'Autorizado', cor: 'success' },
  REJECTED: { rotulo: 'Recusado', cor: 'canceled' },
} as const;

/** Por que o menor pode participar: o termo, ou os pais no evento */
const MOTIVOS = [
  {
    pais: false,
    icone: <DescriptionOutlined />,
    titulo: 'Termo assinado',
    ajuda: 'Os pais autorizam por escrito',
  },
  {
    pais: true,
    icone: <FamilyRestroomOutlined />,
    titulo: 'Pais no evento',
    ajuda: 'Dispensa o termo',
  },
];

/**
 * O admin só aprova depois de abrir o termo assinado — por isso o link fica
 * em destaque e "Aprovar" some sem termo, em vez de só desabilitar.
 *
 * O termo nem sempre chega pelo sistema: o responsável entrega o papel na
 * secretaria, manda foto no WhatsApp, deixa na mão de quem organiza. Antes
 * disso a inscrição ficava travada esperando um envio que já tinha acontecido
 * fora da tela — daí o anexo aqui, que grava o arquivo na inscrição do
 * participante como se ele mesmo tivesse enviado.
 *
 * Com os pais também no evento não há o que autorizar por escrito: escolhida
 * essa opção, o termo sai da tela e "Aprovar" aparece sem ele.
 *
 * Recusar é um passo à parte: pede só o motivo, com "Voltar" para desistir.
 */
function ModalGuardianApproval({
  open,
  user,
  eventId,
  idade,
  onClose,
}: ModalGuardianApprovalProps) {
  const theme = useTheme();
  const [reason, setReason] = useState('');
  const [showReasonField, setShowReasonField] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [paisNoEvento, setPaisNoEvento] = useState(false);
  const arquivoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setShowReasonField(false);
      setArquivo(null);
      setEnviado(false);
      setPaisNoEvento(!!user?.guardianAtEvent);
    }
  }, [open, user?.id, user?.guardianAtEvent]);

  const { mutate, isLoading } = usePutGuardianApproval({
    onSuccess: onClose,
  });

  /**
   * O `user` desta modal é a linha que a lista tinha quando ela abriu: ele não
   * se atualiza com o refetch. Por isso o envio guarda o próprio resultado em
   * `enviado`, e é ele que libera "Aprovar" logo em seguida — sem fechar e
   * reabrir para o termo aparecer.
   */
  const { mutate: enviarTermo, isLoading: enviandoTermo } = usePostGuardianTerm(
    {
      onSuccess: () => {
        setArquivo(null);
        setEnviado(true);
      },
    }
  );

  if (!user) return null;

  const ocupado = isLoading || enviandoTermo;
  const temTermo = enviado || !!user.signedTermUrl;

  const escolherArquivo = () => {
    if (arquivoRef.current) arquivoRef.current.value = ''; // deixa reescolher o mesmo
    arquivoRef.current?.click();
  };

  const handleApprove = () => {
    mutate({
      eventId,
      userId: user.id,
      status: 'APPROVED',
      guardianAtEvent: paisNoEvento,
    });
  };

  const handleReject = () => {
    if (!showReasonField) {
      setShowReasonField(true);
      return;
    }
    if (!reason.trim()) return;
    mutate({ eventId, userId: user.id, status: 'REJECTED', reason });
  };

  const situacao =
    SITUACAO[
      enviado
        ? 'PENDING' // o envio volta a inscrição para a fila, até aprovar
        : (user.minorApprovalStatus as keyof typeof SITUACAO)
    ] ?? SITUACAO.PENDING;
  const verde = theme.palette.success.main;
  const cor = theme.palette.primary.main;

  /** Um arquivo em linha própria: nome comprido corta em reticências */
  const linhaDoArquivo = (nome: string, apoio: string, acoes: ReactNode) => (
    <Stack
      direction="row"
      alignItems="center"
      gap={1.5}
      sx={{
        p: 1.25,
        borderRadius: 2,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <InsertDriveFileOutlined sx={{ color: 'text.secondary' }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
          {nome}
        </Typography>
        <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary' }}>
          {apoio}
        </Typography>
      </Box>
      <Stack direction="row" sx={{ flexShrink: 0 }}>
        {acoes}
      </Stack>
    </Stack>
  );

  const termo = arquivo ? (
    <Stack gap={1}>
      {linhaDoArquivo(
        arquivo.name,
        'Pronto para enviar',
        <Button
          size="small"
          color="inherit"
          disabled={ocupado}
          onClick={escolherArquivo}
        >
          Trocar
        </Button>
      )}
      <Button
        fullWidth
        variant="contained"
        disabled={ocupado}
        onClick={() =>
          enviarTermo({ eventId, userId: user.id, termFile: arquivo })
        }
      >
        {enviandoTermo ? 'Enviando…' : 'Enviar termo'}
      </Button>
    </Stack>
  ) : temTermo ? (
    linhaDoArquivo(
      'Termo assinado',
      enviado ? 'Anexado agora' : 'Já enviado',
      <>
        {/* o recém-enviado saiu deste computador, e a linha não o tem */}
        {!enviado && (
          <Button
            size="small"
            onClick={() =>
              triggerDownload(
                user.signedTermUrl!,
                `termo-assinado-${user.fullName}.${extensionFromDataUri(
                  user.signedTermUrl!
                )}`
              )
            }
          >
            Baixar
          </Button>
        )}
        <Button
          size="small"
          color="inherit"
          disabled={ocupado}
          onClick={escolherArquivo}
        >
          Substituir
        </Button>
      </>
    )
  ) : (
    <ButtonBase
      disabled={ocupado}
      onClick={escolherArquivo}
      sx={{
        width: '100%',
        flexDirection: 'column',
        gap: 0.5,
        px: 2,
        py: 2.5,
        borderRadius: 2,
        border: `1.5px dashed ${theme.palette.border}`,
        transition: theme.transitions.create([
          'border-color',
          'background-color',
        ]),
        '&:hover': { borderColor: cor, bgcolor: alpha(cor, 0.05) },
        '&.Mui-focusVisible': {
          outline: `2px solid ${cor}`,
          outlineOffset: 2,
        },
      }}
    >
      <UploadFileOutlined sx={{ color: 'text.secondary', fontSize: 28 }} />
      <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
        Anexar termo recebido
      </Typography>
      <Typography
        sx={{ fontSize: 12.5, color: 'text.secondary', textAlign: 'center' }}
      >
        O responsável ainda não enviou. Se entregou a você, anexe aqui (PDF ou
        imagem).
      </Typography>
    </ButtonBase>
  );

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={ocupado}
      maxWidth="xs"
      title={showReasonField ? 'Recusar liberação' : 'Liberação de menor'}
      actions={
        showReasonField ? (
          <>
            <Button
              color="inherit"
              onClick={() => setShowReasonField(false)}
              disabled={ocupado}
            >
              Voltar
            </Button>
            <Button
              color="error"
              variant="outlined"
              onClick={handleReject}
              disabled={ocupado || !reason.trim()}
            >
              {isLoading ? 'Recusando…' : 'Confirmar recusa'}
            </Button>
          </>
        ) : (
          <>
            <Button
              color="error"
              onClick={handleReject}
              disabled={ocupado}
              sx={{ mr: 'auto' }}
            >
              Recusar
            </Button>
            <Button color="inherit" onClick={onClose} disabled={ocupado}>
              Fechar
            </Button>
            {(temTermo || paisNoEvento) && (
              <Button
                variant="contained"
                onClick={handleApprove}
                disabled={ocupado}
              >
                {isLoading ? 'Aprovando…' : 'Aprovar'}
              </Button>
            )}
          </>
        )
      }
    >
      <Stack gap={2.5}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <UserAvatar
            name={user.fullName}
            photoUrl={user.profilePhotoUrl}
            sx={{ width: 44, height: 44 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>
              {user.fullName}
            </Typography>
            {idade != null && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {idade} {idade === 1 ? 'ano' : 'anos'} na data do evento
              </Typography>
            )}
          </Box>
          <CustomChip
            size="small"
            label={situacao.rotulo}
            customColor={theme.palette.chips[situacao.cor]}
          />
        </Stack>

        {showReasonField ? (
          <TextField
            label="Motivo da recusa"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            helperText="O participante vê este motivo e pode enviar outro termo."
            multiline
            minRows={3}
            required
            autoFocus
          />
        ) : (
          <>
            {/* o envio limpa a recusa no servidor: manter o motivo na tela
              depois disso seria contar uma pendência que não existe mais */}
            {!enviado &&
              user.minorApprovalStatus === 'REJECTED' &&
              user.minorApprovalRejectionReason && (
                <Alert severity="warning" variant="outlined">
                  Motivo da recusa anterior: {user.minorApprovalRejectionReason}
                </Alert>
              )}

            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 500, mb: 1 }}>
                Como a participação está autorizada?
              </Typography>
              <Box
                role="radiogroup"
                aria-label="Como a participação está autorizada?"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 1,
                }}
              >
                {MOTIVOS.map((motivo) => {
                  const ativo = paisNoEvento === motivo.pais;
                  return (
                    <ButtonBase
                      key={motivo.titulo}
                      role="radio"
                      aria-checked={ativo}
                      disabled={ocupado}
                      onClick={() => setPaisNoEvento(motivo.pais)}
                      sx={{
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                        gap: 0.5,
                        px: 1,
                        py: 1.75,
                        borderRadius: 2,
                        border: `1px solid ${ativo ? cor : theme.palette.divider}`,
                        bgcolor: ativo ? alpha(cor, 0.1) : 'transparent',
                        color: ativo ? cor : 'text.secondary',
                        transition: theme.transitions.create([
                          'background-color',
                          'border-color',
                          'color',
                        ]),
                        '&:hover': {
                          borderColor: ativo ? cor : alpha(cor, 0.5),
                          bgcolor: alpha(cor, ativo ? 0.14 : 0.05),
                        },
                        '&.Mui-focusVisible': {
                          outline: `2px solid ${cor}`,
                          outlineOffset: 2,
                        },
                      }}
                    >
                      {motivo.icone}
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: 'text.primary',
                        }}
                      >
                        {motivo.titulo}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 12,
                          lineHeight: 1.3,
                          color: 'text.secondary',
                        }}
                      >
                        {motivo.ajuda}
                      </Typography>
                    </ButtonBase>
                  );
                })}
              </Box>
            </Box>

            <input
              ref={arquivoRef}
              hidden
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            />

            {paisNoEvento ? (
              <Stack
                direction="row"
                gap={1.25}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: alpha(verde, 0.1),
                  border: `1px solid ${alpha(verde, 0.3)}`,
                }}
              >
                <CheckCircle fontSize="small" sx={{ color: verde }} />
                <Typography sx={{ fontSize: 13 }}>
                  Não precisa de termo. Ao aprovar, fica registrado que os pais
                  ou responsáveis também estão no evento.
                </Typography>
              </Stack>
            ) : (
              termo
            )}
          </>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalGuardianApproval };
