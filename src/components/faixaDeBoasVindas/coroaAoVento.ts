import {
  casarPontos,
  COR_DAS_PECAS,
  CRUZAMENTOS,
  Figura,
  FIGURAS,
  Ponto,
} from '../coroa/figuras';
import {
  empurrado,
  limitar,
  novosGraos,
  pintaGraos,
  poeGrao,
  sopro,
} from '../coroa/vento';
import { PAPEL } from '../../themes/cores';
import { APARELHO_FRACO } from '../../utils/movimento';

type Peca = {
  de: Ponto[];
  para: Ponto[];
  agora: Ponto[];
  opacidade: number;
  opacidadeDe: number;
  opacidadePara: number;
};
type Poeira = { x: number; y: number; camada: 0 | 1 | 2; ritmo: number };

/** Segundos que a marca fica antes de virar a figura da página */
const TEMPO_DA_MARCA = 3.2;
/**
 * Entre um quadro e outro, só com a brisa: 30 por segundo bastam para um vento
 * leve, e a faixa fica na tela o tempo todo.
 */
const INTERVALO_NA_BRISA = 1000 / 31;
/** Abaixo desta largura a figura vai para o canto de cima */
const LARGURA_DE_CELULAR = 600;

/**
 * O fundo da faixa de boas-vindas: a poeira corre com o vento e a coroa da
 * marca se transforma na figura da página.
 *
 * O laço dorme fora da tela e com a aba escondida; com "menos movimento" ligado
 * no aparelho, desenha uma vez, já na figura final.
 */
export class CoroaAoVento {
  private ctx: CanvasRenderingContext2D;
  private menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  private pedido = 0;
  private visivel = true;
  private tamanho = new ResizeObserver(() => this.acorda());
  private vista = new IntersectionObserver(([entrada]) => {
    this.visivel = entrada.isIntersecting;
    this.acorda();
  });

  private t = 0;
  private ultimo = 0;
  private rajada = { inicio: 0, duracao: 1.7 };
  private embalo = 0;
  private transformou = false;
  private poeira: Poeira[] = [];
  private pecas: Peca[];

  constructor(
    private tela: HTMLCanvasElement,
    private figura: Figura
  ) {
    this.ctx = tela.getContext('2d') as CanvasRenderingContext2D;
    // as peças entram voando, cada uma de um canto à esquerda
    this.pecas = FIGURAS.purim.map(({ pontos, visivel }, i) => {
      const de = pontos.map(([x, y]): Ponto => [
        x * 0.6 - [620, 820, 720, 600, 700, 800][i],
        y * 0.6 + [40, -50, -90, 30, -60, 10][i],
      ]);
      return {
        de,
        para: pontos,
        agora: de,
        opacidade: 0,
        opacidadeDe: 0,
        opacidadePara: visivel,
      };
    });
    this.tamanho.observe(tela);
    this.vista.observe(tela);
    this.menosMovimento.addEventListener('change', this.acorda);
    this.acorda();
  }

  /** Troca a figura da página; se a marca ainda está na tela, espera por ela */
  muda(figura: Figura) {
    if (figura === this.figura) return;
    this.figura = figura;
    if (this.transformou) this.venta();
    this.acorda();
  }

  /** Um pé de vento: as peças balançam e voltam para o lugar */
  sopra() {
    if (this.transformou && !this.parado) this.venta();
  }

  destroi() {
    cancelAnimationFrame(this.pedido);
    this.visivel = false;
    this.tamanho.disconnect();
    this.vista.disconnect();
    this.menosMovimento.removeEventListener('change', this.acorda);
  }

  private get parado() {
    return APARELHO_FRACO || this.menosMovimento.matches;
  }

  private acorda = () => {
    if (this.pedido || !this.visivel) return;
    // sem isto, o tempo dormindo entraria inteiro no próximo quadro
    this.ultimo = 0;
    this.pedido = requestAnimationFrame(this.quadro);
  };

  private venta() {
    this.rajada = { inicio: this.t, duracao: 1.4 };
    FIGURAS[this.figura].forEach(({ pontos, visivel }, i) => {
      const peca = this.pecas[i];
      peca.de = peca.agora;
      peca.opacidadeDe = peca.opacidade;
      peca.opacidadePara = visivel;
      peca.para = casarPontos(peca.de, pontos);
    });
  }

  private quadro = (ms: number) => {
    this.pedido = 0;
    if (!this.visivel) return;
    const { parado } = this;
    const passou = this.ultimo ? ms - this.ultimo : 1000 / 60;
    const momento = (this.t - this.rajada.inicio) / this.rajada.duracao;
    if (momento > 1 && passou < INTERVALO_NA_BRISA && !parado) {
      this.pedido = requestAnimationFrame(this.quadro);
      return;
    }
    this.ultimo = ms;
    const dt = Math.min(0.1, passou / 1000);
    this.t += dt;
    if (!this.transformou && (parado || this.t > TEMPO_DA_MARCA)) {
      this.transformou = true;
      this.venta();
    }

    const { clientWidth: W, clientHeight: H } = this.tela;
    if (!W || !H) return;
    const densidade = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(W * densidade);
    const h = Math.round(H * densidade);
    if (this.tela.width !== w || this.tela.height !== h) {
      this.tela.width = w;
      this.tela.height = h;
    }
    this.ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
    this.ctx.clearRect(0, 0, W, H);

    const q = (this.t - this.rajada.inicio) / this.rajada.duracao;
    const forca = parado ? 0 : sopro(q);
    this.embalo += parado ? 0 : dt * (1 + forca * 2);
    this.desenhaPoeira(W, H, parado ? 0 : dt, forca);
    this.desenhaCoroa(W, H, parado, parado ? 1 : empurrado(q));

    if (!parado) this.pedido = requestAnimationFrame(this.quadro);
  };

  private desenhaPoeira(W: number, H: number, dt: number, forca: number) {
    const quantos = Math.round((W * H) / 2600);
    if (this.poeira.length !== quantos) {
      this.poeira = Array.from({ length: quantos }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        camada: (i % 3) as 0 | 1 | 2,
        ritmo: 0.7 + Math.random() * 0.6,
      }));
    }
    const graos = novosGraos();
    const largura = W + 240;
    this.poeira.forEach((p) => {
      const velocidade = [16, 28, 46][p.camada] * p.ritmo * (1 + forca * 15);
      const inclinacao =
        Math.sin(p.y * 4 + this.embalo * 0.35 + p.x * 3) *
        0.22 *
        (1 - forca * 0.6);
      p.x = (p.x + (velocidade * dt) / largura) % 1;
      p.y = (((p.y + (velocidade * inclinacao * dt) / H) % 1) + 1) % 1;
      poeGrao(
        graos[p.camada],
        p.x * largura - 120,
        p.y * H,
        [0.9, 1.4, 2.1][p.camada] * p.ritmo,
        Math.min(120, velocidade * 0.1 * limitar(forca * 1.6)),
        inclinacao,
        inclinacao * 1.3
      );
    });
    pintaGraos(this.ctx, graos, PAPEL, 0.9);

    // a poeira fica mais rala do lado do texto
    const { ctx } = this;
    ctx.globalCompositeOperation = 'destination-out';
    const veu = ctx.createLinearGradient(0, 0, W * 0.55, 0);
    veu.addColorStop(0, 'rgba(0,0,0,.6)');
    veu.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = veu;
    ctx.fillRect(0, 0, W * 0.55, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Onde a figura fica: à direita, ou no canto de cima em telas estreitas */
  private lugar(W: number, H: number) {
    if (W < 310) return { x: W - 54, y: 66, escala: 0.25 };
    if (W < LARGURA_DE_CELULAR) return { x: W - 62, y: 66, escala: 0.27 };
    return {
      x: W - Math.max(170, W * 0.16),
      y: H * 0.51,
      escala: Math.min(0.66, H / 330),
    };
  }

  private desenhaCoroa(W: number, H: number, parado: boolean, parte: number) {
    const { ctx, pecas } = this;
    const { x, y, escala } = this.lugar(W, H);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(escala, escala);

    const formas = pecas.map((peca, i) => {
      const arrasto =
        parado || !this.transformou
          ? 0
          : Math.sin(Math.PI * parte) * [12, 28, 20, 36, 44, 50][i];
      const dy = parado ? 0 : Math.sin(this.embalo * 0.9 + i * 1.3) * 1.2;
      peca.opacidade =
        peca.opacidadeDe +
        (peca.opacidadePara - peca.opacidadeDe) * limitar(parte * 1.6);
      peca.agora = peca.para.map(([px, py], j): Ponto => {
        const [x0, y0] = peca.de[j];
        return [x0 + (px - x0) * parte + arrasto, y0 + (py - y0) * parte];
      });
      const forma = new Path2D();
      peca.agora.forEach(([px, py], j) =>
        j ? forma.lineTo(px, py + dy) : forma.moveTo(px, py + dy)
      );
      forma.closePath();
      return forma;
    });

    const pinta = (i: number, cor: string, recortes: number[] = []) => {
      ctx.save();
      ctx.globalAlpha = Math.min(
        ...[i, ...recortes].map((r) => pecas[r].opacidade)
      );
      recortes.forEach((r) => ctx.clip(formas[r]));
      ctx.fillStyle = cor;
      ctx.fill(formas[i]);
      ctx.restore();
    };
    COR_DAS_PECAS.forEach((cor, i) => pinta(i, cor));
    CRUZAMENTOS.forEach(([i, cor, recortes]) => pinta(i, cor, recortes));
    [3, 4, 5].forEach((i) => pinta(i, PAPEL));
    ctx.restore();
  }
}
