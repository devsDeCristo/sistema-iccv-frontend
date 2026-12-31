import { Theme } from '@mui/material';
import { CARVAO, VIOLETA_VIVO } from '../../themes/cores';
import { ehCorHex } from '../admin/events/eventColors';
import { legivelSobre } from '../oportunidades/corDaImagem';

/** O véu escuro por cima das capas; o texto delas é branco nos dois temas */
export const veu = (opacidade: number) => `rgba(16, 10, 28, ${opacidade})`;

/**
 * A cor do evento nos três usos dela: cheia (barras, bolinhas, fundos), escrita
 * no papel do tema aberto e clara, por cima da capa. A organização escolhe
 * qualquer cor, então as duas de leitura são ajustadas até terem contraste.
 */
export function tonsDoEvento(theme: Theme, escolhida?: string | null) {
  const cor = ehCorHex(escolhida) ? escolhida : VIOLETA_VIVO;
  return {
    cor,
    texto: legivelSobre(cor, theme.palette.background.paper),
    claro: legivelSobre(cor, CARVAO, 7),
  };
}

/** O fundo do evento sem capa: um clarão na cor dele */
export const fundoDoEvento = (cor: string) =>
  `radial-gradient(120% 160% at 88% 0, color-mix(in srgb, ${cor} 78%, ${CARVAO}), color-mix(in srgb, ${cor} 26%, ${CARVAO}) 64%)`;
