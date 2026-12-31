import { ReactNode, useState } from 'react';
import {
  Alert,
  alpha,
  Autocomplete,
  Box,
  Button,
  Chip,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { ArticleOutlined, WhatsApp } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import CustomChip from '../../../components/customChip';
import { WhatsappTargetGroup } from '../types';
import { ehLinkDeGrupo } from '../utils';

interface CartaoDeDisparadorProps {
  icone: ReactNode;
  titulo: string;
  descricao: string;
  cor: string;
  ligado?: boolean;
  /** À direita: a chave de ligar, ou o selo de que vale sempre */
  lado: ReactNode;
  children?: ReactNode;
}

/** Um disparador: por onde a notícia sai */
function CartaoDeDisparador({
  icone,
  titulo,
  descricao,
  cor,
  ligado = true,
  lado,
  children,
}: CartaoDeDisparadorProps) {
  const { palette } = useTheme();
  const daVez = ligado ? cor : palette.text.secondary;

  return (
    <Stack
      component="section"
      gap={1.5}
      sx={{
        px: { xs: 1.5, sm: 2 },
        pt: 1.5,
        pb: 2,
        borderRadius: 3,
        border: '1px solid',
        borderColor: ligado ? alpha(cor, 0.48) : 'border',
        backgroundColor: ligado ? alpha(cor, 0.05) : 'transparent',
        transition: 'background-color .2s, border-color .2s',
      }}
    >
      <Stack direction="row" alignItems="center" gap={1.5}>
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            width: 36,
            height: 36,
            borderRadius: '10px',
            color: daVez,
            backgroundColor: alpha(daVez, 0.15),
            '& svg': { fontSize: 20 },
          }}
        >
          {icone}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h3" sx={{ fontSize: 14, fontWeight: 600 }}>
            {titulo}
          </Typography>
          <Typography
            sx={{ fontSize: 13, lineHeight: 1.4, color: 'text.secondary' }}
          >
            {descricao}
          </Typography>
        </Box>
        {lado}
      </Stack>
      {children}
    </Stack>
  );
}

interface PassoDisparadoresProps {
  nomeDaIgreja?: string;
  eventos: { id: string; name: string }[];
  /** Vazio = todos os usuários */
  evento: string;
  onEvento: (id: string) => void;
  usaWhatsapp: boolean;
  onUsaWhatsapp: (usa: boolean) => void;
  semIgreja: boolean;
  semNumero: boolean;
  grupos: WhatsappTargetGroup[];
  destinos: WhatsappTargetGroup[];
  onDestinos: (grupos: WhatsappTargetGroup[]) => void;
  links: string[];
  onLinks: (links: string[]) => void;
  onFechar: () => void;
}

/** Passo 2: o mural, que vale sempre, e o WhatsApp */
function PassoDisparadores({
  nomeDaIgreja,
  eventos,
  evento,
  onEvento,
  usaWhatsapp,
  onUsaWhatsapp,
  semIgreja,
  semNumero,
  grupos,
  destinos,
  onDestinos,
  links,
  onLinks,
  onFechar,
}: PassoDisparadoresProps) {
  const { palette } = useTheme();
  const navigate = useNavigate();
  const [linkInvalido, setLinkInvalido] = useState<string | null>(null);

  const trocarLinks = (valor: string[]) => {
    // colar vários de uma vez (um por linha) também vale
    const novos = valor
      .flatMap((item) => item.split(/\s+/))
      .filter(Boolean)
      // `?mode=...` do "copiar link" do WhatsApp: o mesmo grupo
      .map((link) => link.replace(/[?#].*$/, ''));
    const invalido = novos.find((link) => !ehLinkDeGrupo(link)) ?? null;

    setLinkInvalido(invalido);
    if (!invalido) onLinks([...new Set(novos)]);
  };

  return (
    <>
      <CartaoDeDisparador
        icone={<ArticleOutlined />}
        titulo="Sistema"
        descricao="O mural de notícias dos inscritos. Toda notícia publicada aparece nele."
        cor={palette.secondary.main}
        lado={
          <CustomChip
            size="small"
            label="Sempre ligado"
            customColor={palette.chips.success}
          />
        }
      >
        {nomeDaIgreja && (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Sai em nome de{' '}
            <Box
              component="strong"
              sx={{ fontWeight: 600, color: 'text.primary' }}
            >
              {nomeDaIgreja}
            </Box>
            .
          </Typography>
        )}
        <TextField
          select
          label="Quem vê no mural"
          // sem isto o "Todos os usuários" (valor vazio) não aparece
          SelectProps={{ displayEmpty: true }}
          InputLabelProps={{ shrink: true }}
          value={evento}
          onChange={({ target }) => onEvento(target.value)}
          helperText={
            evento
              ? 'Só quem está neste evento vê o anúncio: inscritos e lista de espera.'
              : 'O anúncio aparece para todos os usuários.'
          }
        >
          <MenuItem value="">Todos os usuários</MenuItem>
          {eventos.map(({ id, name }) => (
            <MenuItem key={id} value={id}>
              {name}
            </MenuItem>
          ))}
        </TextField>
      </CartaoDeDisparador>

      <CartaoDeDisparador
        icone={<WhatsApp />}
        titulo="WhatsApp"
        descricao="Envia a notícia nos grupos, pelo número da igreja."
        cor={palette.success.main}
        ligado={usaWhatsapp}
        lado={
          <Switch
            checked={usaWhatsapp}
            onChange={({ target }) => onUsaWhatsapp(target.checked)}
            inputProps={{ 'aria-label': 'Enviar no WhatsApp' }}
          />
        }
      >
        {/* fora do "ligado": quem desligou pode ter feito isso por não ver os
            grupos, e o motivo é outro */}
        {semIgreja && (
          <Alert severity="warning">
            Esta notícia não tem igreja. Escolha a igreja no passo Conteúdo para
            enviar nos grupos.
          </Alert>
        )}
        {semNumero && (
          <Alert
            severity="warning"
            sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
            action={
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                onClick={() => {
                  onFechar();
                  navigate('/configuracoes/disparadores/whatsapp');
                }}
              >
                Configurar
              </Button>
            }
          >
            <strong>Nenhum disparador de WhatsApp conectado.</strong> Sem ele, a
            notícia não sai em grupo nenhum, nem agora, nem nos agendamentos.
            Ela pode ser salva do mesmo jeito.
          </Alert>
        )}

        {usaWhatsapp && (
          <>
            {!semNumero && !grupos.length && (
              <Alert severity="info">
                Nenhum grupo de evento disponível. Preencha o link do grupo no
                evento, ou cole o link de um grupo abaixo.
              </Alert>
            )}
            <Autocomplete
              multiple
              // sem número conectado a escolha não leva a nada; os já marcados
              // continuam à vista, de quando a notícia foi montada
              disabled={semNumero}
              options={grupos}
              value={destinos}
              onChange={(_, valor) => onDestinos(valor)}
              isOptionEqualToValue={(opcao, valor) => opcao.id === valor.id}
              getOptionLabel={(grupo) => grupo.name}
              noOptionsText="Nenhum grupo com esse nome."
              // o mesmo nome de grupo aparece em vários eventos
              groupBy={({ event }) =>
                event.status === 'TEST'
                  ? `${event.name} (em teste)`
                  : event.name
              }
              renderTags={(valor, getTagProps) =>
                valor.map((grupo, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={grupo.id}
                    size="small"
                    label={`${grupo.event.name} / ${grupo.name}`}
                  />
                ))
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Grupos dos eventos"
                  placeholder={
                    destinos.length
                      ? ''
                      : semNumero
                        ? 'Sem número conectado'
                        : 'Nenhum grupo escolhido'
                  }
                  helperText="A lista traz os grupos com link preenchido, de eventos ativos ou em teste. As mensagens saem uma de cada vez, com intervalo entre elas."
                />
              )}
            />
            <Autocomplete
              multiple
              freeSolo
              // ao sair do campo, o link colado vira chip sem precisar do Enter
              autoSelect
              disabled={semNumero}
              options={[] as string[]}
              value={links}
              onChange={(_, valor) => trocarLinks(valor)}
              renderTags={(valor, getTagProps) =>
                valor.map((link, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={link}
                    size="small"
                    label={link.replace(/^https?:\/\//, '')}
                  />
                ))
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Outros grupos (link)"
                  placeholder={
                    links.length ? '' : 'Cole o link do grupo e tecle Enter'
                  }
                  error={!!linkInvalido}
                  helperText={
                    linkInvalido
                      ? `"${linkInvalido}" não é link de grupo do WhatsApp (https://chat.whatsapp.com/...).`
                      : 'Grupos que não são de inscrição de evento: o geral da igreja, de um ministério. O número da igreja precisa estar no grupo.'
                  }
                />
              )}
            />
          </>
        )}
      </CartaoDeDisparador>
    </>
  );
}

export { PassoDisparadores };
