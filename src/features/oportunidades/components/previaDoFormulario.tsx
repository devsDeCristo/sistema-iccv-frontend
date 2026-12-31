import { alpha, Box, Button, Typography } from '@mui/material';
import { Campo } from '../types';
import { CampoDoFormulario } from './campoDoFormulario';

/**
 * O formulário como o candidato vai ver, ao vivo enquanto o admin edita. É só
 * para olhar: os campos não respondem a clique, teclado nem leitor de tela
 * (`inert`), para quem monta não confundir a prévia com o editor.
 */
export function PreviaDoFormulario({ campos }: { campos: Campo[] }) {
  return (
    <>
      <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600 }}>
        Prévia
      </Typography>
      <Typography sx={{ mt: 0.5, fontSize: 13, color: 'text.secondary' }}>
        Como o candidato vê o formulário. Só para conferir: edite ao lado.
      </Typography>
      <Box
        sx={{
          mt: 1.5,
          p: 2,
          maxHeight: { md: 'calc(100vh - 220px)' },
          overflow: 'hidden auto',
          scrollbarWidth: 'thin',
          border: '2px dashed',
          borderColor: ({ palette }) => alpha(palette.secondary.main, 0.42),
          borderRadius: 3,
          backgroundColor: ({ palette }) => alpha(palette.secondary.main, 0.03),
        }}
      >
        <Box
          {...{ inert: '' }}
          aria-hidden
          sx={{
            display: 'grid',
            gap: 2,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          <Box
            sx={{ pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
          >
            <Typography sx={{ mb: 0.5, fontSize: 14, fontWeight: 600 }}>
              Seus dados
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Nome, e-mail e celular vêm do perfil do candidato.
            </Typography>
          </Box>
          {campos.map((campo) => (
            <CampoDoFormulario
              key={campo.id}
              campo={{
                ...campo,
                rotulo: campo.rotulo.trim() || 'Pergunta sem título',
                opcoes: campo.opcoes?.filter((o) => o.trim()),
              }}
              valor={undefined}
              onChange={() => undefined}
              curriculo={null}
              onCurriculo={() => undefined}
            />
          ))}
          <Button variant="contained" disabled sx={{ justifySelf: 'end' }}>
            Enviar candidatura
          </Button>
        </Box>
      </Box>
    </>
  );
}
