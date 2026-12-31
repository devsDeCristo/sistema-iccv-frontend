import {
  ALTURA_DA_FOLHA,
  FIGURAS,
  LARGURA_DA_FOLHA,
  NomeDaFigura,
} from './figuras';
import { APARELHO_FRACO } from '../../utils/movimento';

/** Quanto dura cada figura, do vento que traz ao que leva, em segundos */
const DURACAO = 6.8;
/** O instante em que a figura está pronta: o que mostra quem pediu menos movimento */
const PRONTA = 3.4;

const entre0e1 = (v: number) => Math.max(0, Math.min(1, v));
const sortear = Math.random;

type Grao = {
  /** Três sorteios fixos do grão: atraso, desvio e brilho */
  a: number;
  b: number;
  c: number;
  raio: number;
  cor: number;
};
type Solto = Grao & { x?: number };

/** Um ponto da silhueta para cada grão; a borda pesa mais, para o contorno ler */
function pontosDaFigura(nome: NomeDaFigura, quantos: number) {
  const folha = document.createElement('canvas');
  folha.width = LARGURA_DA_FOLHA;
  folha.height = ALTURA_DA_FOLHA;
  const g = folha.getContext('2d', { willReadFrequently: true })!;
  FIGURAS[nome](g);
  const { data } = g.getImageData(0, 0, LARGURA_DA_FOLHA, ALTURA_DA_FOLHA);
  const cheio = (x: number, y: number) =>
    data[(y * LARGURA_DA_FOLHA + x) * 4 + 3] > 128;

  const pontos: [number, number][] = [];
  for (let y = 0; y < ALTURA_DA_FOLHA; y += 2) {
    for (let x = 0; x < LARGURA_DA_FOLHA; x += 2) {
      if (!cheio(x, y)) continue;
      const naBorda =
        !cheio(x + 3, y) ||
        !cheio(x - 3, y) ||
        !cheio(x, y + 3) ||
        !cheio(x, y - 3);
      for (let i = 0; i < (naBorda ? 5 : 1); i++) pontos.push([x, y]);
    }
  }
  return Array.from({ length: quantos }, () => {
    const [x, y] = pontos[Math.floor(sortear() * pontos.length)];
    return [
      x - LARGURA_DA_FOLHA / 2 + (sortear() - 0.5) * 2,
      y - ALTURA_DA_FOLHA / 2 + (sortear() - 0.5) * 2,
    ];
  });
}

const grao = (raio: number, cores: number[]): Grao => {
  const sorteio = sortear();
  return {
    a: sortear(),
    b: sortear(),
    c: sortear(),
    raio,
    cor: cores.findIndex((ate) => sorteio < ate),
  };
};

interface Cena {
  tela: HTMLCanvasElement;
  figuras: NomeDaFigura[];
  /** Quanto a figura pode crescer, em relação à folha */
  escalaMaxima: number;
}

/**
 * Grãos que chegam no vento, formam uma figura, respiram e são levados, para
 * a próxima se formar. Só anda enquanto está na tela. Devolve como parar.
 */
export function montarPoeira({ tela, figuras, escalaMaxima }: Cena) {
  const lugar = tela.parentElement!;
  const pincel = tela.getContext('2d')!;
  const parada =
    APARELHO_FRACO || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const estilo = getComputedStyle(tela);
  const cores = ['--grao1', '--grao2', '--grao3'].map((nome) =>
    estilo.getPropertyValue(nome).trim()
  );
  // metade no celular: lá o desenho é menor e o aparelho, mais fraco
  const quantos = window.innerWidth < 700 ? 1500 : 2600;
  const graos = Array.from({ length: quantos }, () =>
    grao(0.75 + sortear() ** 3 * 1.7, [0.6, 0.86, 1])
  );
  const soltos: Solto[] = Array.from({ length: 90 }, () =>
    grao(0.6 + sortear() * 1.3, [0.6, 1])
  );
  const pontos = figuras.map((nome) => pontosDaFigura(nome, quantos));

  let [largura, altura, escala] = [0, 0, 1];
  let tempo = 0;

  /** Onde o grão está no instante, e quanto aparece */
  const ondeEsta = (p: Grao, i: number, t: number) => {
    const alvo = pontos[Math.floor(t / DURACAO) % pontos.length][i];
    const s = t % DURACAO;
    const daEsquerda = alvo[0] / LARGURA_DA_FOLHA + 0.5;
    const chegando = entre0e1((s - daEsquerda * 0.55 - p.a * 0.5) / 1.5);
    const chegou = 1 - (1 - chegando) ** 4;
    const saindo = entre0e1(
      (s - (DURACAO - 1.75) - daEsquerda * 0.5 - p.b * 0.35) / 1.15
    );
    const saiu = saindo * saindo * (1.6 - 0.6 * saindo);
    return [
      largura / 2 +
        alvo[0] * escala -
        (1 - chegou) * largura * (0.3 + p.b * 0.45) +
        saiu * largura * (0.28 + p.a * 0.5) +
        Math.sin(t * 1.1 + p.a * 6.3) * 1.3 * chegou,
      altura / 2 +
        4 +
        alvo[1] * escala +
        (1 - chegou) *
          ((p.c - 0.5) * altura * 0.75 +
            Math.sin(chegando * 5 + p.a * 4) * 16) +
        saiu * ((p.c - 0.6) * altura * 0.62) +
        Math.sin(saiu * 5 + p.b * 6) * 12 * saiu +
        Math.cos(t * 0.9 + p.c * 6.3) * 1.3 * chegou,
      chegou ** 1.5 * (1 - saindo) ** 1.3,
    ];
  };

  const risco = (p: Grao, x1: number, y1: number, x2: number, y2: number) => {
    pincel.strokeStyle = cores[p.cor];
    pincel.lineWidth = p.raio * 2;
    pincel.beginPath();
    pincel.moveTo(x1, y1);
    // o ponto parado também precisa de um risco, mesmo que mínimo
    pincel.lineTo(x2 + 0.01, y2);
    pincel.stroke();
  };

  const pintar = (t: number, passou: number) => {
    pincel.clearRect(0, 0, largura, altura);
    pincel.lineCap = 'round';
    const s = t % DURACAO;
    // a rajada que traz e a que leva
    const rajada =
      Math.exp(-(((s - DURACAO + 0.7) / 0.6) ** 2)) +
      Math.exp(-(((s - 0.5) / 0.6) ** 2));

    soltos.forEach((p) => {
      const passo = 9 + p.a * 14;
      p.x ??= p.b * (largura + 40);
      p.x += passo * passou * (1 + rajada * 16);
      if (p.x > largura + 40) p.x = -40;
      const y = p.c * altura + Math.sin(t * 0.5 + p.a * 6.3) * 12;
      pincel.globalAlpha = 0.16 + p.b * 0.24;
      risco(p, p.x - rajada * passo * 0.9, y, p.x, y);
    });
    graos.forEach((p, i) => {
      const [x, y, aparece] = ondeEsta(p, i, t);
      if (aparece < 0.02) return;
      const [antesX, antesY] = passou
        ? ondeEsta(p, i, Math.max(t - s, t - 0.045))
        : [x, y];
      pincel.globalAlpha = aparece * (0.62 + p.c * 0.38);
      risco(p, antesX, antesY, x, y);
    });
    pincel.globalAlpha = 1;
  };

  const medir = () => {
    largura = lugar.clientWidth;
    altura = tela.clientHeight;
    if (!largura || !altura) return;
    const densidade = Math.min(2, window.devicePixelRatio || 1);
    tela.width = largura * densidade;
    tela.height = altura * densidade;
    pincel.setTransform(densidade, 0, 0, densidade, 0, 0);
    escala = Math.min(
      escalaMaxima,
      (largura - 60) / LARGURA_DA_FOLHA,
      (altura - 190) / (ALTURA_DA_FOLHA - 10)
    );
    pintar(parada ? PRONTA : tempo, 0);
  };
  const tamanho = new ResizeObserver(medir);
  tamanho.observe(lugar);
  if (parada) return () => tamanho.disconnect();

  let quadro = 0;
  let ultimo = 0;
  const andar = (agora: number) => {
    const passou = Math.max(0, Math.min(0.05, (agora - ultimo) / 1000));
    ultimo = agora;
    tempo += passou;
    pintar(tempo, passou);
    quadro = requestAnimationFrame(andar);
  };
  const naTela = new IntersectionObserver((entradas) => {
    cancelAnimationFrame(quadro);
    if (!entradas[entradas.length - 1].isIntersecting) return;
    ultimo = performance.now();
    quadro = requestAnimationFrame(andar);
  });
  naTela.observe(lugar);

  return () => {
    cancelAnimationFrame(quadro);
    tamanho.disconnect();
    naTela.disconnect();
  };
}
