import {
  Alert,
  alpha,
  Box,
  Button,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Add,
  ChurchOutlined,
  DeleteOutline,
  Public,
} from '@mui/icons-material';
import { useEffect, useMemo, useState } from 'react';
import { queryClient } from '../../../../config/lib/react-query/query-client';
import { GET_USERS } from '../constants';
import { usePutUser } from '../api/putUser';
import { User } from '../../../../types/user';
import { Role, ROLE_LABELS } from '../../../../constants/roles';
import { useRole } from '../../../../hooks/useRole';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { useGetChurches } from '../../churches/api/getChurches';

interface ModalEditRoleProps {
  open: boolean;
  handleClose: () => void;
  userId: string;
  user: User | null;
}

/** Um vínculo em edição na tela: igreja + perfil naquela igreja. */
type Vinculo = { churchId: string; churchName: string; role: number };

const PERFIS_DE_IGREJA = [Role.ADMIN, Role.TESOURARIA];

const opcoesDePerfil = PERFIS_DE_IGREJA.map((perfil) => (
  <MenuItem key={perfil} value={perfil}>
    {ROLE_LABELS[perfil]}
  </MenuItem>
));

/**
 * Permissões de uma pessoa.
 *
 * A permissão é por igreja: a mesma pessoa pode ser admin de uma e tesouraria
 * de outra, e cada linha aqui é um desses vínculos. Sem vínculo nenhum ela é
 * usuário comum — não entra no painel, mas continua se inscrevendo em evento de
 * qualquer igreja.
 *
 * O super admin é a exceção que não é de igreja: atravessa todas, então ligá-lo
 * apaga os vínculos.
 */
function ModalEditRole({
  open,
  handleClose,
  userId = '',
  user,
}: ModalEditRoleProps) {
  const theme = useTheme();
  const { isSuperAdmin, isDev, igrejasQueAdministra } = useRole();

  /**
   * Conta dev não se administra por aqui.
   *
   * Ela não pertence a igreja nenhuma, então o corpo deste modal — que grava
   * `role: USER` quando o interruptor de super admin está desligado —
   * rebaixaria o dev sem ninguém pedir. Para quem não é dev o formulário fica
   * travado (o backend responde 403 do mesmo jeito); para outro dev, o perfil
   * é preservado no salvar.
   */
  const targetIsDev = user?.role === Role.DEV;
  const blockedByDev = targetIsDev && !isDev;
  const { data: todasAsIgrejas = [] } = useGetChurches({
    enabled: open && isSuperAdmin,
  });

  const [vinculos, setVinculos] = useState<Vinculo[]>([]);
  const [superAdmin, setSuperAdmin] = useState(false);
  const [novaIgreja, setNovaIgreja] = useState('');
  const [novoPerfil, setNovoPerfil] = useState<number>(Role.ADMIN);
  const [erro, setErro] = useState<string | null>(null);

  /**
   * Igrejas que quem está editando pode conceder: o super admin dá em
   * qualquer uma; o admin, só nas que ele mesmo administra.
   */
  const igrejasDisponiveis = useMemo(
    () =>
      isSuperAdmin
        ? todasAsIgrejas.map((igreja) => ({
            id: igreja.id,
            name: igreja.name,
          }))
        : igrejasQueAdministra,
    [isSuperAdmin, todasAsIgrejas, igrejasQueAdministra]
  );

  const igrejasLivres = igrejasDisponiveis.filter(
    (igreja) => !vinculos.some((vinculo) => vinculo.churchId === igreja.id)
  );

  // reabrir precisa recarregar: sem isto a segunda edição abre com a primeira
  useEffect(() => {
    if (!open) return;

    setVinculos(
      (user?.churchRoles ?? []).map((vinculo) => ({
        churchId: vinculo.church.id,
        churchName: vinculo.church.name,
        role: vinculo.role,
      }))
    );
    setSuperAdmin(user?.role === Role.SUPER_ADMIN);
    setNovaIgreja('');
    setNovoPerfil(Role.ADMIN);
    setErro(null);
  }, [open, user]);

  const { mutate: putUser, isLoading: salvando } = usePutUser({
    onSuccess: () => {
      queryClient.invalidateQueries(GET_USERS);
      handleClose();
    },
  });

  /**
   * Vínculo que está montado nos campos mas ainda não entrou na lista.
   *
   * Quem escolhe igreja e perfil e vai direto no Salvar espera que aquilo
   * conte — e contava como nada, sumindo sem aviso. Então ele é somado tanto
   * pelo botão Adicionar quanto na hora de salvar.
   */
  const vinculoPendente = (): Vinculo | null => {
    if (!novaIgreja) return null;

    const igreja = igrejasDisponiveis.find((item) => item.id === novaIgreja);
    if (!igreja) return null;

    return { churchId: igreja.id, churchName: igreja.name, role: novoPerfil };
  };

  const adicionar = () => {
    const pendente = vinculoPendente();

    if (!pendente) {
      setErro('Escolha a igreja do vínculo');
      return;
    }

    setErro(null);
    setVinculos((atuais) => [...atuais, pendente]);
    setNovaIgreja('');
  };

  const remover = (churchId: string) =>
    setVinculos((atuais) =>
      atuais.filter((vinculo) => vinculo.churchId !== churchId)
    );

  const trocarPerfil = (churchId: string, role: number) =>
    setVinculos((atuais) =>
      atuais.map((vinculo) =>
        vinculo.churchId === churchId ? { ...vinculo, role } : vinculo
      )
    );

  const salvar = () => {
    if (!userId || blockedByDev) return;

    const pendente = vinculoPendente();
    const finais = pendente ? [...vinculos, pendente] : vinculos;

    putUser({
      userId,
      data: {
        // super admin apaga os vínculos: ele não é de igreja nenhuma.
        // O dev mantém o próprio perfil — o interruptor de super admin não
        // aparece para ele, e sem esta linha o salvar o rebaixaria a usuário.
        role: targetIsDev
          ? Role.DEV
          : superAdmin
            ? Role.SUPER_ADMIN
            : Role.USER,
        churchRoles: superAdmin
          ? []
          : finais.map((vinculo) => ({
              churchId: vinculo.churchId,
              role: vinculo.role,
            })),
      },
    });
  };

  const laranja = theme.palette.warning.main;

  return (
    <ResponsiveModal
      open={open}
      onClose={handleClose}
      disableClose={salvando}
      maxWidth="sm"
      title={`Permissões de ${user?.fullName ?? ''}`}
      actions={
        <>
          <Button size="large" onClick={handleClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={salvar}
            disabled={salvando || blockedByDev}
          >
            {salvando ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          A permissão é por igreja. A mesma pessoa pode ser admin de uma e
          tesouraria de outra.
        </Typography>

        {erro && <Alert severity="error">{erro}</Alert>}

        {blockedByDev && (
          <Alert severity="warning">
            Conta Dev: somente outro Dev altera este acesso.
          </Alert>
        )}

        {targetIsDev && !blockedByDev && (
          <Alert severity="info">
            Perfil Dev: atravessa todas as igrejas. Os vínculos abaixo não mudam
            o acesso dele.
          </Alert>
        )}

        {isSuperAdmin && !targetIsDev && (
          <Box
            component="label"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              cursor: 'pointer',
              borderRadius: 3,
              border: '1px solid',
              borderColor: superAdmin ? alpha(laranja, 0.55) : 'border',
              backgroundColor: superAdmin
                ? alpha(laranja, 0.07)
                : 'transparent',
              transition: 'background-color .2s, border-color .2s',
            }}
          >
            <Box
              aria-hidden
              sx={{
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                width: 36,
                height: 36,
                borderRadius: '10px',
                color: laranja,
                backgroundColor: alpha(laranja, 0.12),
                '& svg': { fontSize: 20 },
              }}
            >
              <Public />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                Super admin
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                Atravessa todas as igrejas; não fica preso a nenhuma.
              </Typography>
            </Box>
            <Switch
              checked={superAdmin}
              onChange={(evento) => setSuperAdmin(evento.target.checked)}
            />
          </Box>
        )}

        {!superAdmin && (
          <Stack component="section" gap={1}>
            <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
              Vínculos
            </Typography>

            {!vinculos.length && (
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                Sem vínculo: a pessoa é usuário comum e não entra no painel.
              </Typography>
            )}

            {vinculos.map((vinculo) => (
              <Stack
                key={vinculo.churchId}
                direction="row"
                alignItems="center"
                gap={1}
                sx={{
                  py: 1,
                  pl: 1.5,
                  pr: 0.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: '10px',
                }}
              >
                <ChurchOutlined sx={{ fontSize: 20, color: 'primary.main' }} />
                <Typography
                  noWrap
                  title={vinculo.churchName}
                  sx={{ flex: 1, fontSize: 14, fontWeight: 500 }}
                >
                  {vinculo.churchName}
                </Typography>
                <TextField
                  select
                  size="small"
                  value={vinculo.role}
                  disabled={blockedByDev}
                  onChange={(evento) =>
                    trocarPerfil(vinculo.churchId, Number(evento.target.value))
                  }
                  inputProps={{
                    'aria-label': `Perfil em ${vinculo.churchName}`,
                  }}
                  sx={{ width: 136 }}
                >
                  {opcoesDePerfil}
                </TextField>
                <Tooltip title="Remover vínculo">
                  <span>
                    <IconButton
                      color="error"
                      disabled={blockedByDev}
                      aria-label={`Remover vínculo com ${vinculo.churchName}`}
                      onClick={() => remover(vinculo.churchId)}
                      sx={{
                        width: { xs: 44, lg: 36 },
                        height: { xs: 44, lg: 36 },
                      }}
                    >
                      <DeleteOutline sx={{ fontSize: 20 }} />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            ))}

            {/* uma igreja só entra uma vez: um perfil por igreja */}
            {igrejasLivres.length > 0 ? (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  gap: 1,
                  p: 1.5,
                  borderRadius: '10px',
                  backgroundColor: alpha(theme.palette.primary.main, 0.08),
                }}
              >
                <TextField
                  select
                  size="small"
                  label="Igreja"
                  value={novaIgreja}
                  disabled={blockedByDev}
                  onChange={(evento) => setNovaIgreja(evento.target.value)}
                  SelectProps={{ displayEmpty: true }}
                  sx={{ flex: '1 1 140px' }}
                >
                  <MenuItem value="">Escolha</MenuItem>
                  {igrejasLivres.map((igreja) => (
                    <MenuItem key={igreja.id} value={igreja.id}>
                      {igreja.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  size="small"
                  label="Perfil"
                  value={novoPerfil}
                  disabled={blockedByDev}
                  onChange={(evento) =>
                    setNovoPerfil(Number(evento.target.value))
                  }
                  sx={{ flex: { xs: '1 1 120px', sm: '0 0 136px' } }}
                >
                  {opcoesDePerfil}
                </TextField>
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={adicionar}
                  disabled={blockedByDev}
                  sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                  Adicionar
                </Button>
                {novaIgreja && (
                  <Typography
                    sx={{
                      width: '100%',
                      fontSize: 13,
                      color: 'text.secondary',
                    }}
                  >
                    Este vínculo entra ao clicar em Adicionar — e também se você
                    salvar direto.
                  </Typography>
                )}
              </Box>
            ) : (
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                {igrejasDisponiveis.length
                  ? 'Todas as igrejas que você administra já estão na lista.'
                  : 'Você não administra nenhuma igreja para conceder permissão.'}
              </Typography>
            )}
          </Stack>
        )}
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalEditRole };
