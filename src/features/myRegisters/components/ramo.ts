import { areaQueRola } from '../../../utils/rolagem';
import { APARELHO_FRACO } from '../../../utils/movimento';

/**
 * O ramo das inscrições: a linha que serpenteia entre os ingressos e cresce com
 * a rolagem, com ingressinhos no lugar das folhas e um nó na cor de cada evento.
 *
 * O desenho é todo daqui, num SVG que o React não toca; do lado de lá ficam só
 * a lista e os ingressos. Cada item da lista recebe `--p` (0 a 1): quanto ele
 * já apareceu — é o CSS que decide o que isso muda.
 */

/** Um ponto da linha e quanto de linha já passou até ele */
type Passo = { x: number; y: number; andado: number };
type No = {
  x: number;
  y: number;
  ate: number;
  estilo: string;
  el?: SVGElement;
};
type Folha = {
  x: number;
  y: number;
  giro: number;
  escala: number;
  fase: number;
  el?: SVGElement;
};
type Desenho = {
  linha: SVGPathElement;
  ponta: SVGCircleElement;
  passos: Passo[];
  comprimento: number;
  folhas: Folha[];
  nos: No[];
  fim: number;
};

const PASSOS_POR_CURVA = 40;
/** Com a linha num canto estreito (celular), os ingressinhos encolhem */
const CANTO_ESTREITO = 80;
/** Entre um quadro e outro, quando só as folhas balançam */
const INTERVALO_DO_BALANCO = 1000 / 31;

const FOLHA =
  '<path class="cabo" d="M0 0h7"/>' +
  '<path class="papel" d="M9.500 -10h12.300a2.200 2.200 0 0 0 4.400 0h8.300a3 3 0 0 1 3 3v14a3 3 0 0 1 -3 3h-8.300a2.200 2.200 0 0 0 -4.400 0h-12.300a3 3 0 0 1 -3 -3v-14a3 3 0 0 1 3 -3z"/>' +
  '<path class="picote" d="M24 -5.500v11.500"/>' +
  '<path class="estrela" d="M15 -4.200l1.300 2.700 2.900.400 -2.100 2 .500 2.900 -2.600 -1.400 -2.600 1.400.500 -2.900 -2.100 -2 2.900 -.400z"/>';

const entre0e1 = (v: number) => Math.max(0, Math.min(1, v));
const macio = (v: number) => v * v * (3 - 2 * v);

export class Ramo {
  private area: HTMLElement;
  private menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  private tamanho = new ResizeObserver(() => {
    this.desenho = null;
    this.acorda();
  });
  private vista = new IntersectionObserver(([entrada]) => {
    this.visivel = entrada.isIntersecting;
    this.acorda();
  });

  private pedido = 0;
  private visivel = true;
  private ultimo = 0;
  /** Até onde a linha já desceu */
  private ponta = 0;
  private desenho: Desenho | null = null;

  constructor(
    private lista: HTMLElement,
    private svg: SVGSVGElement
  ) {
    this.area = areaQueRola(lista);
    this.area.addEventListener('scroll', this.acorda, { passive: true });
    this.menosMovimento.addEventListener('change', this.acorda);
    this.tamanho.observe(lista);
    this.vista.observe(lista);
    this.acorda();
  }

  destroi() {
    cancelAnimationFrame(this.pedido);
    this.visivel = false;
    this.area.removeEventListener('scroll', this.acorda);
    this.menosMovimento.removeEventListener('change', this.acorda);
    this.tamanho.disconnect();
    this.vista.disconnect();
  }

  private acorda = () => {
    if (this.pedido || !this.visivel) return;
    this.pedido = requestAnimationFrame(this.quadro);
  };

  /** A curva passa pelo nó de cada ingresso e pelo meio dos títulos */
  private desenha(): Desenho {
    const { lista, svg } = this;
    const largura = lista.offsetWidth;
    const itens = [...lista.children] as HTMLElement[];
    // a largura do canto da linha, com os ingressos de um lado só; sem ela, os
    // ingressos vão dos dois lados e a linha desce pelo meio
    const canto =
      parseFloat(getComputedStyle(lista).getPropertyValue('--canto')) || 0;
    const estreito = !!canto && canto < CANTO_ESTREITO;
    const meio = canto ? canto * (estreito ? 0.52 : 0.44) : largura / 2;
    const desvio = canto * (estreito ? 0.22 : 0.27);

    const pontos: [number, number][] = [[meio, -26]];
    const nos: No[] = [];
    const titulos: [number, number][] = [];
    let recortes = '';

    itens.forEach((item) => {
      const { offsetTop: y, offsetHeight: altura } = item;
      const { tipo } = item.dataset;
      if (tipo === 'ingresso') {
        const direita = nos.length % 2 === 1;
        const x = canto
          ? meio + (direita ? desvio : -desvio)
          : direita
            ? item.offsetLeft - 26
            : item.offsetWidth + 26;
        const ate = canto || (direita ? item.offsetLeft : item.offsetWidth);
        pontos.push([x, y + 52]);
        nos.push({
          x,
          y: y + 52,
          ate,
          estilo: item.getAttribute('style') ?? '',
        });
      } else if (!canto && tipo !== 'fim') {
        pontos.push([meio, y + altura / 2]);
        titulos.push([y - 34, y + altura + 8]);
        // a linha passa por trás do título: some na altura dele
        const filho = item.firstElementChild as HTMLElement | null;
        if (tipo === 'titulo' && filho) {
          const alto = y + filho.offsetTop;
          recortes += `M0 ${alto}H${largura}V${alto + filho.offsetHeight}H0z`;
        }
      }
    });
    const fim = lista.offsetHeight - 36;
    pontos.push([meio, fim]);

    let caminho = `M${pontos[0]}`;
    const passos: Passo[] = [];
    let comprimento = 0;
    for (let i = 1; i < pontos.length; i++) {
      const [x0, y0] = pontos[i - 1];
      const [x1, y1] = pontos[i];
      const h = (y1 - y0) / 2;
      caminho += `C${x0} ${y0 + h} ${x1} ${y1 - h} ${x1} ${y1}`;
      for (let k = passos.length ? 1 : 0; k <= PASSOS_POR_CURVA; k++) {
        const t = k / PASSOS_POR_CURVA;
        const u = 1 - t;
        const [a, b, c, d] = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
        const x = (a + b) * x0 + (c + d) * x1;
        const y = a * y0 + b * (y0 + h) + c * (y1 - h) + d * y1;
        const antes = passos[passos.length - 1];
        if (antes) comprimento += Math.hypot(x - antes.x, y - antes.y);
        passos.push({ x, y, andado: comprimento });
      }
    }

    const folhas: Folha[] = [];
    let grupos = '';
    let k = 1;
    for (
      let andado = 60, n = 0;
      andado < comprimento - 40;
      andado += estreito ? 74 : 62, n++
    ) {
      while (k < passos.length - 1 && passos[k].andado < andado) k++;
      const [a, b] = [passos[k - 1], passos[k]];
      // nada em cima de um nó nem do título
      if (nos.some((no) => Math.abs(no.y - b.y) < 26)) continue;
      if (titulos.some(([de, ate]) => b.y > de && b.y < ate)) continue;
      const perto = nos.reduce(
        (melhor, no) =>
          Math.abs(no.y - b.y) < Math.abs(melhor.y - b.y) ? no : melhor,
        nos[0]
      );
      folhas.push({
        x: b.x,
        y: b.y,
        giro:
          (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI +
          (n % 2 ? -62 : 62),
        escala: (estreito ? 0.64 : 1.12) * (0.82 + ((n * 37) % 10) / 28),
        fase: n * 1.7,
      });
      grupos += `<g class="folha tom${n % 3}" transform="scale(0)" style="${perto?.estilo ?? ''}">${FOLHA}</g>`;
    }
    nos.forEach(({ x, y, ate, estilo }) => {
      grupos += `<g class="no" style="${estilo}"><path class="galho" d="M${x} ${y}H${ate}"/><circle class="miolo" cx="${x}" cy="${y}" r="8"/><circle class="anel" cx="${x}" cy="${y}" r="10.500"/></g>`;
    });

    svg.innerHTML = `<clipPath id="fora-dos-titulos"><path clip-rule="evenodd" d="M-60 -60H${largura + 60}V${fim + 60}H-60z${recortes}"/></clipPath><g clip-path="url(#fora-dos-titulos)"><path class="rastro" d="${caminho}"/><path class="linha" d="${caminho}" stroke-dasharray="${comprimento}" stroke-dashoffset="${comprimento}"/><circle class="ponta" r="6.500"/></g>${grupos}`;
    svg
      .querySelectorAll<SVGElement>('.folha')
      .forEach((el, i) => (folhas[i].el = el));
    svg
      .querySelectorAll<SVGElement>('.no')
      .forEach((el, i) => (nos[i].el = el));

    return {
      linha: svg.querySelector('.linha') as SVGPathElement,
      ponta: svg.querySelector('.ponta') as SVGCircleElement,
      passos,
      comprimento,
      folhas,
      nos,
      fim,
    };
  }

  private quadro = (ms: number) => {
    this.pedido = 0;
    if (!this.visivel) return;
    const calmo = APARELHO_FRACO || this.menosMovimento.matches;
    const desenho = this.desenho ?? (this.desenho = this.desenha());
    const { fim, nos } = desenho;

    const altura = this.area.clientHeight;
    const topo =
      this.lista.getBoundingClientRect().top -
      this.area.getBoundingClientRect().top;
    const resto = this.area.scrollHeight - altura;
    const rolado = resto > 48 ? entre0e1(this.area.scrollTop / resto) : 1;
    // o primeiro ingresso já nasce aceso; no fim da página a linha se completa
    const alvo =
      calmo || rolado > 0.995
        ? fim
        : Math.min(
            fim,
            Math.max(
              0,
              altura * (0.68 + 0.28 * rolado) - topo,
              nos[0] ? Math.min(nos[0].y + 156, altura - 24 - topo) : 0
            )
          );

    const parado = this.ponta === alvo;
    const passou = ms - this.ultimo;
    if (parado && !calmo && passou < INTERVALO_DO_BALANCO) {
      return this.acorda();
    }
    this.ultimo = ms;
    this.ponta = calmo
      ? fim
      : this.ponta +
        (alvo - this.ponta) * (1 - 0.91 ** (Math.min(50, passou) / 16.7));
    if (Math.abs(alvo - this.ponta) < 0.4) this.ponta = alvo;

    this.anda(desenho, ms / 1000, calmo, topo, altura);
    if (!parado || calmo) this.acende(desenho);
    if (!calmo) this.acorda();
  };

  /** A linha até a ponta, e as folhas que estão à vista */
  private anda(
    { linha, ponta, passos, comprimento, folhas, fim }: Desenho,
    segundos: number,
    calmo: boolean,
    topo: number,
    altura: number
  ) {
    let a = 1;
    let b = passos.length - 1;
    while (a < b) {
      const m = (a + b) >> 1;
      if (passos[m].y < this.ponta) a = m + 1;
      else b = m;
    }
    const [de, para] = [passos[a - 1], passos[a]];
    const parte = entre0e1((this.ponta - de.y) / (para.y - de.y || 1));
    const andado = de.andado + (para.andado - de.andado) * parte;
    linha.style.strokeDashoffset = (comprimento - andado).toFixed(1);
    ponta.setAttribute(
      'transform',
      `translate(${(de.x + (para.x - de.x) * parte).toFixed(1)} ${(de.y + (para.y - de.y) * parte).toFixed(1)})`
    );

    folhas.forEach(({ x, y, giro, escala, fase, el }) => {
      if (y + topo < -60 || y + topo > altura + 60) return;
      const n = macio(
        entre0e1((this.ponta - y) / Math.max(1, Math.min(130, fim - y - 4)))
      );
      const balanco = calmo ? 0 : Math.sin(segundos * 0.9 + fase) * 4;
      el?.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(giro + (1 - n) * 50 + balanco).toFixed(2)}) scale(${(n * escala).toFixed(3)})`
      );
    });
  }

  /** Os nós e os itens da lista por onde a linha já passou */
  private acende({ nos, fim }: Desenho) {
    nos.forEach(({ x, y, el }) => {
      const n = macio(entre0e1((this.ponta - y + 6) / 60));
      const escala = 0.65 + 0.35 * n;
      el?.setAttribute('opacity', (0.28 + 0.72 * n).toFixed(2));
      el?.setAttribute(
        'transform',
        `translate(${(x * (1 - escala)).toFixed(1)} ${(y * (1 - escala)).toFixed(1)}) scale(${escala.toFixed(3)})`
      );
    });
    ([...this.lista.children] as HTMLElement[]).forEach((item) => {
      const { tipo } = item.dataset;
      const ingresso = tipo === 'ingresso';
      const p = entre0e1(
        tipo === 'fim'
          ? (this.ponta - fim + 60) / 50
          : (this.ponta - item.offsetTop - (ingresso ? 14 : 4)) /
              (ingresso ? 190 : 110)
      );
      item.style.setProperty('--p', macio(p).toFixed(3));
      item.classList.toggle('chegou', p === 1);
    });
  }
}
