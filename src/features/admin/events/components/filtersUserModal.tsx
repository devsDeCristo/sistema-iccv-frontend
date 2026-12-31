import { useEffect, useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { FiltroEmBotoes } from '../../../../components/filtroEmBotoes';
import { ResponsiveModal } from '../../../../components/responsiveModal';
import { filterUsers } from '../types';
import { User } from '../../../../types/user';
import {
  FILTROS_VAZIOS,
  diaLocal,
  fazAniversarioNoEvento,
  filtrarInscritos,
} from '../utils/filtroDeInscritos';
import { LinhaComChave } from './cadastro/pecas';
import { ChipsDeMarcar } from './painel/chipsDeMarcar';
import { emVariasLinhas } from './painel/estilos';
import { Parte } from './painel/pecasDoPainel';

interface FilterModalProps {
  open: boolean;
  onClose: () => void;
  onApply: (filters: filterUsers) => void;
  /** os filtros de pé: o modal abre com eles */
  filtros: filterUsers;
  /** os inscritos do evento: deles saem as cidades, os bairros e as contagens */
  inscritos: User[];
  /** as datas do evento: dão a idade e quem faz aniversário nele */
  evento?: { startDate?: string | Date; endDate?: string | Date } | null;
}

/**
 * Os valores de um campo entre os inscritos, com quantos há em cada um, do
 * mais comum para o menos. Grafias diferentes do mesmo nome ("rio verde",
 * "Rio Verde ") contam juntas, com a grafia mais usada.
 */
function valoresComContagem(textos: (string | undefined | null)[]) {
  const grupos = new Map<string, Map<string, number>>();
  for (const texto of textos) {
    const limpo = texto?.trim();
    if (!limpo) continue;
    const chave = limpo.normalize('NFC').toLowerCase();
    const grafias = grupos.get(chave) ?? new Map<string, number>();
    grafias.set(limpo, (grafias.get(limpo) ?? 0) + 1);
    grupos.set(chave, grafias);
  }
  return [...grupos.values()]
    .map((grafias) => {
      const [nome] = [...grafias.entries()].sort((a, b) => b[1] - a[1])[0];
      const total = [...grafias.values()].reduce((a, b) => a + b, 0);
      return { nome, total };
    })
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
}

const mesmoTexto = (a?: string | null, b?: string | null) =>
  (a ?? '').trim().normalize('NFC').toLowerCase() ===
  (b ?? '').trim().normalize('NFC').toLowerCase();

const numeroOuNulo = (texto: string) => {
  const n = parseInt(texto, 10);
  return Number.isNaN(n) ? null : Math.max(0, n);
};

/**
 * O filtro dos inscritos: aniversariantes do evento, idade, liberação de
 * menor, saúde e localidade (cidade e bairro escolhidos entre os que existem
 * nos inscritos, com a contagem). A regra de cada um mora em
 * `utils/filtroDeInscritos.ts`.
 */
function FilterModal({
  open,
  onClose,
  onApply,
  filtros,
  inscritos,
  evento,
}: FilterModalProps) {
  const [filters, setFilters] = useState<filterUsers>(filtros);

  // abre com o que está aplicado, e não com o rascunho que foi cancelado
  useEffect(() => {
    if (open) setFilters(filtros);
  }, [open]);

  const mudar = (parte: Partial<filterUsers>) =>
    setFilters((atual) => ({ ...atual, ...parte }));

  const aniversariantes = useMemo(
    () =>
      inscritos.filter((u) =>
        fazAniversarioNoEvento(u.birthday, evento?.startDate, evento?.endDate)
      ).length,
    [inscritos, evento]
  );
  const cidades = useMemo(
    () => valoresComContagem(inscritos.map((u) => u.city)),
    [inscritos]
  );
  const bairros = useMemo(
    () =>
      valoresComContagem(
        inscritos
          .filter((u) => !filters.city || mesmoTexto(u.city, filters.city))
          .map((u) => u.neighborhood)
      ),
    [inscritos, filters.city]
  );

  const contagem = (lista: { nome: string; total: number }[], nome: string) =>
    lista.find((item) => mesmoTexto(item.nome, nome))?.total;

  // "05/09": a data do evento é meia-noite UTC, e lida direto cairia no dia
  // anterior
  const diaEMes = (data?: string | Date) =>
    diaLocal(data)?.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    }) ?? '';
  const [inicio, fim] = [diaEMes(evento?.startDate), diaEMes(evento?.endDate)];

  const campoDeIdade = (
    rotulo: string,
    valor: number | null,
    aoMudar: (n: number | null) => void
  ) => (
    <TextField
      label={rotulo}
      type="number"
      fullWidth
      value={valor ?? ''}
      inputProps={{ min: 0, max: 120 }}
      InputProps={{
        endAdornment: <InputAdornment position="end">anos</InputAdornment>,
      }}
      onChange={(e) => aoMudar(numeroOuNulo(e.target.value))}
    />
  );

  const campoDeLugar = (
    rotulo: string,
    lista: { nome: string; total: number }[],
    valor: string,
    aoMudar: (nome: string) => void
  ) => (
    <Autocomplete
      fullWidth
      options={lista.map(({ nome }) => nome)}
      value={valor || null}
      onChange={(_, nome) => aoMudar(nome ?? '')}
      renderOption={(props, nome) => (
        <li {...props} key={nome}>
          <Box sx={{ flex: 1 }}>{nome}</Box>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {contagem(lista, nome)}
          </Typography>
        </li>
      )}
      noOptionsText="Nada com esse nome"
      renderInput={(params) => <TextField {...params} label={rotulo} />}
    />
  );
  const apoio = { mt: 0.75, fontSize: 13, color: 'text.secondary' } as const;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      title="Filtrar inscritos"
      actions={
        <>
          <Button size="large" onClick={() => setFilters(FILTROS_VAZIOS)}>
            Limpar
          </Button>
          <Button
            size="large"
            variant="contained"
            onClick={() => {
              onApply(filters);
              onClose();
            }}
          >
            Mostrar {filtrarInscritos(inscritos, filters, evento).length}
          </Button>
        </>
      }
    >
      <Stack gap={2}>
        <LinhaComChave
          titulo="Só quem faz aniversário no evento"
          apoio={`${
            inicio === fim ? `No dia ${inicio}` : `Entre ${inicio} e ${fim}`
          }, ${
            aniversariantes === 1
              ? '1 inscrito'
              : `${aniversariantes} inscritos`
          }`}
          ligado={filters.aniversariantes}
          onMudar={(ligado) => mudar({ aniversariantes: ligado })}
        />

        <Parte titulo="Idade no primeiro dia do evento">
          <Stack direction="row" gap={1.5} sx={{ pt: 1 }}>
            {campoDeIdade('De', filters.idadeMin, (n) =>
              mudar({ idadeMin: n })
            )}
            {campoDeIdade('Até', filters.idadeMax, (n) =>
              mudar({ idadeMax: n })
            )}
          </Stack>
        </Parte>

        <Parte titulo="Liberação">
          <FiltroEmBotoes
            rotulo="Liberação"
            valor={filters.liberacao}
            onChange={(liberacao) => mudar({ liberacao })}
            opcoes={[
              { valor: '', rotulo: 'Todos' },
              { valor: 'NOT_REQUIRED', rotulo: 'Maiores de idade' },
              { valor: 'PENDING', rotulo: 'Menores aguardando' },
              { valor: 'APPROVED', rotulo: 'Menores autorizados' },
              { valor: 'REJECTED', rotulo: 'Menores recusados' },
            ]}
            sx={emVariasLinhas}
          />
        </Parte>

        <Parte titulo="Saúde">
          <ChipsDeMarcar
            rotulo="Saúde"
            opcoes={[
              { valor: 'hipertenso', rotulo: 'Hipertensos' },
              { valor: 'diabetico', rotulo: 'Diabéticos' },
            ]}
            marcados={filters.saude}
            onChange={(saude) =>
              mudar({ saude: saude as filterUsers['saude'] })
            }
          />
          <Typography sx={apoio}>
            Só aparece quem informou: o dado de saúde depende do consentimento
            de cada um.
          </Typography>
        </Parte>

        <Parte titulo="Onde mora">
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} sx={{ pt: 1 }}>
            {/* trocar a cidade solta o bairro, que era da outra */}
            {campoDeLugar('Cidade', cidades, filters.city, (city) =>
              mudar({ city, neighborhood: '' })
            )}
            {campoDeLugar(
              filters.city ? `Bairro em ${filters.city}` : 'Bairro',
              bairros,
              filters.neighborhood,
              (neighborhood) => mudar({ neighborhood })
            )}
          </Stack>
        </Parte>
      </Stack>
    </ResponsiveModal>
  );
}

export default FilterModal;
