import {
  Alert,
  alpha,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Link,
  Radio,
  RadioGroup,
  Stack,
  SxProps,
  Theme,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useMutation, useQuery } from 'react-query';
import { Link as RouterLink } from 'react-router-dom';
import { toast } from 'react-toastify';
import { apiClient } from '../../config/lib/axios/api-client';
import { queryClient } from '../../config/lib/react-query/query-client';
import { useUser } from '../../contexts/userContext';
import { GET_TERMS_STATUS } from './api';
import { ArteDoAceite } from './arteDoAceite';

interface StatusDosTermos {
  versao: string;
  aceito: boolean;
  consentimentoDadosSensiveis: boolean;
  precisaDecidirDadosSensiveis: boolean;
}

const cartao =
  (marcado: boolean): SxProps<Theme> =>
  ({ palette }) => ({
    m: 0,
    px: 1,
    minHeight: 48,
    borderRadius: 3,
    border: `1px solid ${marcado ? palette.primary.main : palette.border}`,
    backgroundColor: marcado ? alpha(palette.primary.main, 0.08) : undefined,
    color: palette.text.primary,
    '& .MuiFormControlLabel-label': { fontSize: 14 },
  });

/**
 * O aceite dos Termos de Uso, cobrado depois do login.
 *
 * Pega quem ainda não aceitou a versão vigente: quem tem conta de antes dos
 * termos, quem foi cadastrado pela organização e todos, de novo, quando o texto
 * muda de versão. Não fecha sem aceitar — a saída é sair da conta.
 *
 * Para cadastro antigo com saúde ou religião guardados sem consentimento, pede
 * também a decisão sobre esses dados. Nada é apagado sem a pessoa escolher.
 */
function TermsGate() {
  const { user, logout } = useUser();
  const [aceitou, setAceitou] = useState(false);
  const [decisao, setDecisao] = useState<'autorizo' | 'apagar' | ''>('');

  const { data: status } = useQuery(
    [GET_TERMS_STATUS],
    () =>
      apiClient
        .get<StatusDosTermos>('/terms/status')
        .then((resposta) => resposta.data),
    // o texto não muda no meio da sessão
    { staleTime: Infinity, retry: false }
  );

  const { mutate: aceitar, isLoading } = useMutation({
    mutationFn: () =>
      apiClient
        .post<StatusDosTermos>('/terms/accept', {
          accepted: true,
          ...(status?.precisaDecidirDadosSensiveis
            ? { sensitiveDataConsent: decisao === 'autorizo' }
            : {}),
        })
        .then((resposta) => resposta.data),
    onSuccess: (novo: StatusDosTermos) => {
      queryClient.setQueryData([GET_TERMS_STATUS], novo);
    },
    onError: () => {
      toast.error('Não foi possível registrar o aceite. Tente novamente.');
    },
  });

  if (!status) return null;

  const precisaAceitar = !status.aceito;
  const precisaDecidir = status.precisaDecidirDadosSensiveis;
  if (!precisaAceitar && !precisaDecidir) return null;

  const podeContinuar =
    (!precisaAceitar || aceitou) && (!precisaDecidir || decisao !== '');

  return (
    <Dialog open maxWidth="sm" fullWidth disableEscapeKeyDown>
      <ArteDoAceite
        nome={user?.fullName ?? ''}
        aceitou={!precisaAceitar || aceitou}
        dados={precisaDecidir ? decisao : undefined}
      />
      <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {precisaAceitar ? 'Termos de Uso' : 'Seus dados de saúde e religião'}
      </DialogTitle>

      <DialogContent>
        <Stack
          gap={2}
          divider={<Divider />}
          sx={{ pt: 2, fontSize: 14, color: 'text.secondary' }}
        >
          {precisaAceitar && (
            <Stack gap={1.5}>
              Para continuar usando o Purim, leia e aceite os Termos de Uso.
              Eles explicam como a plataforma funciona para você e como seus
              dados são tratados.
              {/* rótulo comum, e não `CartaoDeEscolha`: tem um link dentro */}
              <FormControlLabel
                sx={cartao(aceitou)}
                control={
                  <Checkbox
                    checked={aceitou}
                    onChange={(evento) => setAceitou(evento.target.checked)}
                  />
                }
                label={
                  <>
                    Li e aceito os{' '}
                    <Link
                      component={RouterLink}
                      to="/termos"
                      target="_blank"
                      rel="noopener"
                      sx={{ fontWeight: 600 }}
                    >
                      Termos de Uso
                    </Link>
                    .
                  </>
                }
              />
            </Stack>
          )}

          {precisaDecidir && (
            <Stack gap={1.25}>
              <Typography
                sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}
              >
                Dados de saúde e religião
              </Typography>
              Seu cadastro tem informações de saúde ou de religião. Por lei,
              elas só podem continuar guardadas com a sua autorização. Elas
              servem para organizar os eventos e cuidar da sua saúde durante
              eles.
              <RadioGroup
                value={decisao}
                onChange={(evento) =>
                  setDecisao(evento.target.value as 'autorizo' | 'apagar')
                }
                sx={{ gap: 1 }}
              >
                <FormControlLabel
                  value="autorizo"
                  control={<Radio />}
                  sx={cartao(decisao === 'autorizo')}
                  label="Autorizo o uso desses dados"
                />
                <FormControlLabel
                  value="apagar"
                  control={<Radio />}
                  sx={cartao(decisao === 'apagar')}
                  label="Não autorizo — apague esses dados do meu cadastro"
                />
              </RadioGroup>
              {decisao === 'apagar' && (
                <Alert severity="warning">
                  Os dados de saúde e de religião serão apagados. Você pode
                  informá-los de novo depois, no seu cadastro.
                </Alert>
              )}
            </Stack>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Button size="large" onClick={logout} disabled={isLoading}>
          Sair
        </Button>
        <Button
          size="large"
          variant="contained"
          disabled={!podeContinuar || isLoading}
          onClick={() => aceitar()}
        >
          {isLoading ? 'Salvando…' : 'Continuar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export { TermsGate };
