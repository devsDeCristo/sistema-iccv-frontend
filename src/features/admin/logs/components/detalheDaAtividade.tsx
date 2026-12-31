import { Alert, Box, keyframes, Typography } from '@mui/material';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatDateTime, tempoRelativo } from '../../../../utils';
import {
  Cabo,
  doCabo,
  Faisca,
  Plugue,
  Tomada,
} from '../../sessoes/components/cabos';
import { MONO } from '../../sessoes/utils';
import { LogAction, LogChange, LogEntry, LogPerson } from '../api/getLogs';
import { caboDaAcao } from '../utils';
import { SemRosto } from './celulas';
import { SeloDaAcao } from './seloDaAcao';

const encaixa = keyframes`
  from { translate: -26px 0 }
`;

const CABEM_JUNTOS = 3;

const Lado = ({
  desenho,
  nome,
  apoio,
}: {
  desenho: React.ReactNode;
  nome: string;
  apoio?: React.ReactNode;
}) => (
  <Box
    sx={{
      display: 'grid',
      justifyItems: 'center',
      minWidth: 0,
      fontSize: 12,
      lineHeight: 1.45,
      textAlign: 'center',
      color: 'text.secondary',
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', height: 56, mb: 1 }}>
      {desenho}
    </Box>
    <Typography
      sx={{
        fontSize: 14,
        fontWeight: 600,
        lineHeight: 1.35,
        overflowWrap: 'anywhere',
        color: 'text.primary',
      }}
    >
      {nome}
    </Typography>
    {apoio}
  </Box>
);

/** Um rosto grande, ou os primeiros encostados quando são vários */
const Rostos = ({ pessoas }: { pessoas: LogPerson[] }) => (
  <>
    {pessoas.slice(0, CABEM_JUNTOS).map(({ id, name, photoUrl }) => (
      <UserAvatar
        key={id}
        name={name}
        photoUrl={photoUrl}
        sx={({ palette }) => {
          const tamanho = pessoas.length > 1 ? 44 : 56;
          return {
            width: tamanho,
            height: tamanho,
            fontSize: pessoas.length > 1 ? 14 : 18,
            boxShadow: `0 0 0 3px ${palette.background.paper}, 0 0 0 5px color-mix(in srgb, var(--cabo) 60%, transparent)`,
            '& + &': { ml: '-14px' },
          };
        }}
      />
    ))}
  </>
);

/** O cabo sai de quem fez e chega em quem recebeu */
function DeQuemParaQuem({ acao }: { acao: LogAction }) {
  const { actorId, actorName, actorPhotoUrl, targets, foraDeSessao } = acao;

  return (
    <Box
      sx={[
        doCabo(caboDaAcao(acao)),
        ({ palette }) => ({
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr) 100px minmax(0, 1fr)',
            sm: 'minmax(0, 1fr) 168px minmax(0, 1fr)',
          },
          p: { xs: '16px 8px 12px', sm: '20px 16px 16px' },
          border: '1px solid color-mix(in srgb, var(--cabo) 34%, transparent)',
          borderRadius: 3.5,
          overflow: 'clip',
          background: `radial-gradient(130% 150% at 50% -20%, color-mix(in srgb, var(--cabo) 30%, ${palette.background.paper}), color-mix(in srgb, var(--cabo) 7%, ${palette.background.paper}) 72%)`,
        }),
      ]}
    >
      <Lado
        desenho={
          foraDeSessao ? (
            <SemRosto tamanho={56} />
          ) : (
            <Rostos
              pessoas={[
                {
                  id: actorId ?? 'sistema',
                  name: actorName,
                  photoUrl: actorPhotoUrl,
                },
              ]}
            />
          )
        }
        nome={actorName}
        apoio={
          <>
            <span>{formatDateTime(acao.createdAt)}</span>
            <span>{tempoRelativo(acao.createdAt)}</span>
          </>
        }
      />
      <Box
        sx={{
          position: 'relative',
          display: 'grid',
          justifyItems: 'center',
          alignItems: { xs: 'start', sm: 'center' },
          height: 56,
          mx: { xs: -1, sm: -1.75 },
        }}
      >
        <Cabo
          d="M-4 50C30 92 66 8 101 50"
          parado={foraDeSessao}
          sx={{
            position: 'absolute',
            inset: 0,
            width: foraDeSessao ? 'calc(100% - 56px)' : 'calc(100% - 26px)',
            height: '100%',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            right: foraDeSessao ? 22 : -2,
            top: 16,
            display: 'flex',
            alignItems: 'center',
            animation: `${encaixa} .7s .15s cubic-bezier(.3, 1.5, .5, 1) backwards`,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          <Plugue width={44} height={20} />
          {foraDeSessao && <Faisca style={{ marginRight: -24 }} />}
        </Box>
        <SeloDaAcao
          acao={acao}
          sx={{ mr: { sm: 2.25 }, mt: { xs: '-10px', sm: 0 } }}
        />
      </Box>
      <Lado
        desenho={
          targets.length ? (
            <Rostos pessoas={targets} />
          ) : (
            <Tomada width={42} height={56} />
          )
        }
        nome={
          targets.length === 0
            ? acao.modelLabel
            : targets.length === 1
              ? targets[0].name
              : `${targets.length} pessoas`
        }
        apoio={!targets.length && 'sem pessoa envolvida'}
      />
    </Box>
  );
}

/** O valor antigo de um lado do plugue, o novo do outro. Vazio não aparece */
function Mudanca({ change }: { change: LogChange }) {
  const criou = change.before === '—';
  const removeu = change.after === '—';
  const valor = {
    minWidth: 0,
    px: 1.5,
    py: 0.75,
    borderRadius: 2,
    fontSize: 14,
    lineHeight: 1.4,
    overflowWrap: 'anywhere',
  } as const;

  return (
    <div>
      <Typography sx={{ mb: 0.5, fontSize: 12, color: 'text.secondary' }}>
        {change.label}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {(!criou || removeu) && (
          <Box
            component="s"
            sx={({ palette }) => ({
              ...valor,
              color: 'text.secondary',
              backgroundColor: removeu
                ? `color-mix(in srgb, ${palette.error.main} 11%, transparent)`
                : 'background.hover',
            })}
          >
            {change.before}
          </Box>
        )}
        {!criou && !removeu && <Plugue style={{ flexShrink: 0 }} />}
        {!removeu && (
          <Box
            component="strong"
            sx={({ palette }) => ({
              ...valor,
              fontWeight: 600,
              backgroundColor: `color-mix(in srgb, ${palette.success.main} 14%, transparent)`,
            })}
          >
            {change.after}
          </Box>
        )}
      </Box>
    </div>
  );
}

const quadro = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: 1.5,
  p: '12px 16px 16px',
  border: 1,
  borderColor: 'divider',
  borderRadius: 3,
};

/** Uma tabela que a ação tocou, e o que mudou nela */
const Escrita = ({ escrita }: { escrita: LogEntry }) => (
  <Box component="section" sx={[quadro, doCabo(caboDaAcao(escrita))]}>
    <Typography
      component="h3"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        fontSize: 14,
        fontWeight: 600,
      }}
    >
      <SeloDaAcao acao={escrita} />
      {escrita.modelLabel}
    </Typography>
    {escrita.changes.length === 0 && (
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        Sem campos para mostrar
      </Typography>
    )}
    {escrita.changes.map((change) => (
      <Mudanca key={change.field} change={change} />
    ))}
  </Box>
);

/**
 * Uma ação com o antes e o depois de cada escrita. Abre pela linha do Registro
 * de Atividades e pela linha do tempo do controle de acesso.
 */
export function DetalheDaAtividade({
  detalhe,
  onClose,
}: {
  detalhe: LogAction | null | undefined;
  onClose: () => void;
}) {
  if (!detalhe) return null;

  return (
    <ResponsiveModal
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      title={
        detalhe.operationLabel ??
        `${detalhe.actionLabel} · ${detalhe.modelLabel}`
      }
      subtitulo={
        <>
          {detalhe.entriesCount > 1 &&
            `${detalhe.entriesCount} escritas em ${detalhe.tablesCount} ${
              detalhe.tablesCount === 1 ? 'tabela' : 'tabelas'
            }`}
          {/* a rota crua: é por ela que o dev acha o controller da ação */}
          {detalhe.operation && (
            <Box
              component="code"
              sx={{
                display: 'block',
                fontFamily: MONO,
                fontSize: 12,
                overflowWrap: 'anywhere',
              }}
            >
              {detalhe.operation}
            </Box>
          )}
        </>
      }
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 1.5,
        }}
      >
        {detalhe.foraDeSessao && (
          <Alert severity="error">
            <strong>Alteração fora de sessão.</strong> Ninguém estava logado e a
            rota não é um fluxo público (cadastro, login, esqueci a senha): é
            uma rota sem proteção sendo usada de fora, ou um erro. Veja a rota
            acima.
          </Alert>
        )}
        <DeQuemParaQuem acao={detalhe} />
        {detalhe.targets.length > 1 && (
          <Box component="section" sx={quadro}>
            <Typography component="h3" sx={{ fontSize: 14, fontWeight: 600 }}>
              Quem recebeu a ação
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
              {detalhe.targets.map(({ id, name, photoUrl }) => (
                <Box
                  key={id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    fontSize: 14,
                  }}
                >
                  <UserAvatar
                    name={name}
                    photoUrl={photoUrl}
                    disablePreview
                    sx={{ width: 28, height: 28, fontSize: 12 }}
                  />
                  {name}
                </Box>
              ))}
            </Box>
          </Box>
        )}
        {detalhe.entries.map((escrita) => (
          <Escrita key={escrita.id} escrita={escrita} />
        ))}
      </Box>
    </ResponsiveModal>
  );
}
