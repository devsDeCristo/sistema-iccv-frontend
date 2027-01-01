import { ReactNode } from 'react';
import { Box, ButtonBase, useTheme } from '@mui/material';
import {
  ArrowDownward,
  CalendarTodayOutlined,
  ConfirmationNumberOutlined,
  LocalMallOutlined,
  LocationOnOutlined,
  StorefrontOutlined,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import { CARVAO } from '../../../../themes/cores';
import { formatCurrency } from '../../../../utils';
import { capaDoProduto } from '../../../admin/events/products';
import { EventDetails, EventProduct } from '../../../admin/events/types';
import { SituacaoDosIngressos } from '../../useIngressosDoEvento';
import { formatarPeriodo } from '../../utils';
import { anima, cartao, LETRA_DE_CARTAZ } from './estilos';

/** Quantas fotos entram no leque: mais que isso vira um monte, não vitrine */
const FOTOS_NO_LEQUE = 3;

const letraDoValor = {
  display: 'block',
  mt: '2px',
  fontFamily: LETRA_DE_CARTAZ,
  fontWeight: 800,
  lineHeight: 1.05,
};

const chega = (ordem: number) => ({
  '@keyframes chegarDeBaixo': { from: { opacity: 0, translate: '0 16px' } },
  ...anima(
    `chegarDeBaixo .6s ${ordem * 0.06}s cubic-bezier(.2, .8, .2, 1) backwards`
  ),
});

function Ficha({
  icone,
  rotulo,
  valor,
  apoio,
  cor,
  sobre,
  ordem,
}: {
  icone: ReactNode;
  rotulo: string;
  valor: string;
  apoio?: ReactNode;
  cor: string;
  sobre: string;
  ordem: number;
}) {
  const theme = useTheme();
  const styles = {
    ficha: {
      ...cartao(theme),
      ...chega(ordem),
      position: 'relative',
      display: 'flex',
      alignItems: { xs: 'flex-start', md: 'center' },
      gap: 1.25,
      minWidth: 0,
      minHeight: { xs: 64, md: 86 },
      px: 1.5,
      py: { xs: 1.25, md: 1.5 },
    },
    icone: {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: { xs: 24, md: 34 },
      height: { xs: 24, md: 34 },
      borderRadius: { xs: '8px', md: '50%' },
      backgroundColor: cor,
      color: sobre,
      '& svg': { fontSize: { xs: 14, md: 18 } },
      // no celular as fichas são estreitas: o ícone divide a linha do rótulo,
      // e o valor fica com a largura toda
      position: { xs: 'absolute', md: 'static' },
      top: 10,
      right: 10,
    },
    rotulo: {
      display: 'flex',
      alignItems: 'center',
      minHeight: { xs: 24, md: 0 },
      fontSize: 12,
      fontWeight: 600,
      lineHeight: 1.3,
      color: 'text.secondary',
    },
    apoio: {
      display: 'block',
      mt: 0.25,
      fontSize: { xs: 12, md: 13 },
      lineHeight: 1.3,
      color: 'text.secondary',
    },
  };

  return (
    <Box sx={styles.ficha}>
      <Box aria-hidden sx={styles.icone}>
        {icone}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box component="span" sx={styles.rotulo}>
          {rotulo}
        </Box>
        <Box
          component="strong"
          // em duas linhas parecidas: o ano não sobra sozinho embaixo
          sx={{ ...letraDoValor, fontSize: 18, textWrap: 'balance' }}
        >
          {valor}
        </Box>
        {apoio && (
          <Box component="span" sx={styles.apoio}>
            {apoio}
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** A loja na fileira das fichas: as outras informam, esta vende */
function FichaDaLoja({
  produtos,
  onClick,
}: {
  produtos: EventProduct[];
  onClick: () => void;
}) {
  const escuro = useTheme().palette.mode === 'dark';
  const vitrine = produtos.slice(0, FOTOS_NO_LEQUE);
  const menorPreco = Math.min(...produtos.map(({ price }) => price));
  // de trás para a frente: as duas das pontas inclinadas, a do meio em pé
  const lugares = [
    { translate: '-22px 0', rotate: '-9deg', aberta: '-34px 0' },
    { translate: '22px 0', rotate: '9deg', aberta: '34px 0' },
    { translate: '0 0', rotate: '0deg', aberta: '0 0' },
  ].slice(vitrine.length === 1 ? 2 : 0, vitrine.length === 2 ? 2 : 3);

  const fundo = escuro
    ? `linear-gradient(110deg, color-mix(in srgb, var(--terciaria) 20%, ${CARVAO}), color-mix(in srgb, var(--terciaria) 42%, ${CARVAO}))`
    : 'linear-gradient(110deg, color-mix(in srgb, var(--terciaria) 24%, #fff), color-mix(in srgb, var(--terciaria) 46%, #fff))';

  const styles = {
    loja: {
      ...chega(0),
      gridColumn: { xs: '1 / -1', lg: 'auto' },
      order: { xs: 3, lg: 0 },
      justifyContent: 'flex-start',
      gap: 1,
      minWidth: 0,
      minHeight: { xs: 60, md: 86 },
      pl: 2,
      pr: 1.25,
      py: { xs: 1, md: 1.5 },
      borderRadius: '18px',
      border: '1px solid',
      borderColor: escuro ? 'rgba(255, 255, 255, .26)' : 'rgba(22, 19, 30, .1)',
      backgroundImage: fundo,
      color: 'text.primary',
      textAlign: 'left',
      transition: 'transform .2s',
      '&:hover': { transform: 'translateY(-2px)' },
      '&:hover .desce': { translate: '0 3px' },
      ...Object.fromEntries(
        lugares.map((lugar, i) => [
          `&:hover .foto-${i}`,
          { translate: lugar.aberta },
        ])
      ),
    },
    rotulo: {
      display: { xs: 'none', md: 'flex' },
      alignItems: 'center',
      gap: 0.5,
      fontSize: 12,
      fontWeight: 600,
      '& svg': { fontSize: 16 },
    },
    leque: {
      position: 'relative',
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      width: 92,
      height: { xs: 42, md: 60 },
      ml: 'auto',
    },
    foto: {
      position: 'absolute',
      display: 'grid',
      placeItems: 'center',
      width: { xs: 36, md: 44 },
      height: { xs: 36, md: 44 },
      p: 0.5,
      borderRadius: '10px',
      backgroundColor: '#fff',
      color: 'var(--tituloNoPapel, #16131E)',
      boxShadow: '0 6px 14px -5px rgba(0, 0, 0, .5)',
      transition: 'translate .26s',
      '& img': {
        width: '100%',
        height: '100%',
        borderRadius: '6px',
        objectFit: 'cover',
      },
    },
    desce: {
      flexShrink: 0,
      display: { xs: 'none', md: 'grid' },
      placeItems: 'center',
      width: 32,
      height: 32,
      borderRadius: '50%',
      backgroundColor: '#fff',
      color: '#16131E',
      transition: 'translate .25s',
      '& svg': { fontSize: 18 },
    },
  };

  return (
    <ButtonBase onClick={onClick} sx={styles.loja}>
      <Box sx={{ minWidth: 0 }}>
        <Box component="span" sx={styles.rotulo}>
          <StorefrontOutlined />
          Loja do evento
        </Box>
        <Box component="strong" sx={{ ...letraDoValor, fontSize: 18 }}>
          {produtos.length === 1
            ? produtos[0].name
            : `${produtos.length} produtos à venda`}
        </Box>
        <Box component="span" sx={{ display: 'block', mt: 0.25, fontSize: 13 }}>
          a partir de {formatCurrency(menorPreco)}
        </Box>
      </Box>
      <Box aria-hidden sx={styles.leque}>
        {vitrine.map((produto, i) => {
          const foto = capaDoProduto(produto);
          const { translate, rotate } = lugares[i];
          return (
            <Box
              key={produto.id ?? i}
              className={`foto-${i}`}
              sx={{ ...styles.foto, translate, rotate }}
            >
              {foto ? <img src={foto} alt="" /> : <LocalMallOutlined />}
            </Box>
          );
        })}
      </Box>
      <Box aria-hidden className="desce" sx={styles.desce}>
        <ArrowDownward />
      </Box>
    </ButtonBase>
  );
}

/** Embaixo da data: os dias da semana, e a hora no evento de um dia só */
function diasDaSemana(inicio: Date | string, fim: Date | string) {
  const [a, b] = [inicio, fim].map((d) => dayjs(d).locale('pt-br'));
  if (!a.isValid()) return null;
  const nome = (d: dayjs.Dayjs) => d.format('dddd').replace('-feira', '');
  const comMaiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
  if (!b.isValid() || a.isSame(b, 'day')) return comMaiuscula(nome(a));
  // de uma semana em diante, "sábado a sábado" não diz nada
  if (b.diff(a, 'day') >= 7) return null;
  return comMaiuscula(`${nome(a)} a ${nome(b)}`);
}

interface FichasProps {
  event: EventDetails;
  situacao: SituacaoDosIngressos;
  produtos: EventProduct[];
  onVerLoja: () => void;
}

/** O resumo que a pessoa procura primeiro: quando, onde e o que ainda cabe */
function Fichas({ event, situacao, produtos, onVerLoja }: FichasProps) {
  const { palette } = useTheme();
  const { data } = event;
  const cidade = [data?.city, data?.state]
    .filter((parte) => parte?.trim())
    .join(', ');
  const total = situacao.ingressos.length;
  const cores = {
    aberto: palette.success.main,
    espera: palette.warning.main,
    fechado: palette.text.secondary,
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 1.25,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(3, minmax(0, 1fr))',
          ...(produtos.length && {
            lg: 'minmax(0, 1.5fr) repeat(3, minmax(0, 1fr))',
          }),
        },
        // no celular a lista dos ingressos vem logo abaixo: a ficha repetiria
        '& > :last-child': { display: { xs: 'none', md: 'flex' } },
      }}
    >
      {produtos.length > 0 && (
        <FichaDaLoja produtos={produtos} onClick={onVerLoja} />
      )}
      <Ficha
        ordem={1}
        icone={<CalendarTodayOutlined />}
        rotulo="Quando"
        // aqui a pessoa decide se vai: o ano entra
        valor={formatarPeriodo(event.startDate, event.endDate, {
          comAno: true,
        })}
        apoio={diasDaSemana(event.startDate, event.endDate)}
        cor="var(--terciaria)"
        sobre="var(--sobreTerciaria)"
      />
      <Ficha
        ordem={2}
        icone={<LocationOnOutlined />}
        rotulo="Onde"
        valor={data?.localName?.trim() || cidade || 'Local a definir'}
        apoio={data?.localName?.trim() ? cidade : null}
        cor="var(--secundaria)"
        sobre="var(--sobreSecundaria)"
      />
      <Ficha
        ordem={3}
        icone={<ConfirmationNumberOutlined />}
        rotulo="Ingressos"
        valor={
          total ? `${total} ${total === 1 ? 'opção' : 'opções'}` : 'Em breve'
        }
        apoio={
          <>
            <Box
              component="i"
              sx={{
                display: 'inline-block',
                width: 7,
                height: 7,
                mr: 0.75,
                borderRadius: '50%',
                verticalAlign: '1px',
                backgroundColor: cores[situacao.sinal],
              }}
            />
            {situacao.situacao}
          </>
        }
        cor="var(--primaria)"
        sobre="var(--sobrePrimaria)"
      />
    </Box>
  );
}

export { Fichas };
