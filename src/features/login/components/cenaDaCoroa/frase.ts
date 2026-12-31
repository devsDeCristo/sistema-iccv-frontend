import type { Frase } from './frases';

/** Um pedacinho de letra, para o vento levar */
export type Pedaco = {
  x: number;
  y: number;
  forte: boolean;
  /** Onde fica na frase, de 0 (esquerda) a 1 (direita) */
  onde: number;
  /** Três sortes, para cada um voar do seu jeito */
  a: number;
  b: number;
  c: number;
  /** Quanto tempo depois do começo da rajada ele se solta */
  sai: number;
};
export type Pedacos = {
  lista: Pedaco[];
  lado: number;
  x: number;
  largura: number;
};

type Palavra = {
  el: HTMLElement;
  x: number;
  y: number;
  altura: number;
  /** Onde termina cada letra */
  letras: number[];
};

/** Quantas letras o cursor ainda espera, piscando, depois da última */
const ESPERA_DO_CURSOR = 26;

const criar = (tag: string, classe?: string, texto?: string) => {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
};

/**
 * A frase embaixo da figura: escrita letra a letra e, na troca, desfeita em
 * pedacinhos.
 *
 * Mexe direto no DOM, e não pelo React: muda a cada quadro da animação. Quem
 * usa leitor de tela recebe a frase inteira de uma vez, e não as letras.
 */
export class FraseDaCena {
  private palavras: Palavra[] = [];
  private total = 0;
  private escritas = -1;
  /** Até onde cada palavra apareceu: o que não foi escrito não voa */
  private vista: number[] = [];

  constructor(private el: HTMLElement) {}

  /** Põe o texto no lugar, ainda escondido */
  monta({ antes, forte, depois, cor }: Frase) {
    const visual = criar('span');
    visual.setAttribute('aria-hidden', 'true');
    const poe = (pai: HTMLElement, texto: string) =>
      texto.split(' ').forEach((palavra, i) => {
        if (i) pai.append(' ');
        pai.append(criar('span', 'palavra', palavra));
      });

    const destaque = criar('b', cor);
    poe(destaque, forte);
    poe(visual, antes);
    visual.append(' ', destaque);
    if (depois) {
      visual.append(' ');
      poe(visual, depois);
    }
    this.el.replaceChildren(
      criar('span', 'lida', [antes, forte, depois].filter(Boolean).join(' ')),
      visual
    );
  }

  /** Mede onde termina cada letra: revelar a frase não mexe nas palavras */
  mostra() {
    const trecho = document.createRange();
    const base = this.el.getBoundingClientRect();
    this.palavras = [...this.el.querySelectorAll<HTMLElement>('.palavra')].map(
      (el) => {
        const caixa = el.getBoundingClientRect();
        const texto = el.firstChild as Text;
        return {
          el,
          x: caixa.left - base.left,
          y: caixa.top - base.top,
          altura: caixa.height,
          letras: [...texto.data].map((_, i) => {
            trecho.setStart(texto, 0);
            trecho.setEnd(texto, i + 1);
            return trecho.getBoundingClientRect().width;
          }),
        };
      }
    );
    this.vista = this.palavras.map(() => 0);
    this.total = this.palavras.reduce(
      (soma, { letras }) => soma + letras.length + 1,
      0
    );
    this.escritas = -1;
    this.tiraCursor();
    this.el.append(criar('i', 'cursor'));
    this.el.classList.add('pronta');
  }

  /** Mostra as `quantas` primeiras letras. Devolve se ainda falta escrever */
  escreve(quantas: number, semCursor: boolean) {
    const fim = this.total + ESPERA_DO_CURSOR;
    const n = Math.min(quantas, fim);
    if (n === this.escritas) return n < fim;
    this.escritas = n;

    const cursor = this.el.querySelector<HTMLElement>('.cursor');
    let falta = n;
    this.palavras.forEach(({ el, x, y, altura, letras }, i) => {
      const mostradas = Math.max(0, Math.min(letras.length, falta));
      const inteira = mostradas === letras.length;
      const ate = mostradas ? letras[mostradas - 1] : 0;
      this.vista[i] = inteira ? Infinity : ate;
      if (inteira) el.style.clipPath = 'none';
      else if (mostradas)
        el.style.clipPath = `inset(-30% calc(100% - ${ate + 1}px) -30% -30%)`;
      else el.style.clipPath = 'inset(0 100% 0 0)';
      if (falta > 0 && cursor) {
        cursor.style.left = `${x + ate + 4}px`;
        cursor.style.top = `${y + altura * 0.14}px`;
        cursor.style.height = `${altura * 0.72}px`;
      }
      falta -= letras.length + 1;
    });
    if (semCursor || n >= fim) this.tiraCursor();
    return n < fim;
  }

  tiraCursor() {
    this.el.querySelector('.cursor')?.remove();
  }

  /** Apaga da esquerda para a direita, por onde o vento já passou */
  apagaAte(x: number) {
    const mascara = `linear-gradient(90deg, transparent ${x - 26}px, #000 ${x + 8}px)`;
    this.el.style.maskImage = mascara;
    this.el.style.webkitMaskImage = mascara;
  }

  esconde() {
    this.el.classList.remove('pronta');
  }

  limpa() {
    this.esconde();
    this.el.style.maskImage = '';
    this.el.style.webkitMaskImage = '';
  }

  poeNaAltura(y: number) {
    this.el.style.top = `${y}px`;
  }

  corDoDestaque() {
    const destaque = this.el.querySelector('b');
    return destaque ? getComputedStyle(destaque).color : 'currentColor';
  }

  /** O canto esquerdo da frase dentro da tela */
  esquerda(tela: DOMRect) {
    return this.el.getBoundingClientRect().left - tela.left;
  }

  /** Lê as letras no lugar exato em que estão e devolve um ponto por pedaço */
  pedacos(tela: DOMRect): Pedacos | null {
    const els = [...this.el.querySelectorAll<HTMLElement>('.palavra')];
    if (!els.length || !tela.width) return null;
    const caixas = els.map((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return { x: left - tela.left, y: top - tela.top, width, height };
    });
    const x0 = Math.min(...caixas.map((c) => c.x)) - 8;
    const y0 = Math.min(...caixas.map((c) => c.y)) - 8;
    const w = Math.max(...caixas.map((c) => c.x + c.width)) - x0 + 8;
    const h = Math.max(...caixas.map((c) => c.y + c.height)) - y0 + 8;
    if (w <= 16 || h <= 16) return null;

    const escala = 2;
    const rascunho = document.createElement('canvas');
    rascunho.width = Math.ceil(w * escala);
    rascunho.height = Math.ceil(h * escala);
    const ctx = rascunho.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.scale(escala, escala);
    ctx.fillStyle = '#fff';

    const lista: Pedaco[] = [];
    let lado = 1;
    els.forEach((el, i) => {
      const letra = getComputedStyle(el);
      const { x, y, width, height } = caixas[i];
      lado = Math.max(1, parseFloat(letra.fontSize) / 29);
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${letra.fontStyle} ${letra.fontWeight} ${letra.fontSize} ${letra.fontFamily}`;
      // o Safari antigo não tem: as letras saem um pouco mais soltas, e só
      if ('letterSpacing' in ctx && letra.letterSpacing !== 'normal') {
        ctx.letterSpacing = letra.letterSpacing;
      }
      const texto = el.textContent ?? '';
      const { fontBoundingBoxAscent: sobe, fontBoundingBoxDescent: desce } =
        ctx.measureText(texto);
      ctx.fillText(texto, x - x0, y - y0 + (height - sobe - desce) / 2 + sobe);

      const { data } = ctx.getImageData(0, 0, rascunho.width, rascunho.height);
      const forte = !!el.closest('b');
      const ate = Math.min(
        w,
        x - x0 + width + 8,
        x - x0 + (this.vista[i] ?? Infinity)
      );
      for (let py = 0; py < h; py += lado) {
        for (let px = Math.max(0, x - x0 - 8); px < ate; px += lado) {
          const linha = Math.floor(py * escala) * rascunho.width;
          if (data[(linha + Math.floor(px * escala)) * 4 + 3] <= 120) continue;
          lista.push({
            x: px + x0,
            y: py + y0,
            forte,
            onde: px / w,
            a: Math.random(),
            b: Math.random(),
            c: Math.random(),
            sai: 0,
          });
        }
      }
    });
    return { lista, lado, x: x0, largura: w };
  }
}
