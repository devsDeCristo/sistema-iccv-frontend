import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';

import { CartaoDeEscolha } from '../../../../components/cartaoDeEscolha';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import {
  CHAVE_DO_MODULO,
  corDoModulo,
  ICONE_DO_MODULO,
} from '../../../../constants/identidadeDosModulos';
import { MODULOS, ModuloDaIgreja } from '../../../../constants/modulos';
import { Plano, useSalvarPlano } from '../api';
import { formatCurrency } from '../../../../utils';

interface Props {
  open: boolean;
  /** null: plano novo */
  plano: Plano | null;
  onClose: () => void;
}

/**
 * Criar ou editar um plano: o nome, uma descrição curta e os módulos que ele
 * libera. Mudar os módulos vale na hora para as igrejas do plano.
 *
 * Os limites que vierem depois (quantidade de eventos e etc.) entram aqui,
 * abaixo dos módulos.
 */
function ModalPlano({ open, plano, onClose }: Props) {
  const theme = useTheme();
  const salvar = useSalvarPlano();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  // em centavos, como o valor do dízimo: digita só números
  const [centavos, setCentavos] = useState(0);
  // gratuito é escolha explícita: o valor zero não fica por esquecimento
  const [gratuito, setGratuito] = useState(false);
  const [erroDoValor, setErroDoValor] = useState('');
  const [modulos, setModulos] = useState<ModuloDaIgreja[]>([]);
  const [erroDoNome, setErroDoNome] = useState('');

  useEffect(() => {
    if (!open) return;
    setNome(plano?.name ?? '');
    setDescricao(plano?.description ?? '');
    setCentavos(Math.round((plano?.price ?? 0) * 100));
    // plano já salvo com valor zero é o gratuito; plano novo começa pago
    setGratuito(!!plano && !plano.price);
    setErroDoValor('');
    setModulos(plano?.modules ?? []);
    setErroDoNome('');
  }, [open, plano]);

  const alternar = (modulo: ModuloDaIgreja) =>
    setModulos((atuais) =>
      atuais.includes(modulo)
        ? atuais.filter((m) => m !== modulo)
        : [...atuais, modulo]
    );

  const enviar = () => {
    if (nome.trim().length < 2) {
      setErroDoNome('Dê um nome ao plano');
      return;
    }
    if (!gratuito && !centavos) {
      setErroDoValor('Informe o valor, ou marque o plano como gratuito');
      return;
    }
    salvar.mutate(
      {
        id: plano?.id,
        name: nome.trim(),
        description: descricao.trim() || null,
        price: gratuito ? 0 : centavos / 100,
        // na ordem do menu, e não na ordem em que foram marcados
        modules: MODULOS.map((m) => m.value).filter((m) => modulos.includes(m)),
      },
      { onSuccess: onClose }
    );
  };

  const emUso = plano?._count.churches ?? 0;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      disableClose={salvar.isLoading}
      maxWidth="sm"
      fullWidth
      title={plano ? 'Editar plano' : 'Novo plano'}
      actions={
        <>
          <Button size="large" onClick={onClose} disabled={salvar.isLoading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            size="large"
            onClick={enviar}
            disabled={salvar.isLoading}
          >
            {salvar.isLoading ? 'Salvando…' : plano ? 'Salvar' : 'Criar'}
          </Button>
        </>
      }
    >
      <Stack spacing={2.5}>
        <TextField
          autoFocus
          label="Nome"
          placeholder="Ex.: Completo, Básico"
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setErroDoNome('');
          }}
          error={!!erroDoNome}
          helperText={erroDoNome}
          inputProps={{ maxLength: 60 }}
        />
        <Stack direction="row" gap={2} alignItems="flex-start">
          <TextField
            label="Valor mensal"
            sx={{ flex: 1 }}
            disabled={gratuito}
            value={gratuito ? 'Grátis' : formatCurrency(centavos / 100)}
            onChange={(e) => {
              setCentavos(
                Number(e.target.value.replace(/\D/g, '').slice(0, 10)) || 0
              );
              setErroDoValor('');
            }}
            inputProps={{ inputMode: 'numeric' }}
            error={!!erroDoValor}
            helperText={
              erroDoValor ||
              (gratuito
                ? 'A igreja não paga nada por este plano'
                : 'Quanto a igreja paga por mês neste plano')
            }
          />
          <FormControlLabel
            // na altura do campo, e não do rótulo em cima dele
            sx={{ mr: 0, mt: 3, minHeight: { xs: 44, lg: 40 }, flexShrink: 0 }}
            control={
              <Switch
                checked={gratuito}
                onChange={(e) => {
                  setGratuito(e.target.checked);
                  setErroDoValor('');
                }}
              />
            }
            label="Gratuito"
          />
        </Stack>
        <TextField
          label="Descrição (opcional)"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          multiline
          minRows={2}
          inputProps={{ maxLength: 300 }}
        />

        <Box>
          <Typography fontWeight={600} fontSize={14}>
            Módulos que o plano libera
          </Typography>
          <Typography
            sx={{ fontSize: 13, lineHeight: 1.4, color: 'text.secondary' }}
          >
            {emUso
              ? `Vale na hora para ${emUso} ${
                  emUso === 1 ? 'igreja' : 'igrejas'
                } deste plano. O que sai do plano some do painel delas; nada é apagado.`
              : 'O que não estiver marcado some do painel das igrejas do plano.'}
          </Typography>
          <Stack
            role="group"
            aria-label="Módulos que o plano libera"
            spacing={0.5}
            sx={{ mt: 1 }}
          >
            {MODULOS.map((modulo) => {
              const chave = CHAVE_DO_MODULO[modulo.value];
              const Icone = ICONE_DO_MODULO[chave];
              const marcado = modulos.includes(modulo.value);
              return (
                <CartaoDeEscolha
                  key={modulo.value}
                  varias
                  marcado={marcado}
                  onEscolher={() => alternar(modulo.value)}
                  cor={corDoModulo(theme, chave)}
                  figura={
                    <Icone
                      umaCor={!marcado}
                      sx={{
                        fontSize: 28,
                        color: 'text.secondary',
                        opacity: marcado ? 1 : 0.6,
                        transition: 'transform .3s cubic-bezier(.3,1.7,.5,1)',
                        transform: marcado ? 'none' : 'scale(.9)',
                      }}
                    />
                  }
                  titulo={modulo.label}
                  apoio={modulo.ajuda}
                />
              );
            })}
          </Stack>
        </Box>
      </Stack>
    </ResponsiveModal>
  );
}

export { ModalPlano };
