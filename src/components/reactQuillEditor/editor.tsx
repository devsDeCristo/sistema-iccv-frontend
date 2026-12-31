import { useMemo, useState } from 'react';
import { Box, Theme } from '@mui/material';
import ReactQuill from 'react-quill';
import type Quill from 'quill';
import 'react-quill/dist/quill.snow.css';
import CustomToolbar from './customToolbar';
import { SeletorDeCor } from './seletorDeCor';
import '../reactQuill/tamanhosDeFonte';
import { FONTES } from '../reactQuill/fontes';
// @ts-ignore - no type declarations for 'quill-image-resize-module-react'
// import ImageResize from "quill-image-resize-module-react";
// Quill.register("modules/imageResize", ImageResize);

// Quill.register('modules/imageResize', ImageResize);
// import QuillResize from 'quill-resize-module';

// Quill.register('modules/resize', QuillResize);
interface ReactQuillEditorProps {
  value: string | undefined;
  onChange: (content: any) => void;
  /** borda vermelha, como a de um TextField com erro */
  error?: boolean;
}

type FormatoDeCor = 'color' | 'background';

/** O painel de cor aberto: em qual botão, para qual trecho do texto */
interface PainelDeCor {
  formato: FormatoDeCor;
  ancora: HTMLElement;
  quill: Quill;
  trecho: { index: number; length: number };
}

const modules = {
  toolbar: {
    container: '#toolbar',
  },
  // sem isto o Quill inventa linhas em branco onde o texto tem margem
  clipboard: { matchVisual: false },
  // imageResize: {
  //   modules: ["Resize", "DisplaySize"],
  //   handleStyles: {
  //     backgroundColor: 'black',
  //     border: 'none',
  //     color: 'white'
  //   },
  //   displayStyles: {
  //     backgroundColor: 'black',
  //     border: 'none',
  //     color: 'white'
  //   }
  // },
};

const formats = [
  'font',
  'size',
  'bold',
  'italic',
  'underline',
  'strike',
  'color',
  'background',
  'script',
  'header',
  'blockquote',
  'code-block',
  'indent',
  'list',
  'direction',
  'align',
  'link',
  'image',
  'bullet',
  'video',
  'formula',
  // 'width',
  // 'height',
  // 'style',
];

/**
 * A altura mínima vai na área editável, e não na raiz do Quill.
 *
 * O container do Quill é `height: 100%`, que contra um pai que só tem
 * `min-height` vira altura automática: o texto ocupava umas quatro linhas e a
 * raiz continuava esticada em 180px, deixando um vão vazio embaixo da caixa —
 * que na tela parecia margem sobrando antes do bloco seguinte. Na área editável,
 * a caixa inteira cresce, e o clique no espaço vazio cai dentro do editor.
 */
const alturaDoEditor = { '& .ql-editor': { minHeight: 180 } };

/**
 * O editor com a cara dos outros campos do sistema (o `MuiOutlinedInput` do
 * tema): fundo `background.input`, borda `divider`, `border` no hover e a cor
 * primária no foco, raio de 8px. O tema "snow" do Quill traz borda cinza
 * clara e ícones pretos, que no tema escuro ficavam quase invisíveis.
 */
const visualDoCampo = (error?: boolean) => (theme: Theme) => {
  const icone = theme.palette.text.secondary;
  const ativo = theme.palette.primary.main;

  return {
    ...alturaDoEditor,
    borderRadius: '8px',
    border: '1px solid',
    borderColor: error ? theme.palette.error.main : theme.palette.divider,
    backgroundColor: theme.palette.background.input,
    // sem `overflow: hidden`: ele cortava as listas da barra (tamanho, fonte,
    // cor) e o balão de link, que abrem por fora da caixa. Barra e área de
    // texto não têm fundo próprio, então não há canto vazando
    transition: 'border-color .15s',
    '&:hover': {
      borderColor: error ? theme.palette.error.main : theme.palette.border,
    },
    '&:focus-within': {
      borderColor: error ? theme.palette.error.main : ativo,
    },

    '& .ql-toolbar.ql-snow, & .ql-container.ql-snow': { border: 'none' },
    '& .ql-toolbar.ql-snow': {
      borderBottom: `1px solid ${theme.palette.divider}`,
      padding: '6px 8px',
    },
    '& .ql-container': {
      fontFamily: theme.typography.fontFamily,
      fontSize: '0.9375rem',
      color: theme.palette.text.primary,
    },
    '& .ql-editor.ql-blank::before': {
      color: theme.palette.text.disabled,
      fontStyle: 'normal',
    },

    // ícones e seletores da barra: discretos parados, primária ao usar
    '& .ql-snow .ql-stroke': { stroke: icone },
    '& .ql-snow .ql-fill, & .ql-snow .ql-stroke.ql-fill': { fill: icone },
    '& .ql-snow .ql-picker': { color: icone },
    '& .ql-snow button:hover .ql-stroke, & .ql-snow button.ql-active .ql-stroke, & .ql-snow .ql-picker-label:hover .ql-stroke, & .ql-snow .ql-picker-label.ql-active .ql-stroke':
      { stroke: ativo },
    '& .ql-snow button:hover .ql-fill, & .ql-snow button.ql-active .ql-fill': {
      fill: ativo,
    },
    '& .ql-snow .ql-picker-label:hover, & .ql-snow .ql-picker-label.ql-active, & .ql-snow .ql-picker-item:hover, & .ql-snow .ql-picker-item.ql-selected':
      { color: ativo },
    // tamanho em px: o snow só tem rótulo para small/large/huge; aqui o
    // próprio número vira o rótulo, no botão e na lista
    '& .ql-snow .ql-picker.ql-size .ql-picker-label[data-value]::before, & .ql-snow .ql-picker.ql-size .ql-picker-item[data-value]::before':
      { content: 'attr(data-value)' },
    '& .ql-snow .ql-picker.ql-size .ql-picker-options, & .ql-snow .ql-picker.ql-font .ql-picker-options':
      { maxHeight: 240, overflowY: 'auto' },
    // fonte: o snow só tem rótulo para serif e monospace, e chamava todo o
    // resto de "Sans Serif". Cada uma ganha o nome, escrito nela mesma
    '& .ql-snow .ql-picker.ql-font': { width: 150 },
    '& .ql-snow .ql-picker.ql-font .ql-picker-label:not([data-value])::before, & .ql-snow .ql-picker.ql-font .ql-picker-item:not([data-value])::before':
      { content: '"Padrão"' },
    ...Object.fromEntries(
      FONTES.map(({ nome, valor }) => [
        `& .ql-snow .ql-picker.ql-font .ql-picker-label[data-value="${valor}"]::before, & .ql-snow .ql-picker.ql-font .ql-picker-item[data-value="${valor}"]::before`,
        { content: `"${nome}"`, fontFamily: valor },
      ])
    ),
    '& .ql-snow .ql-picker-options': {
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: '8px',
    },
    '& .ql-snow .ql-tooltip': {
      backgroundColor: theme.palette.background.paper,
      color: theme.palette.text.primary,
      border: `1px solid ${theme.palette.divider}`,
      boxShadow: 'none',
    },
  };
};

function ReactQuillEditor({ value, onChange, error }: ReactQuillEditorProps) {
  const [painel, setPainel] = useState<PainelDeCor | null>(null);

  // os botões de cor da barra abrem o `SeletorDeCor`. O trecho é guardado na
  // hora do clique: com o painel aberto o editor perde o foco e a seleção.
  // Memorizado porque o `react-quill` recria o editor se `modules` mudar
  const modulos = useMemo(() => {
    const abrir = (formato: FormatoDeCor) =>
      function (this: { quill: Quill; container: HTMLElement }) {
        const ancora = this.container.querySelector<HTMLElement>(
          `button.ql-${formato}`
        );
        const trecho = this.quill.getSelection(true);
        if (ancora && trecho) {
          setPainel({ formato, ancora, quill: this.quill, trecho });
        }
      };
    return {
      ...modules,
      toolbar: {
        ...modules.toolbar,
        handlers: { color: abrir('color'), background: abrir('background') },
      },
    };
  }, []);

  const aplicarCor = (cor: string | false) => {
    if (!painel) return;
    const { quill, trecho, formato } = painel;
    quill.setSelection(trecho.index, trecho.length, 'silent');
    quill.format(formato, cor, 'user');
    setPainel(null);
  };

  const corAtual = painel?.quill.getFormat(painel.trecho)[painel.formato];

  return (
    <Box sx={visualDoCampo(error)}>
      <CustomToolbar />
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modulos}
        formats={formats}
      />
      <SeletorDeCor
        ancora={painel?.ancora ?? null}
        titulo={painel?.formato === 'background' ? 'Cor de fundo' : 'Cor do texto'}
        corInicial={typeof corAtual === 'string' ? corAtual : false}
        onAplicar={aplicarCor}
        onFechar={() => setPainel(null)}
      />
    </Box>
  );
}

export default ReactQuillEditor;
