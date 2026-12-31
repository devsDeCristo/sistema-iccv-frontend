import { useState } from 'react';
import {
  alpha,
  Badge,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
  Tooltip,
  useTheme,
} from '@mui/material';
import { FilterAltOutlined } from '@mui/icons-material';

import { CampoDeBusca } from '../../../components/campoDeBusca';
import {
  filtrosExtras,
  FiltrosDeCandidatura,
  SEM_FILTRO,
} from '../candidaturas';
import { DE_ESCOLHA, ETAPAS } from '../formulario';
import { Campo } from '../types';

/**
 * A busca, a etapa e a ordem, à vista; no botão ao lado, o que vem do
 * formulário da vaga: cada pergunta de escolha, a pretensão e o currículo.
 */
export function FiltrosDasCandidaturas({
  campos,
  filtros,
  onChange,
  achadas,
  total,
}: {
  campos: Campo[];
  filtros: FiltrosDeCandidatura;
  onChange: (filtros: FiltrosDeCandidatura) => void;
  achadas: number;
  total: number;
}) {
  const { palette } = useTheme();
  const [abertos, setAbertos] = useState(false);
  const mudar = (parte: Partial<FiltrosDeCandidatura>) =>
    onChange({ ...filtros, ...parte });
  const extras = filtrosExtras(filtros);

  return (
    <Box sx={{ display: 'grid', gap: 1.5, p: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <CampoDeBusca
          valor={filtros.busca}
          onChange={(busca) => mudar({ busca })}
          exemplo="Buscar nome ou e-mail"
          rotulo="Buscar candidato"
          sx={{ flex: 1, minWidth: 0 }}
        />
        <Tooltip title="Mais filtros">
          <IconButton
            aria-label="Mais filtros"
            aria-expanded={abertos}
            onClick={() => setAbertos(!abertos)}
            sx={{
              flex: 'none',
              width: { xs: 44, lg: 40 },
              height: { xs: 44, lg: 40 },
              borderRadius: 2,
              ...(abertos && {
                color: 'primary.main',
                backgroundColor: alpha(palette.secondary.main, 0.12),
              }),
            }}
          >
            <Badge badgeContent={extras} color="primary">
              <FilterAltOutlined sx={{ fontSize: 20 }} />
            </Badge>
          </IconButton>
        </Tooltip>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 1.5,
        }}
      >
        <TextField
          select
          label="Etapa"
          value={filtros.etapa}
          onChange={(e) =>
            mudar({ etapa: e.target.value as FiltrosDeCandidatura['etapa'] })
          }
          SelectProps={{ displayEmpty: true }}
        >
          <MenuItem value="">Todas</MenuItem>
          {ETAPAS.map((e) => (
            <MenuItem key={e.valor} value={e.valor}>
              {e.rotulo}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Ordem"
          value={filtros.ordem}
          onChange={(e) =>
            mudar({ ordem: e.target.value as FiltrosDeCandidatura['ordem'] })
          }
        >
          <MenuItem value="recentes">Mais recentes</MenuItem>
          <MenuItem value="antigas">Mais antigas</MenuItem>
          <MenuItem value="nome">Nome</MenuItem>
        </TextField>
      </Box>

      {abertos && (
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            p: 1.5,
            borderRadius: '10px',
            backgroundColor: alpha(palette.secondary.main, 0.05),
          }}
        >
          {campos
            .filter((c) => DE_ESCOLHA.includes(c.tipo) && c.opcoes?.length)
            .map((campo) => (
              <TextField
                key={campo.id}
                select
                label={campo.rotulo}
                value={filtros.escolhas[campo.id] ?? ''}
                onChange={(e) =>
                  mudar({
                    escolhas: {
                      ...filtros.escolhas,
                      [campo.id]: e.target.value,
                    },
                  })
                }
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="">Qualquer resposta</MenuItem>
                {campo.opcoes!.map((o) => (
                  <MenuItem key={o} value={o}>
                    {o}
                  </MenuItem>
                ))}
              </TextField>
            ))}
          {campos.some((c) => c.tipo === 'PRETENSAO_SALARIAL') && (
            <TextField
              type="number"
              label="Pretensão até"
              value={filtros.pretensaoAte}
              onChange={(e) => mudar({ pretensaoAte: e.target.value })}
              inputProps={{ min: 0, step: 100 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">R$</InputAdornment>
                ),
              }}
            />
          )}
          <FormControlLabel
            sx={{
              m: 0,
              minHeight: { xs: 44, lg: 36 },
              '& .MuiFormControlLabel-label': { fontSize: 14, fontWeight: 500 },
            }}
            control={
              <Checkbox
                checked={filtros.soComCurriculo}
                onChange={(e) => mudar({ soComCurriculo: e.target.checked })}
              />
            }
            label="Só com currículo"
          />
        </Box>
      )}

      <Box
        role="status"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 24,
          fontSize: 13,
          color: 'text.secondary',
        }}
      >
        {achadas === total
          ? `${total} candidatura(s)`
          : `${achadas} de ${total} candidatura(s)`}
        {(!!filtros.busca || !!filtros.etapa || extras > 0) && (
          <Button
            size="small"
            onClick={() => onChange({ ...SEM_FILTRO, ordem: filtros.ordem })}
            sx={{ my: { xs: -1.25, lg: -0.5 }, fontSize: 13 }}
          >
            Limpar filtros
          </Button>
        )}
      </Box>
    </Box>
  );
}
