import { FormEvent, ReactNode, useState } from 'react';
import { Box, Button, keyframes, Stack, Typography } from '@mui/material';
import { Marca } from '../../../components/marca';
import { ResponsiveModal } from '../../../components/responsiveModal';
import { CampoDeSenha } from './campoDeSenha';

const carimba = keyframes({ from: { scale: '1.7', opacity: 0 } });

const linha = (rotulo: string, valor: ReactNode) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: '44px minmax(0, 1fr)',
      gap: 1,
      alignItems: 'baseline',
    }}
  >
    <Box component="dt" sx={{ fontSize: 13, color: '#6B4650' }}>
      {rotulo}
    </Box>
    <Box
      component="dd"
      sx={{
        m: 0,
        fontWeight: 600,
        overflowWrap: 'anywhere',
        borderBottom: '1px solid rgba(43, 18, 25, .24)',
        '& s': { fontWeight: 400, color: '#6B4650' },
      }}
    >
      {valor}
    </Box>
  </Box>
);

/** O envelope: de que endereço para qual */
function Envelope({ de, para }: { de: string; para: string }) {
  return (
    <Box
      sx={{
        position: 'relative',
        p: { xs: '16px 12px 12px', sm: '20px 20px 16px' },
        fontSize: 14,
        color: '#2B1219',
        border: '8px solid transparent',
        borderRadius: '10px',
        background:
          'linear-gradient(#FBF4EC, #FBF4EC) padding-box, repeating-linear-gradient(135deg, #8A3348 0 12px, #FBF4EC 12px 20px, #C98A1B 20px 32px, #FBF4EC 32px 40px) border-box',
        boxShadow: '0 10px 24px -12px rgba(50, 14, 26, .5)',
      }}
    >
      {/* o selo */}
      <Box
        sx={{
          position: 'absolute',
          right: 12,
          top: 12,
          display: 'grid',
          placeItems: 'center',
          width: 52,
          height: 60,
          backgroundColor: '#fff',
          outline: '3px dotted #FBF4EC',
          outlineOffset: '-2px',
          boxShadow: '0 1px 4px rgba(50, 14, 26, .4)',
        }}
      >
        <Marca soCoroa altura={28} />
      </Box>
      <Box
        component="svg"
        aria-hidden
        viewBox="0 0 120 44"
        sx={{
          position: 'absolute',
          right: 68,
          top: 42,
          width: 82,
          height: 30,
          fill: 'none',
          stroke: 'rgba(43, 18, 25, .42)',
          strokeWidth: 1.5,
          rotate: '-8deg',
          pointerEvents: 'none',
          animation: `${carimba} .4s .45s cubic-bezier(.3,1.5,.5,1) backwards`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <circle cx="22" cy="22" r="18" />
        <circle cx="22" cy="22" r="13" />
        <path d="M42 12c12-6 22 6 34 0s22 6 34 0M42 22c12-6 22 6 34 0s22 6 34 0M42 32c12-6 22 6 34 0s22 6 34 0" />
      </Box>
      <Stack
        component="dl"
        gap={1}
        sx={{ m: 0, pt: { xs: 8, sm: 0 }, pr: { sm: 9.5 } }}
      >
        {linha('Sai', <s>{de}</s>)}
        {linha('Entra', para)}
      </Stack>
    </Box>
  );
}

interface JanelaDoEmailProps {
  de: string;
  para: string;
  salvando: boolean;
  /** A resposta do servidor à última tentativa */
  erro?: string;
  onMudarSenha: () => void;
  onConfirmar: (senha: string) => void;
  onFechar: () => void;
}

/** Trocar o e-mail pede a senha atual: é por ele que a conta se recupera */
function JanelaDoEmail({
  de,
  para,
  salvando,
  erro,
  onMudarSenha,
  onConfirmar,
  onFechar,
}: JanelaDoEmailProps) {
  const [senha, setSenha] = useState('');

  return (
    <ResponsiveModal
      open
      onClose={onFechar}
      disableClose={salvando}
      maxWidth="xs"
      title="Confirme a sua senha"
      actions={
        <>
          <Button onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="troca-de-email"
            variant="contained"
            disabled={!senha || salvando}
          >
            {salvando ? 'Confirmando…' : 'Confirmar'}
          </Button>
        </>
      }
    >
      <Stack
        component="form"
        id="troca-de-email"
        noValidate
        gap={2}
        onSubmit={(evento: FormEvent) => {
          evento.preventDefault();
          if (senha && !salvando) onConfirmar(senha);
        }}
      >
        <Envelope de={de} para={para} />
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          O e-mail é por onde chega a redefinição de senha. Para trocá-lo,
          confirme a sua senha atual.
        </Typography>
        <CampoDeSenha
          autoFocus
          label="Senha atual"
          autoComplete="current-password"
          value={senha}
          onChange={(valor) => {
            setSenha(valor);
            onMudarSenha();
          }}
          erro={erro}
        />
      </Stack>
    </ResponsiveModal>
  );
}

export { JanelaDoEmail };
