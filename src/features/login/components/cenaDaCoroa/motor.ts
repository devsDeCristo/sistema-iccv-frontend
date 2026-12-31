import { COR_DA_MARCA } from '../../../../themes/cores';
import {
  casarPontos,
  COR_DAS_PECAS,
  CRUZAMENTOS,
  Figura,
  FIGURAS,
  Ponto,
  VOLTA,
} from '../../../../components/coroa/figuras';
import { Cor, DETALHES_NO_CLARO, Frase, FRASES, PAPEL_RGB } from './frases';
import { FraseDaCena, Pedaco, Pedacos } from './frase';
import {
  empurrado,
  limitar,
  momentoDe,
  novosGraos,
  pintaGraos,
  poeGrao,
  sopro,
} from '../../../../components/coroa/vento';
import { APARELHO_FRACO } from '../../../../utils/movimento';

export type EstadoDaCena = {
  figura: Figura;
  /** No lugar da frase da figura; a mesma referência enquanto não mudar */
  frase?: Frase;
  /** A figura fica só o seu tempo e chama a próxima */
  contando: boolean;
  /** A pessoa entrou: a marca toma a tela, no lugar do formulário */
  entrou: boolean;
  /** Há nomes no pé da cena: a poeira abre espaço para eles */
  comNomes: boolean;
  /** O que está escrito no crachá, enquanto a pessoa digita */
  nomeNoCracha: string;
  parado: boolean;
  escuro: boolean;
};

type PecaViva = {
  de: Ponto[];
  para: Ponto[];
  agora: Ponto[];
  opacidade: number;
  opacidadeDe: number;
  opacidadePara: number;
};

/** O grão de poeira que corre no fundo; posição de 0 a 1 */
type Poeira = { x: number; y: number; camada: 0 | 1 | 2; ritmo: number };

type Fuga = { pedacos: Pedacos; comecou: number; duracao: number; cor: string };

/** O maior passo de tempo, em segundos: aba que volta do fundo não dá salto */
const PASSO_MAXIMO = 1.5;
const TEMPO_DA_MARCA = 5;
export const TEMPO_DA_FIGURA = 5.8;
/** Abaixo desta largura a cena é a faixa de cima, e não a coluna da esquerda */
export const LARGURA_DE_COLUNA = 900;

/** O furo da fechadura, no cadeado */
const FURO: Cor = [21, 18, 30];

const escurecer = (hex: string) => {
  const canais = [1, 3, 5].map((i, n) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * [0.84, 0.76, 0.86][n])
  );
  return `rgb(${canais.join()})`;
};
const ESCURAS = new Map(
  [...COR_DAS_PECAS, ...CRUZAMENTOS.map(([, cor]) => cor)].map((cor) => [
    cor,
    escurecer(cor),
  ])
);

const caminhar = (de: number, para: number, parte: number) =>
  de + (para - de) * parte;

/**
 * Separa o nome desenhado em letras, para cada uma subir no seu tempo. O traço
 * é um só; os pedaços que ficam dentro de outro são os vazados (do P, do R).
 */
function separarLetras(traco: string) {
  const partes = (traco.match(/M[^M]+/g) ?? [])
    .map((d) => {
      const xs = (d.match(/-?\d+\.?\d*/g) ?? [])
        .map(Number)
        .filter((_, i) => i % 2 === 0);
      return { d, x1: Math.min(...xs), x2: Math.max(...xs) };
    })
    .sort((a, b) => b.x2 - b.x1 - (a.x2 - a.x1));
  const letras: typeof partes = [];
  partes.forEach((parte) => {
    const dona =
      parte.x2 - parte.x1 < 60 &&
      letras.find((l) => l.x1 < parte.x1 && l.x2 > parte.x2);
    if (dona) dona.d += parte.d;
    else letras.push({ ...parte });
  });
  return letras.sort((a, b) => a.x1 - b.x1).map(({ d }) => new Path2D(d));
}

/**
 * Desenha a cena da entrada num canvas: a coroa que se desmonta e vira as
 * partes do sistema, o vento que leva uma figura à outra, o nome e a frase.
 *
 * Fora do React de propósito: cada quadro muda dezenas de pontos, e passar isso
 * por estado redesenharia a tela inteira. O componente só avisa o que mudou
 * (`atualiza`) e o motor responde.
 *
 * O laço para sozinho quando não há mais o que mover (pausado, ou com "menos
 * movimento" ligado no aparelho) e com a aba escondida: o navegador não chama o
 * `requestAnimationFrame` dela.
 */
export class MotorDaCena {
  private quadroPedido = 0;
  private ctx: CanvasRenderingContext2D;
  private frase: FraseDaCena;
  private menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  private tamanho = new ResizeObserver(() => this.acorda());
  private estado: EstadoDaCena = {
    figura: 'purim',
    contando: false,
    entrou: false,
    comNomes: false,
    nomeNoCracha: '',
    parado: false,
    escuro: false,
  };

  private t = 0;
  private ultimo = 0;
  private W = 0;
  private H = 0;
  private densidade = 1;

  private figura: Figura | null = null;
  private primeira = true;
  /** Quando a figura de agora começou: é o que conta para a próxima */
  private desde = 0;
  /** O começo e a duração da troca: uma rajada de enquadramento não a reinicia */
  private troca = { inicio: 0, duracao: 1.9 };
  private pecas: PecaViva[];
  private corDosDetalhes: Cor[] = [PAPEL_RGB, PAPEL_RGB, PAPEL_RGB];
  private furo = 0;
  /** Quanto o telhado da casa e o nome no crachá aparecem, de 0 a 1 */
  private telhado = 0;
  private nomeEscrito = 0;
  private giro = { angulo: 0, velocidade: 0 };
  private tremeuEm = -9;

  private rajada = { inicio: 0, duracao: 1.9, sobra: 0 };
  private forca = 0;
  private brisa = 1;
  /** O caminho que o vento já fez: é o que ondula a poeira */
  private embalo = 0;
  private poeira: Poeira[] = [];

  private camera = { x: 0, y: 0, escala: 1 };
  private viagem = {
    de: { x: 0, y: 0, escala: 1 },
    destino: '',
    tela: '',
    inicio: -9,
    duracao: 1,
  };
  private ponteiro = { x: 0, y: 0, suaveX: 0, suaveY: 0 };
  /** Quanto o chão e o fundo dos nomes aparecem, de 0 a 1 */
  private naMarca = 1;
  private fundoLimpo = 1;

  private letras: Path2D[] = [];
  private letraVista: number[] = [];
  private nomeForca = 0;
  private nomeVisto = false;

  private fraseDeAgora: Frase | null = null;
  private fraseTopo = 0;
  private fraseEntra = 0;
  private fraseVista = false;
  private fraseSaiuEm: number | null = null;
  private escrevendo = false;
  private fuga: Fuga | null = null;

  constructor(
    private tela: HTMLCanvasElement,
    elDaFrase: HTMLElement,
    /** O painel do formulário: a figura fica no meio do que sobra da tela */
    private painel: HTMLElement,
    /** O traço do nome, o mesmo da marca oficial */
    tracoDoNome: string,
    private aoAcabarATempo: () => void
  ) {
    this.ctx = tela.getContext('2d') as CanvasRenderingContext2D;
    this.frase = new FraseDaCena(elDaFrase);
    this.letras = separarLetras(tracoDoNome);
    // as peças entram voando, cada uma de um canto à esquerda
    this.pecas = FIGURAS.purim.map(({ pontos }, i) => {
      const de = pontos.map(([x, y]): Ponto => [
        x * 0.6 - [560, 760, 660, 600, 700, 800][i],
        y * 0.6 + [50, -70, -150, 40, -90, 10][i],
      ]);
      return {
        de,
        para: pontos,
        agora: de,
        opacidade: 0,
        opacidadeDe: 0,
        opacidadePara: 0,
      };
    });
    this.tamanho.observe(tela);
    this.menosMovimento.addEventListener('change', this.acorda);
    this.acorda();
  }

  atualiza(estado: EstadoDaCena) {
    this.estado = estado;
    this.acorda();
  }

  /** Recomeça a contagem da figura de agora: a pessoa escolheu ou pausou */
  recomecaTempo() {
    this.desde = this.t;
  }

  /** Um campo com erro: a figura balança como quem diz não */
  treme() {
    this.tremeuEm = this.t;
    this.acorda();
  }

  /** O ponteiro na página, de -1 a 1: as peças acompanham de leve */
  aponta(x: number, y: number) {
    this.ponteiro.x = x;
    this.ponteiro.y = y;
    this.acorda();
  }

  destroi() {
    cancelAnimationFrame(this.quadroPedido);
    this.tamanho.disconnect();
    this.frase.limpa();
    this.menosMovimento.removeEventListener('change', this.acorda);
    this.aoAcabarATempo = () => undefined;
  }

  private acorda = () => {
    if (this.quadroPedido) return;
    // sem isto, o tempo dormindo entraria inteiro no próximo quadro
    this.ultimo = 0;
    this.quadroPedido = requestAnimationFrame(this.quadro);
  };

  private get reduzido() {
    return APARELHO_FRACO || this.menosMovimento.matches;
  }
  private get emFaixa() {
    return this.W < LARGURA_DE_COLUNA;
  }
  private get entrou() {
    return this.estado.entrou;
  }

  private quadro = (ms: number) => {
    this.quadroPedido = 0;
    const agora = ms / 1000;
    const dt = this.ultimo
      ? Math.min(PASSO_MAXIMO, agora - this.ultimo)
      : 1 / 60;
    this.ultimo = agora;
    this.t += dt;
    if (!this.medeTela()) return;

    const { figura } = this.estado;
    if (figura !== this.figura) this.trocaFigura(figura);
    this.contaTempo();

    this.enquadra();
    this.sopra(dt);
    this.move(dt);

    const { ctx, densidade } = this;
    ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    this.desenhaPoeira(dt);
    this.limpaAtrasDosTextos();
    this.desenhaChao();
    this.desenhaFigura(dt);
    this.desenhaNome();
    this.cuidaDaFrase();

    if (!this.emRepouso()) {
      this.quadroPedido = requestAnimationFrame(this.quadro);
    }
  };

  /** Falso quando a cena não está na página: não há o que desenhar */
  private medeTela() {
    const { tela } = this;
    this.W = tela.clientWidth;
    this.H = tela.clientHeight;
    if (!this.W || !this.H) return false;
    this.densidade = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(this.W * this.densidade);
    const h = Math.round(this.H * this.densidade);
    if (tela.width !== w || tela.height !== h) {
      tela.width = w;
      tela.height = h;
    }
    return true;
  }

  private emRepouso() {
    if (this.reduzido) return true;
    const { suaveX, suaveY, x, y } = this.ponteiro;
    return (
      this.estado.parado &&
      this.figura !== 'giro' &&
      this.brisa === 0 &&
      this.t - this.rajada.inicio > this.rajada.duracao + 1 &&
      this.t - this.tremeuEm > 1 &&
      !this.fuga &&
      this.fraseVista &&
      !this.escrevendo &&
      Math.abs(suaveX - x) + Math.abs(suaveY - y) < 0.01
    );
  }

  private contaTempo() {
    if (this.reduzido || !this.estado.contando) return;
    const duracao = this.figura === 'purim' ? TEMPO_DA_MARCA : TEMPO_DA_FIGURA;
    if (this.t - this.desde > duracao) {
      this.desde = this.t;
      this.aoAcabarATempo();
    }
  }

  private venta(duracao: number) {
    this.rajada = { inicio: this.t, duracao, sobra: this.forca };
  }

  private trocaFigura(nova: Figura) {
    this.primeira = this.figura === null;
    this.figura = nova;
    this.desde = this.t;
    this.venta(this.primeira ? 1.9 : 1.4);
    this.troca = { inicio: this.t, duracao: this.rajada.duracao };

    FIGURAS[nova].forEach(({ pontos, visivel }, i) => {
      const peca = this.pecas[i];
      peca.de = peca.agora;
      peca.opacidadeDe = peca.opacidade;
      peca.opacidadePara = visivel;

      peca.para = casarPontos(peca.de, pontos);
    });
  }

  /** Onde a figura fica e de que tamanho: ao entrar, ela vai ao meio da tela */
  private lugar() {
    const { W, H, emFaixa, entrou } = this;
    const marca = this.figura === 'purim';
    const coluna = emFaixa || entrou ? 0 : W - this.painel.offsetLeft;
    const x = (W - coluna) / 2;
    if (emFaixa) {
      if (entrou) return { x, y: H * 0.38, escala: 0.54 };
      return marca ? { x, y: 108, escala: 0.38 } : { x, y: 166, escala: 0.46 };
    }
    const cheia = this.escalaCheia(coluna);
    if (entrou) return { x, y: H * 0.38, escala: cheia * 0.74 };
    return marca
      ? { x, y: H * 0.4, escala: cheia * 0.74 }
      : { x, y: H * 0.43, escala: cheia };
  }

  private escalaCheia(coluna: number) {
    return Math.min(1.05, (this.W - coluna) / 760, this.H / 860);
  }

  private enquadra() {
    const lugar = this.lugar();
    const destino = [lugar.x, lugar.y, lugar.escala].join();
    const tela = `${this.W}x${this.H}`;
    const { viagem } = this;
    if (this.reduzido || viagem.tela !== tela) {
      // a janela mudou de tamanho: vai direto, sem viagem
      this.viagem = { de: lugar, destino, tela, inicio: -9, duracao: 1 };
    } else if (viagem.destino !== destino) {
      if (this.rajada.inicio !== this.t) this.venta(1.4);
      this.viagem = {
        de: { ...this.camera },
        destino,
        tela,
        inicio: this.t,
        duracao: this.rajada.duracao,
      };
    }
    const { de, inicio, duracao } = this.viagem;
    const parte = inicio < 0 ? 1 : empurrado((this.t - inicio) / duracao);
    this.camera = {
      x: caminhar(de.x, lugar.x, parte),
      y: caminhar(de.y, lugar.y, parte),
      escala: caminhar(de.escala, lugar.escala, parte),
    };
  }

  /** Brisa constante; a rajada nasce na troca e morre quando a figura assenta */
  private sopra(dt: number) {
    if (this.reduzido) {
      this.forca = 0;
      this.brisa = 0;
      return;
    }
    const { inicio, duracao, sobra } = this.rajada;
    const q = (this.t - inicio) / duracao;
    const girando = this.figura === 'giro' && q > 0.5 ? 0.85 : 0;
    this.forca = Math.min(
      1,
      Math.max(sopro(q), girando) + sobra * (1 - empurrado(q))
    );
    const alvo = this.estado.parado ? 0 : 1;
    this.brisa = caminhar(this.brisa, alvo, 1 - Math.exp(-dt * 3));
    if (!alvo && this.brisa < 0.01) this.brisa = 0;
    this.embalo += dt * (this.brisa + this.forca * 2);
  }

  /** O que se move sem ser pelo vento: ponteiro, giro da espera, transições */
  private move(dt: number) {
    const { ponteiro, giro, reduzido } = this;
    ponteiro.suaveX += (ponteiro.x - ponteiro.suaveX) * 0.06;
    ponteiro.suaveY += (ponteiro.y - ponteiro.suaveY) * 0.06;

    if (this.figura === 'giro' && !reduzido) {
      giro.velocidade += (3.4 - giro.velocidade) * Math.min(1, dt * 3);
      giro.angulo += giro.velocidade * dt;
    } else {
      // termina a volta em que estava, em vez de voltar tudo de uma vez
      giro.velocidade = 0;
      const inteira = Math.round(giro.angulo / VOLTA) * VOLTA;
      giro.angulo = caminhar(
        giro.angulo,
        inteira,
        reduzido ? 1 : Math.min(1, dt * 6)
      );
    }

    const marca = this.figura === 'purim';
    this.naMarca = reduzido
      ? +marca
      : limitar(this.naMarca + (marca ? 1 : -1) * dt * 2.5);
    this.fundoLimpo = caminhar(
      this.fundoLimpo,
      this.emFaixa || this.entrou || !this.estado.comNomes ? 0 : 1,
      reduzido ? 1 : 1 - Math.exp(-dt * 5)
    );
  }

  /** Para onde o vento sopra neste ponto: ondas largas que mudam com o tempo */
  private inclinacao(x: number, y: number, camada: number, altura = 0.34) {
    return (
      Math.sin(y * 0.007 + this.embalo * 0.35 + x * 0.0035) * altura +
      Math.sin(x * 0.009 - this.embalo * 0.5 + camada) * 0.16
    );
  }

  private get corDaPoeira() {
    return this.estado.escuro ? '#f5f0e7' : '#6a5a82';
  }
  private get corDasLetras() {
    return this.estado.escuro ? '#f5f0e7' : '#16131e';
  }

  private desenhaPoeira(dt: number) {
    const { W, H, emFaixa } = this;
    const quantos = Math.min(420, Math.round((W * H) / 3600));
    if (this.poeira.length !== quantos) {
      this.poeira = Array.from({ length: quantos }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        camada: (i % 3) as 0 | 1 | 2,
        ritmo: 0.7 + Math.random() * 0.6,
      }));
    }
    const margem = 140;
    const largura = W + 2 * margem;
    const altura = H + 40;
    const graos = novosGraos();
    const volta = (v: number) => ((v % 1) + 1) % 1;

    this.poeira.forEach((p) => {
      const velocidade =
        [26, 46, 78][p.camada] *
        p.ritmo *
        (this.brisa + this.forca * 13) *
        (emFaixa ? 0.7 : 1);
      const x = p.x * largura - margem;
      const y = p.y * altura - 20;
      const inclinacao =
        this.inclinacao(x, y, p.camada) * (1 - this.forca * 0.55);
      p.x = volta(p.x + (velocidade * dt) / largura);
      p.y = volta(p.y + (velocidade * inclinacao * dt) / altura);
      poeGrao(
        graos[p.camada],
        p.x * largura - margem,
        p.y * altura - 20,
        [1.1, 1.8, 2.8][p.camada] * p.ritmo * (emFaixa ? 0.8 : 1),
        Math.min(150, velocidade * 0.105 * limitar(this.forca * 1.6)),
        inclinacao,
        inclinacao + Math.sin(x * 0.02 + p.camada * 2) * 0.16
      );
    });
    pintaGraos(this.ctx, graos, this.corDaPoeira, 1 + this.forca * 0.25);
  }

  /** Abre um claro na poeira atrás da frase e dos nomes, para dar leitura */
  private limpaAtrasDosTextos() {
    const { ctx, W, H, emFaixa, entrou } = this;
    ctx.globalCompositeOperation = 'destination-out';
    if (this.fundoLimpo > 0.01) {
      const pe = ctx.createLinearGradient(0, H - 170, 0, H - 90);
      pe.addColorStop(0, 'rgba(0,0,0,0)');
      pe.addColorStop(1, `rgba(0,0,0,${0.88 * this.fundoLimpo})`);
      ctx.fillStyle = pe;
      ctx.fillRect(0, H - 170, W, 170);
    }
    if (this.fraseTopo) {
      const rx = emFaixa ? 170 : entrou ? 260 : 330;
      const ry = entrou ? 70 : emFaixa ? 34 : 60;
      const y = entrou
        ? H * 0.38 + (emFaixa ? 182 : 250)
        : this.fraseTopo + (emFaixa ? 14 : 28);
      ctx.save();
      ctx.translate(this.lugar().x, y);
      ctx.scale(1, ry / rx);
      const claro = ctx.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
      claro.addColorStop(0, 'rgba(0,0,0,.78)');
      claro.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = claro;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /** A linha do chão, que some na marca, e o disco suave atrás da figura */
  private desenhaChao() {
    const { ctx, W, camera, emFaixa } = this;
    const { escuro } = this.estado;
    const cor = escuro ? '186,160,233' : '107,58,140';
    const base = camera.y + 126 * camera.escala;
    ctx.strokeStyle = `rgba(${cor},${(escuro ? 0.22 : 0.16) * (1 - this.naMarca)})`;
    ctx.beginPath();
    ctx.moveTo(0, base + 0.5);
    ctx.lineTo(W, base + 0.5);
    ctx.stroke();

    const coluna = emFaixa || this.entrou ? 0 : W - this.painel.offsetLeft;
    const raio = emFaixa
      ? this.entrou
        ? 150
        : 112
      : 250 * this.escalaCheia(coluna);
    const y = camera.y + 6 * camera.escala;
    const disco = ctx.createLinearGradient(0, y - raio, 0, y + raio);
    disco.addColorStop(0, `rgba(${cor},.10)`);
    disco.addColorStop(1, `rgba(${cor},0)`);
    ctx.fillStyle = disco;
    ctx.beginPath();
    ctx.arc(camera.x, y, raio, 0, VOLTA);
    ctx.fill();
  }

  private desenhaFigura(dt: number) {
    const { ctx, camera, reduzido } = this;
    const rapido = reduzido ? 1 : Math.min(1, dt * 7);
    const desdeOTremor = this.t - this.tremeuEm;
    const tremor = reduzido
      ? 0
      : Math.max(0, 1 - desdeOTremor / 0.5) * Math.sin(desdeOTremor * 44) * 9;

    ctx.save();
    ctx.translate(camera.x + tremor, camera.y);
    ctx.scale(camera.escala, camera.escala);
    const formas = this.pecas.map((peca, i) => this.formaDaPeca(peca, i));

    [0, 1, 2].forEach((i) => this.pinta(formas, i, COR_DAS_PECAS[i], []));
    CRUZAMENTOS.forEach(([i, cor, recortes]) =>
      this.pinta(formas, i, cor, recortes)
    );

    this.desenhaTelhado(formas, dt);

    const cadeado = this.figura === 'fechado' || this.figura === 'aberto';
    this.furo = caminhar(this.furo, cadeado ? 1 : 0, rapido);
    const cores =
      (!this.estado.escuro && this.figura && DETALHES_NO_CLARO[this.figura]) ||
      null;
    this.corDosDetalhes = this.corDosDetalhes.map(
      (cor, n) =>
        cor.map((canal, j) =>
          caminhar(canal, (cores?.[n] ?? PAPEL_RGB)[j], rapido)
        ) as Cor
    );
    [3, 4, 5].forEach((i) => {
      if (this.pecas[i].opacidade <= 0.01) return;
      const cor = this.corDosDetalhes[i - 3].map((canal, j) =>
        Math.round(caminhar(canal, FURO[j], this.furo))
      );
      this.pinta(formas, i, `rgb(${cor.join()})`, []);
    });
    this.escreveNoCracha(dt);
    ctx.restore();
  }

  /** Na casa, o telhado passa na frente das paredes, sem misturar as cores */
  private desenhaTelhado(formas: Path2D[], dt: number) {
    const casa = this.figura === 'casa';
    this.telhado = this.reduzido
      ? +casa
      : limitar(this.telhado + (casa ? 1 : -1) * dt * 2.5);
    if (this.telhado > 0) {
      this.pinta(formas, 2, COR_DAS_PECAS[2], [], this.telhado);
    }
  }

  /** O nome que a pessoa digita aparece no crachá, encolhendo se for longo */
  private escreveNoCracha(dt: number) {
    const { ctx, reduzido, ponteiro } = this;
    const { inicio, duracao } = this.troca;
    const pronto =
      this.figura === 'cracha' &&
      (reduzido || this.t - inicio > duracao * 0.86);
    this.nomeEscrito = reduzido
      ? +pronto
      : limitar(this.nomeEscrito + (pronto ? 3 : -9) * dt);
    if (this.nomeEscrito <= 0.01) return;

    const { nomeNoCracha } = this.estado;
    const nome = nomeNoCracha || 'Seu nome';
    const letra = (tamanho: number) => {
      ctx.font = `600 ${tamanho}px Outfit, sans-serif`;
    };
    letra(34);
    const largura = ctx.measureText(nome).width;
    if (largura > 146) letra((34 * 146) / largura);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = this.nomeEscrito * (nomeNoCracha ? 1 : 0.45);
    ctx.fillStyle = COR_DA_MARCA.ameixa;
    ctx.fillText(
      nome,
      reduzido ? 0 : ponteiro.suaveX * 6,
      80 + (reduzido ? 0 : Math.min(0, ponteiro.suaveY * 3.6))
    );
    ctx.globalAlpha = 1;
  }

  /** Anda a peça até onde o vento já a levou e devolve o contorno dela */
  private formaDaPeca(peca: PecaViva, i: number) {
    const { reduzido, giro, ponteiro } = this;
    const { inicio, duracao } = this.troca;
    const parte = reduzido ? 1 : empurrado((this.t - inicio) / duracao);
    peca.opacidade = caminhar(
      peca.opacidadeDe,
      peca.opacidadePara,
      limitar(parte * 1.6)
    );
    const arrasto =
      reduzido || this.primeira
        ? 0
        : Math.sin(Math.PI * parte) * [12, 28, 20, 36, 44, 50][i];
    peca.agora = peca.para.map(([x, y], j): Ponto => {
      const [x0, y0] = peca.de[j];
      return [caminhar(x0, x, parte) + arrasto, caminhar(y0, y, parte)];
    });

    const fundo = [0.5, -0.5, 1, 1.2, 1.2, 1.2][i];
    const dx = reduzido ? 0 : ponteiro.suaveX * 5 * fundo;
    const dy = reduzido
      ? 0
      : ponteiro.suaveY * 3 * fundo +
        Math.sin(this.embalo * 0.9 + i * 1.3) * 0.8 * this.brisa;
    const co = Math.cos(giro.angulo);
    const se = Math.sin(giro.angulo);
    const forma = new Path2D();
    peca.agora.forEach(([x, y], j) => {
      const px = x * co - y * se + dx;
      // só para cima: a base não pode passar da linha do chão
      const py = x * se + y * co + Math.min(0, dy);
      if (j) forma.lineTo(px, py);
      else forma.moveTo(px, py);
    });
    forma.closePath();
    return forma;
  }

  private pinta(
    formas: Path2D[],
    i: number,
    cor: string,
    recortes: number[],
    forca = 1
  ) {
    const { ctx, pecas, emFaixa, densidade } = this;
    ctx.save();
    ctx.globalAlpha =
      forca *
      Math.min(pecas[i].opacidade, ...recortes.map((r) => pecas[r].opacidade));
    recortes.forEach((r) => ctx.clip(formas[r]));
    const luz = ctx.createLinearGradient(0, -130, 0, 135);
    luz.addColorStop(0, cor);
    luz.addColorStop(1, ESCURAS.get(cor) ?? cor);
    ctx.fillStyle = luz;
    // a carta que sai do envelope é peça pequena, mas tem corpo
    const temSombra = i < 3 || (i === 3 && this.figura === 'cartaAberta');
    if (!recortes.length && temSombra) {
      ctx.shadowColor = this.estado.escuro
        ? 'rgba(4,3,8,.5)'
        : 'rgba(66,40,88,.26)';
      ctx.shadowBlur = (emFaixa ? 16 : 34) * densidade;
      ctx.shadowOffsetY = (emFaixa ? 7 : 16) * densidade;
    }
    ctx.fill(formas[i]);
    ctx.restore();
  }

  /** O nome sobe letra a letra depois que a coroa se monta */
  private desenhaNome() {
    const { ctx, camera, reduzido } = this;
    const marca = this.figura === 'purim';
    const { inicio, duracao } = this.rajada;
    const passou = empurrado((this.t - inicio) / duracao);
    if (reduzido) this.nomeForca = +marca;
    else if (marca) this.nomeForca = 1;
    else this.nomeForca = Math.min(this.nomeForca, 1 - limitar(passou * 5));

    if (this.nomeForca <= 0 || (!marca && !this.nomeVisto)) {
      if (!marca) this.nomeVisto = false;
      return;
    }
    this.nomeVisto = true;
    const escala = (300 * camera.escala * 1.06) / 931;
    const base = camera.y + 148 * camera.escala;
    const espera = this.troca.duracao * 0.72;
    this.letras.forEach((letra, i) => {
      if (reduzido) this.letraVista[i] = 1;
      else if (marca) {
        const q = limitar(
          (this.t - this.troca.inicio - espera - i * 0.08) / 0.7
        );
        this.letraVista[i] = 1 - (1 - q) ** 4;
      }
      const vista = this.letraVista[i] ?? 0;
      if (vista <= 0) return;
      ctx.save();
      ctx.globalAlpha = vista * this.nomeForca;
      ctx.translate(camera.x - 478 * escala, base + (1 - vista) * 26);
      ctx.scale(escala, escala);
      ctx.translate(0, -14);
      ctx.fillStyle = this.corDasLetras;
      ctx.fill(letra);
      ctx.restore();
    });
  }

  /** Entra escrita à máquina e sai com a rajada, esfarelada pelo vento */
  private cuidaDaFrase() {
    const { reduzido, emFaixa, frase } = this;
    const marca = this.figura === 'purim';
    const lugar = this.lugar();
    const topo = Math.round(
      emFaixa
        ? 234
        : lugar.y + 126 * lugar.escala + (marca ? 110 * lugar.escala + 24 : 30)
    );
    const pedida = this.entrou
      ? null
      : (this.estado.frase ??
        (this.figura && FRASES[this.figura]) ??
        this.fraseDeAgora);
    const some = () => {
      frase.limpa();
      this.fraseVista = false;
      this.fraseSaiuEm = null;
      this.fraseDeAgora = null;
    };

    const trocou = pedida !== this.fraseDeAgora;
    if (this.fraseVista && this.fraseSaiuEm === null && trocou) {
      if (reduzido) some();
      else this.soltaFrase();
    }
    if (this.fraseSaiuEm !== null) {
      const pedacos = this.fuga?.pedacos;
      const q = (this.t - this.fraseSaiuEm) / (this.fuga?.duracao ?? 1);
      const passou = q > 1 ? 9 : empurrado(q) / 0.8;
      if (passou > 1.08 || !pedacos) {
        if (trocou || passou > 3) some();
        else frase.esconde();
      } else {
        const esquerda = frase.esquerda(this.tela.getBoundingClientRect());
        frase.apagaAte(pedacos.x - esquerda + pedacos.largura * passou);
      }
    }
    if (!this.fraseVista && pedida !== this.fraseDeAgora) {
      this.fraseDeAgora = pedida;
      if (pedida) {
        frase.monta(pedida);
        const { inicio, duracao } = this.rajada;
        this.fraseEntra = reduzido
          ? this.t
          : Math.max(this.t + 0.12, inicio + duracao * (marca ? 0.95 : 0.82));
      }
    }
    if (this.fraseSaiuEm === null && this.fraseTopo !== topo) {
      this.fraseTopo = topo;
      frase.poeNaAltura(topo);
    }
    if (this.fraseDeAgora && !this.fraseVista && this.t >= this.fraseEntra) {
      this.fraseVista = true;
      frase.mostra();
    }
    if (this.fraseVista && this.fraseSaiuEm === null) {
      const letras = Math.floor((this.t - this.fraseEntra) * 26) + 1;
      this.escrevendo = frase.escreve(reduzido ? Infinity : letras, reduzido);
    }
    if (this.fuga && !this.desenhaFuga(this.fuga)) this.fuga = null;
  }

  private soltaFrase() {
    const { duracao } = this.rajada;
    const pedacos = this.frase.pedacos(this.tela.getBoundingClientRect());
    pedacos?.lista.forEach((p) => {
      p.sai = momentoDe(p.onde * 0.8) * duracao;
    });
    this.fuga = pedacos && {
      pedacos,
      duracao,
      comecou: this.t,
      cor: this.frase.corDoDestaque(),
    };
    this.fraseSaiuEm = this.t;
    this.escrevendo = false;
    this.frase.tiraCursor();
  }

  /**
   * Quase todos os pedaços se desfazem perto da letra; poucos pegam a
   * velocidade do vento e seguem até sumir. Falso quando não sobrou nenhum.
   */
  private desenhaFuga({ pedacos, duracao, comecou, cor }: Fuga) {
    const { ctx, emFaixa } = this;
    const { lista, lado } = pedacos;
    const quanto = emFaixa ? 0.55 : 1;
    const voam = Math.min(0.3, (emFaixa ? 34 : 78) / (lista.length || 1));
    const agora = this.t - comecou;
    const comuns = new Path2D();
    const fortes = new Path2D();
    const graos = novosGraos();
    let sobrou = false;

    const esfarela = (p: Pedaco, q: number) => {
      const vida = 0.1 + p.b * p.b * 0.42;
      if (q > vida) return;
      sobrou = true;
      const tamanho = lado * 0.97 * (1 - q / vida);
      const x = p.x + q * q * 330 * quanto;
      const y = p.y + (p.a - 0.55) * 60 * q * quanto;
      const folga = (lado - tamanho) / 2;
      (p.forte ? fortes : comuns).rect(x + folga, y + folga, tamanho, tamanho);
    };

    const voa = (p: Pedaco, q: number) => {
      const vida = 1 + p.b * 0.7;
      if (q > vida) return;
      sobrou = true;
      const sorte = p.c / voam;
      const velocidade = (380 + sorte * 620) * quanto;
      const andou =
        empurrado(agora / duracao) - empurrado((agora - q) / duracao);
      const fim = Math.min(1, (vida - q) * 2.2);
      const x = p.x + velocidade * duracao * 0.7 * andou + q * 40;
      const y =
        p.y +
        (Math.sin(sorte * 7 + q * 2) * 80 + (p.a - 0.52) * 340) *
          andou *
          1.5 *
          quanto;
      const camada = Math.floor(p.b * 2.999);
      const inclinacao = this.inclinacao(x, y, camada, 0.3);
      poeGrao(
        graos[camada],
        x,
        y,
        [1.1, 1.7, 2.5][camada] * fim * limitar(q * 8) * (emFaixa ? 0.8 : 1),
        velocidade * 0.13 * sopro(agora / duracao) * fim,
        inclinacao,
        inclinacao + Math.sin(x * 0.02 + camada * 2) * 0.16
      );
    };

    lista.forEach((p) => {
      const voador = p.c < voam;
      const q = agora - p.sai - p.a * (voador ? 0.1 : 0.05);
      // ainda preso na letra, que continua inteira na página
      if (q <= 0) sobrou = true;
      else if (voador) voa(p, q);
      else esfarela(p, q);
    });

    ctx.fillStyle = this.corDasLetras;
    ctx.fill(comuns);
    ctx.fillStyle = cor;
    ctx.fill(fortes);
    pintaGraos(ctx, graos, this.corDaPoeira, 1.15);
    return sobrou;
  }
}
