/**
 * As figuras que a poeira forma, desenhadas numa folha de 320 por 240. Só a
 * silhueta interessa: cada grão escolhe um ponto dela.
 */
type Pincel = CanvasRenderingContext2D;

export const LARGURA_DA_FOLHA = 320;
export const ALTURA_DA_FOLHA = 240;

const redondo = (g: Pincel, grossura: number) => {
  g.lineWidth = grossura;
  g.lineCap = g.lineJoin = 'round';
};
const bola = (g: Pincel, x: number, y: number, raio: number) => {
  g.beginPath();
  g.arc(x, y, raio, 0, 7);
  g.fill();
};
const vazar = (g: Pincel) => {
  g.globalCompositeOperation = 'destination-out';
};

/** Um balão de conversa com reticências */
const conversa = (g: Pincel) => {
  g.beginPath();
  g.roundRect(40, 30, 240, 142, 46);
  g.fill();
  g.beginPath();
  g.moveTo(92, 160);
  g.lineTo(84, 212);
  g.lineTo(142, 166);
  g.fill();
  vazar(g);
  [100, 160, 220].forEach((x) => bola(g, x, 101, 19));
};

const interrogacao = (g: Pincel) => {
  redondo(g, 30);
  g.beginPath();
  g.moveTo(112, 78);
  g.bezierCurveTo(112, 8, 212, 10, 212, 76);
  g.bezierCurveTo(212, 116, 162, 116, 162, 160);
  g.stroke();
  bola(g, 162, 208, 18);
};

/** Um livro aberto, com as linhas do texto */
const livro = (g: Pincel) => {
  const lados = [-1, 1].map((lado) => (x: number) => 160 + lado * x);
  lados.forEach((x) => {
    g.beginPath();
    g.moveTo(x(5), 62);
    g.bezierCurveTo(x(38), 36, x(88), 36, x(130), 50);
    g.lineTo(x(130), 188);
    g.bezierCurveTo(x(88), 174, x(38), 174, x(5), 200);
    g.fill();
  });
  vazar(g);
  redondo(g, 13);
  lados.forEach((x) =>
    [86, 118, 150].forEach((y, i) => {
      g.beginPath();
      g.moveTo(x(30), y + 5);
      g.quadraticCurveTo(x(66), y - 12, x(i === 2 ? 74 : 104), y - 9);
      g.stroke();
    })
  );
};

/** O sinal de internet com um X ao lado */
const semSinal = (g: Pincel) => {
  redondo(g, 23);
  [142, 96, 50].forEach((raio) => {
    g.beginPath();
    g.arc(150, 196, raio, -Math.PI * 0.77, -Math.PI * 0.23);
    g.stroke();
  });
  bola(g, 150, 200, 18);
  vazar(g);
  bola(g, 246, 178, 60);
  g.globalCompositeOperation = 'source-over';
  g.lineWidth = 21;
  [-1, 1].forEach((lado) => {
    g.beginPath();
    g.moveTo(246 - 29 * lado, 149);
    g.lineTo(246 + 29 * lado, 207);
    g.stroke();
  });
};

export const FIGURAS = { conversa, interrogacao, livro, semSinal };
export type NomeDaFigura = keyof typeof FIGURAS;
