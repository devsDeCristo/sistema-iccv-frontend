import { useMemo, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  MenuItem,
  Paper,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ArrowBack,
  ChevronLeft,
  ChevronRight,
  ContentCopy,
  EmailOutlined,
  WhatsApp,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

import { superficieSx } from '../../../components/listPageStyles';
import { UserAvatar } from '../../../components/userAvatar';
import { baixarCurriculo, useAcompanharCandidatura } from '../api';
import { dataEHora, respostaDoTipo } from '../candidaturas';
import {
  ETAPAS,
  etapaDe,
  linkDoWhatsApp,
  respostaEmTexto,
} from '../formulario';
import {
  EtapaDaCandidatura,
  Interessado,
  OportunidadeDaIgreja,
} from '../types';
import { Respostas } from './respostas';
import { VisualizadorDeCurriculo } from './visualizadorDeCurriculo';

/** O detalhe de um candidato: contato, acompanhamento e respostas */
export function DetalheDoCandidato({
  vaga,
  caminho,
  candidato,
  anterior,
  proximo,
  onVoltar,
}: {
  vaga: OportunidadeDaIgreja;
  caminho: string;
  candidato: Interessado;
  anterior?: () => void;
  proximo?: () => void;
  onVoltar?: () => void;
}) {
  const theme = useTheme();
  const acompanhar = useAcompanharCandidatura();
  const [nota, setNota] = useState(candidato.note ?? '');
  const [vendo, setVendo] = useState(false);
  const whatsapp = linkDoWhatsApp(candidato.user.cellphone);
  const { user } = candidato;

  // a ordem do formulário da vaga; o que foi respondido em campo já removido
  // vem no fim, com o rótulo de quando respondeu
  const respostas = useMemo(() => {
    const ordem = vaga.formulario.campos.map((c) => c.id);
    return Object.entries(candidato.respostas)
      .sort(
        ([a], [b]) =>
          (ordem.indexOf(a) + 1 || 999) - (ordem.indexOf(b) + 1 || 999)
      )
      .map(([, r]) => r);
  }, [vaga.formulario.campos, candidato.respostas]);

  const copiar = async () => {
    const texto = [user.fullName, user.cellphone, user.email]
      .filter(Boolean)
      .join(' · ');
    try {
      await navigator.clipboard.writeText(texto);
      toast.success('Contato copiado');
    } catch {
      toast.error('Não foi possível copiar');
    }
  };

  const baixar = () =>
    baixarCurriculo(
      caminho,
      user.id,
      respostaEmTexto(respostaDoTipo(candidato, 'CURRICULO')!)
    ).catch(() => toast.error('Não foi possível baixar o currículo'));

  const corDaEtapa = etapaDe(candidato.stage).cor(theme);

  return (
    <Paper
      component="section"
      aria-label={user.fullName}
      sx={{
        ...superficieSx,
        display: 'grid',
        gap: 2,
        minWidth: 0,
        px: { xs: 2, sm: 2.5 },
        py: 2,
      }}
    >
      {onVoltar && (
        <ButtonBase
          onClick={onVoltar}
          sx={{
            justifySelf: 'start',
            gap: 0.5,
            minHeight: 44,
            my: -1,
            borderRadius: 1.5,
            fontSize: 13,
            fontWeight: 600,
            color: 'primary.main',
            '& svg': { fontSize: 16 },
          }}
        >
          <ArrowBack />
          Todos os candidatos
        </ButtonBase>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <UserAvatar
          name={user.fullName}
          photoUrl={user.profilePhotoUrl ?? undefined}
          sx={{ width: 48, height: 48, fontSize: 16 }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3 }}
          >
            {user.fullName}
          </Typography>
          <Typography
            sx={{ fontSize: 14, lineHeight: 1.4, overflowWrap: 'anywhere' }}
          >
            {[user.email, user.cellphone].filter(Boolean).join(' · ')}
          </Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            Candidatou-se em {dataEHora(candidato.createdAt)}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          '& .MuiButton-root': { flex: { xs: '1 1 auto', sm: 'none' } },
        }}
      >
        {whatsapp && (
          <Button
            variant="outlined"
            color="success"
            startIcon={<WhatsApp />}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </Button>
        )}
        <Button
          variant="outlined"
          startIcon={<EmailOutlined />}
          href={`mailto:${user.email}?subject=${encodeURIComponent(vaga.title)}`}
        >
          E-mail
        </Button>
        <Button variant="outlined" startIcon={<ContentCopy />} onClick={copiar}>
          Copiar contato
        </Button>
      </Box>

      {/* o acompanhamento: interno, o candidato não vê */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: '200px minmax(0, 1fr)',
          },
          alignItems: 'start',
          columnGap: 2,
          rowGap: 1.5,
          px: 2,
          py: 1.5,
          border: `1px solid ${alpha(theme.palette.secondary.main, 0.22)}`,
          borderRadius: 3,
          backgroundColor: alpha(theme.palette.secondary.main, 0.06),
        }}
      >
        <TextField
          select
          label="Etapa"
          value={candidato.stage}
          disabled={acompanhar.isLoading}
          onChange={(e) =>
            acompanhar.mutate({
              caminho,
              userId: user.id,
              etapa: e.target.value as EtapaDaCandidatura,
            })
          }
          sx={{
            '& .MuiSelect-select': { fontWeight: 600, color: corDaEtapa },
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: alpha(corDaEtapa, 0.48),
            },
          }}
        >
          {ETAPAS.map((e) => (
            <MenuItem key={e.valor} value={e.valor}>
              {e.rotulo}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Anotação interna"
          placeholder="Ex.: liguei dia 22, entrevista na sexta"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          inputProps={{ maxLength: 2000 }}
          multiline
          minRows={2}
        />
        <Box
          sx={{
            gridColumn: '1 / -1',
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            Só quem conduz a vaga vê a etapa e a anotação.
          </Typography>
          <Button
            variant="outlined"
            disabled={nota === (candidato.note ?? '') || acompanhar.isLoading}
            onClick={() =>
              acompanhar.mutate({ caminho, userId: user.id, nota })
            }
            sx={{ flex: 'none', ml: 'auto' }}
          >
            Salvar anotação
          </Button>
        </Box>
      </Box>

      {respostas.length ? (
        <Respostas
          respostas={respostas}
          curriculo={{ onVer: () => setVendo(true), onBaixar: baixar }}
        />
      ) : (
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Sem respostas além do contato.
        </Typography>
      )}

      <Box
        component="nav"
        aria-label="Candidatos"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          pt: 1.5,
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Button
          startIcon={<ChevronLeft />}
          disabled={!anterior}
          onClick={anterior}
        >
          Anterior
        </Button>
        <Button
          endIcon={<ChevronRight />}
          disabled={!proximo}
          onClick={proximo}
        >
          Próximo
        </Button>
      </Box>

      <VisualizadorDeCurriculo
        caminho={caminho}
        candidato={vendo ? candidato : null}
        onBaixar={baixar}
        onClose={() => setVendo(false)}
      />
    </Paper>
  );
}
