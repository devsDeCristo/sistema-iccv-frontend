import { ReactNode } from 'react';
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import { UserAvatar } from '../../../../components/userAvatar';
import { formatDateTime, tempoRelativo } from '../../../../utils';
import { LogPerson } from '../api/getLogs';

export const Quando = ({ em }: { em: string }) => (
  <Box
    sx={{
      fontSize: 12,
      lineHeight: 1.4,
      whiteSpace: 'nowrap',
      color: 'text.secondary',
      fontVariantNumeric: 'tabular-nums',
    }}
  >
    <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'text.primary' }}>
      {formatDateTime(em)}
    </Typography>
    {tempoRelativo(em)}
  </Box>
);

/** O rosto de quem não está no cadastro */
export const SemRosto = ({ tamanho = 34 }: { tamanho?: number }) => (
  <Box
    aria-hidden
    sx={{
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      width: tamanho,
      height: tamanho,
      border: '1.5px dashed',
      borderColor: 'border',
      borderRadius: '50%',
      fontWeight: 600,
      color: 'text.secondary',
    }}
  >
    ?
  </Box>
);

/**
 * Foto e nome, que abrem a janela da pessoa. Sem `onAbrir` (o super admin, que
 * não vê sessões) ou sem pessoa, só mostra.
 */
export function PessoaDoRegistro({
  pessoa,
  nome = pessoa?.name ?? '',
  onAbrir,
  children,
}: {
  pessoa: LogPerson | null;
  /** Quando não há pessoa: "Sistema", "Documento não encontrado" */
  nome?: string;
  onAbrir?: (pessoa: LogPerson) => void;
  children?: ReactNode;
}) {
  const conteudo = (
    <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
      {pessoa || nome === 'Sistema' ? (
        <UserAvatar
          name={nome}
          photoUrl={pessoa?.photoUrl}
          disablePreview={!!onAbrir}
          sx={{ flexShrink: 0, width: 34, height: 34, fontSize: 12 }}
        />
      ) : (
        <SemRosto />
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>
          {nome}
        </Typography>
        {children}
      </Box>
    </Stack>
  );

  if (!onAbrir || !pessoa) return conteudo;

  return (
    <ButtonBase
      onClick={(evento) => {
        // o clique é da pessoa: sem isto a linha também abre o detalhe dela
        evento.stopPropagation();
        onAbrir(pessoa);
      }}
      title="Ver sessões e linha do tempo"
      sx={{
        justifyContent: 'flex-start',
        minWidth: 0,
        maxWidth: 'calc(100% + 8px)',
        minHeight: { xs: 44, lg: 40 },
        ml: -0.5,
        px: 0.5,
        borderRadius: 2.5,
        textAlign: 'left',
        '&:hover': { backgroundColor: 'background.hover' },
      }}
    >
      {conteudo}
    </ButtonBase>
  );
}
