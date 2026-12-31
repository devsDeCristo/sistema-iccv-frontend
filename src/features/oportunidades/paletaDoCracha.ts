import { useTheme } from '@mui/material';
import { alpha, darken } from '@mui/material/styles';
import { CORES_DO_MODULO } from '../../constants/identidadeDosModulos';
import { legivelSobre, textoSobre } from './corDaImagem';

/** Sem cor da logo (vaga sem imagem, ou logo preto e branco): a do módulo */
const COR_DO_MODULO = CORES_DO_MODULO.oportunidades.claro.terciaria;

/** As cores do crachá: o papel é o do tema; a fita e os destaques, da logo */
export function usePaletaDoCracha(cor: string | null) {
  const { palette } = useTheme();
  const escuro = palette.mode === 'dark';
  const fita = cor ?? COR_DO_MODULO;
  const papel = palette.background.paper;
  return {
    escuro,
    fita,
    papel,
    // o crachá de trás
    fundo: darken(fita, 0.28),
    linha: palette.border as string,
    // os destaques na cor da logo, ajustada até ler bem no papel
    tinta: legivelSobre(fita, papel),
    sobreAFita: textoSobre(fita),
    rasgo: escuro ? '#0b0a10' : alpha('#16181d', 0.24),
  };
}
export type PaletaDoCracha = ReturnType<typeof usePaletaDoCracha>;

/** O visual do texto do Quill dentro do crachá (frente e verso) */
export const textoDoQuill = (paleta: PaletaDoCracha) => ({
  '& .ql-container.ql-snow, & .ql-toolbar': { border: 'none' },
  '& .viewer-rquil, & .ql-container': {
    minHeight: '0 !important',
    height: 'auto',
    overflow: 'visible',
    fontFamily: 'inherit',
    fontSize: 'inherit',
  },
  '& .ql-editor': {
    p: 0,
    fontFamily: 'inherit',
    fontSize: 'inherit',
    lineHeight: 'inherit',
    overflow: 'visible',
    overflowWrap: 'anywhere',
  },
  // o recuo das listas do Quill (3em) come a largura do crachá
  '& .ql-editor ol, & .ql-editor ul': { pl: 0, my: 0.5 },
  '& .ql-editor li:not(.ql-direction-rtl)': { pl: '1.1em', textAlign: 'left' },
  '& .ql-editor li:not(.ql-direction-rtl)::before': {
    ml: '-1.1em',
    width: '0.9em',
    textAlign: 'left',
  },
  '& .ql-editor li::before, & .ql-editor a': { color: paleta.tinta },
});
