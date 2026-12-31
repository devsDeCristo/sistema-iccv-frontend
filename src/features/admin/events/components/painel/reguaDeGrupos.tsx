import { ReactNode, useState } from 'react';
import {
  alpha,
  Box,
  Button,
  ButtonBase,
  Tab,
  Tabs,
  Typography,
  useTheme,
} from '@mui/material';
import { GridViewOutlined } from '@mui/icons-material';
import { CampoDeBusca } from '../../../../../components/campoDeBusca';
import { ResponsiveModal } from '../../../../../components/responsiveModal';
import { semAcento } from '../../../../../utils';

export interface ItemDaRegua {
  valor: string;
  nome: string;
  /** "90/90", "3 na espera" */
  conta?: ReactNode;
  /** De 0 a 1: enche a barrinha ao lado da conta */
  parte?: number;
  /** Na janela de todos: "24 livres", "Lotado" */
  resta?: string;
  /** A foto do produto */
  figura?: ReactNode;
  /** A barrinha mede entrega, e não lotação: cheia é bom */
  entrega?: boolean;
}

interface ReguaDeGruposProps {
  itens: ItemDaRegua[];
  valor: string;
  onChange: (valor: string) => void;
  /** "grupos" ou "produtos" */
  oQue?: string;
}

function Conta({ conta, parte, entrega }: ItemDaRegua) {
  const { palette } = useTheme();
  const { chips } = palette;
  const cor =
    entrega || parte === undefined || parte < 0.8
      ? chips.success
      : parte < 1
        ? chips.alert
        : palette.error.main;

  return (
    <Box
      component="span"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        fontSize: 13,
        fontWeight: 500,
        color: 'text.secondary',
      }}
    >
      {parte !== undefined && (
        <Box
          component="span"
          sx={{
            flex: 1,
            minWidth: 34,
            height: 5,
            overflow: 'hidden',
            borderRadius: 99,
            backgroundColor: alpha(palette.text.secondary, 0.3),
          }}
        >
          <Box
            component="span"
            sx={{
              display: 'block',
              width: `${Math.min(parte, 1) * 100}%`,
              height: 1,
              borderRadius: 99,
              backgroundColor: cor,
            }}
          />
        </Box>
      )}
      {conta}
    </Box>
  );
}

/**
 * O recorte por grupo (ou por produto) em cima das listas, com a ocupação de
 * cada um. São quantos o evento tiver: a régua rola, e "Todos os grupos" abre
 * a lista inteira com busca.
 */
function ReguaDeGrupos({
  itens,
  valor,
  onChange,
  oQue = 'grupos',
}: ReguaDeGruposProps) {
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const achados = itens.filter(({ nome }) =>
    semAcento(nome).includes(semAcento(busca))
  );
  const fechar = () => {
    setAberta(false);
    setBusca('');
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'stretch', gap: 1 }}>
      <Tabs
        value={itens.some((item) => item.valor === valor) ? valor : false}
        onChange={(_, novo) => onChange(novo)}
        variant="scrollable"
        aria-label={`Escolher entre os ${oQue}`}
        TabIndicatorProps={{ sx: { display: 'none' } }}
        sx={(theme) => ({
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          p: 0.5,
          borderRadius: '14px',
          backgroundColor: alpha(theme.palette.text.secondary, 0.14),
          '& .MuiTabs-scrollButtons': {
            width: 32,
            '&.Mui-disabled': { width: 0, opacity: 0 },
          },
          // o divisor fica no vão entre dois grupos, fora da aba
          '& .MuiTab-root + .MuiTab-root': {
            ml: '9px',
            overflow: 'visible',
            '&::before': {
              content: '""',
              position: 'absolute',
              left: '-5px',
              top: '20%',
              bottom: '20%',
              width: '1px',
              backgroundColor: alpha(theme.palette.text.secondary, 0.4),
            },
          },
        })}
      >
        {itens.map((item) => (
          <Tab
            key={item.valor}
            value={item.valor}
            label={
              <>
                {item.figura}
                <Box
                  component="span"
                  sx={{ display: 'grid', gap: 0.25, minWidth: 0, flex: 1 }}
                >
                  <Box
                    component="span"
                    sx={{
                      maxWidth: 220,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontSize: 14,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.nome}
                  </Box>
                  <Conta {...item} />
                </Box>
              </>
            }
            sx={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 1.25,
              // enchem a régua; sem espaço, não encolhem e ela rola
              flex: '1 0 auto',
              minWidth: 128,
              maxWidth: 'none',
              minHeight: 50,
              px: 1.5,
              py: 0.5,
              borderRadius: '11px',
              textAlign: 'left',
              textTransform: 'none',
              color: 'text.primary',
              '&.Mui-selected': {
                color: 'primary.main',
                backgroundColor: 'background.paper',
                boxShadow: '0 1px 4px rgba(20, 10, 30, .16)',
              },
              '&.Mui-focusVisible': {
                outline: '2px solid',
                outlineColor: 'primary.main',
                outlineOffset: -2,
              },
            }}
          />
        ))}
      </Tabs>
      {itens.length > 4 && (
        <Button
          variant="outlined"
          aria-label={`Todos os ${oQue}`}
          onClick={() => setAberta(true)}
          sx={{
            flexShrink: 0,
            gap: 1,
            minWidth: 0,
            px: 1.75,
            borderRadius: '14px',
            backgroundColor: 'background.paper',
          }}
        >
          <GridViewOutlined sx={{ fontSize: 20 }} />
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
            Todos os {oQue}
          </Box>
        </Button>
      )}

      <ResponsiveModal
        open={aberta}
        onClose={fechar}
        maxWidth="sm"
        fullHeight
        title={`Todos os ${oQue}`}
      >
        <CampoDeBusca
          autoFocus
          valor={busca}
          onChange={setBusca}
          exemplo="Procurar pelo nome"
          rotulo={`Buscar entre os ${oQue}`}
          sx={{ width: 1, mb: 1.5 }}
        />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 1,
          }}
        >
          {achados.map((item) => (
            <ButtonBase
              key={item.valor}
              aria-pressed={item.valor === valor}
              onClick={() => {
                onChange(item.valor);
                fechar();
              }}
              sx={(theme) => ({
                gap: 1.25,
                minHeight: 60,
                px: 1.5,
                py: 1,
                border: '1px solid',
                borderColor: item.valor === valor ? 'primary.main' : 'border',
                borderRadius: 2.5,
                textAlign: 'left',
                backgroundColor:
                  item.valor === valor
                    ? alpha(theme.palette.primary.main, 0.1)
                    : 'transparent',
                '&:hover': { borderColor: 'primary.main' },
              })}
            >
              {item.figura}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 1,
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  <span>{item.nome}</span>
                  {item.resta && (
                    <Box
                      component="span"
                      sx={{
                        flexShrink: 0,
                        fontSize: 13,
                        fontWeight: 500,
                        color:
                          !item.entrega && (item.parte ?? 0) >= 1
                            ? 'error.main'
                            : 'text.secondary',
                      }}
                    >
                      {item.resta}
                    </Box>
                  )}
                </Box>
                <Conta {...item} />
              </Box>
            </ButtonBase>
          ))}
        </Box>
        {!achados.length && (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Nada com esse nome.
          </Typography>
        )}
      </ResponsiveModal>
    </Box>
  );
}

export { ReguaDeGrupos };
