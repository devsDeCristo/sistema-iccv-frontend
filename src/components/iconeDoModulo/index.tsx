import { useId } from 'react';
import { SvgIcon, SvgIconProps, useTheme } from '@mui/material';
import { ChaveDoIcone, tonsDoIcone } from './tons';

/** As três peças de um ícone e os detalhes por cima, num quadro de 48 */
type Desenho = {
  a: string;
  b: string;
  c: string;
  /** `a` e `c` são as pontas e só se cruzam com o meio (`b`), que fica por cima */
  meioNaFrente?: boolean;
  detalhes: { tom: 'fundo' | 'a' | 'b' | 'c' | 'ab'; d: string }[];
};

const DESENHOS: Record<ChaveDoIcone, Desenho> = {
  igreja: {
    a: 'M3,45 3,31 20,20 20,45z',
    b: 'M45,45 45,31 28,20 28,45z',
    c: 'M15,45 15,20 24,8 33,20 33,45z',
    detalhes: [
      { tom: 'ab', d: 'M22.9 1h2.2v8h-2.2zM20.5 2.9h7v2.2h-7z' },
      { tom: 'fundo', d: 'M19.5 45v-8a4.5 4.5 0 0 1 9 0v8z' },
    ],
  },
  ingresso: {
    a: 'M3,14 27,9 32,34 8,39z',
    b: 'M21,17 41,13 46,36 26,40z',
    c: 'M12,20 22,18 24.5,29.5 14.5,31.5z',
    detalhes: [
      {
        tom: 'fundo',
        d: 'M34 20l1.4 3.5 3.7.3-2.8 2.5.9 3.7-3.2-2-3.2 2 .9-3.7-2.8-2.5 3.7-.3z',
      },
    ],
  },
  membros: {
    a: 'M11,17 23,45 1,45z',
    b: 'M37,17 47,45 25,45z',
    c: 'M24,14 38,45 10,45z',
    detalhes: [
      { tom: 'a', d: 'M6.4 11.5a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0z' },
      { tom: 'b', d: 'M32.4 11.5a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0z' },
      { tom: 'c', d: 'M18.4 7a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0-11.2 0z' },
    ],
  },
  eventos: {
    a: 'M3,13 39,13 39,43 3,43z',
    b: 'M25,28 46,28 46,47 25,47z',
    c: 'M3,4 12.5,11 21,1.5 29.5,11 39,4 39,20 3,20z',
    detalhes: [
      {
        tom: 'fundo',
        d: 'M9 25h6v5H9zM18 25h6v5h-6zM9 34h6v5H9zM31 37l3.8 3.8L42 33l-2.2-2.2-5 5.2-1.7-1.7z',
      },
    ],
  },
  noticias: {
    a: 'M2,16 22,16 22,32 2,32z',
    b: 'M13,24 39,4 39,44z',
    c: 'M7,27 18,27 23,45 12,45z',
    detalhes: [
      { tom: 'c', d: 'M39.9 24a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0z' },
    ],
  },
  tesouraria: {
    a: 'M9,24 13,4 41,11 38,24z',
    b: 'M3,16 43,16 43,44 3,44z',
    c: 'M27,24 47,24 47,36 27,36 21,30z',
    detalhes: [
      { tom: 'fundo', d: 'M29.2 30a2.8 2.8 0 105.6 0a2.8 2.8 0 10-5.6 0z' },
    ],
  },
  solicitacoes: {
    a: 'M5,8 36,8 36,45 30.8,39.5 25.7,45 20.5,39.5 15.3,45 10.2,39.5 5,45z',
    b: 'M17,30 22.5,24.5 29,31 41.5,16 47,21 29.5,42z',
    c: 'M12,13 20.5,2 29,13z',
    detalhes: [{ tom: 'fundo', d: 'M11 17.5h13v3.4H11z' }],
  },
  oportunidades: {
    a: 'M9,1 39,1 29,14 19,14z',
    b: 'M8,13 40,13 40,46 8,46z',
    c: 'M17,9 31,9 31,19 17,19z',
    detalhes: [
      {
        tom: 'fundo',
        d: 'M19.7 26a4.3 4.3 0 108.6 0a4.3 4.3 0 10-8.6 0zM15.5 40c.6-5.5 4-8 8.5-8s7.9 2.5 8.5 8z',
      },
    ],
  },
  // as áreas da administração
  usuarios: {
    a: 'M10,3L18,3L30,23L21,23z',
    b: 'M14,15h20a5,5 0 0 1 5,5v20a5,5 0 0 1 -5,5h-20a5,5 0 0 1 -5,-5v-20a5,5 0 0 1 5,-5z',
    c: 'M38,3L30,3L18,23L27,23z',
    meioNaFrente: true,
    detalhes: [
      { tom: 'fundo', d: 'M19.4 28a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0z' },
      { tom: 'fundo', d: 'M15.5 40.5c.6-5 4-7.5 8.5-7.5s7.9 2.5 8.5 7.5z' },
    ],
  },
  igrejas: {
    a: 'M3,30L20,19V45H5a2,2 0 0 1 -2,-2z',
    b: 'M24,3L36,16V45H12V16z',
    c: 'M45,30L28,19V45H43a2,2 0 0 0 2,-2z',
    meioNaFrente: true,
    detalhes: [
      { tom: 'fundo', d: 'M22.8 10.3h2.4v10.4h-2.4zM19.8 13.1h8.4v2.4h-8.4z' },
      {
        tom: 'fundo',
        d: 'M19.5 45V32c0-3.2 1.8-5.8 4.5-7.5 2.7 1.7 4.5 4.3 4.5 7.5v13z',
      },
    ],
  },
  planos: {
    a: 'M12,22L27,27L19,47L14.5,40.5L6.5,42z',
    b: 'M9,17a15,15 0 1,0 30,0a15,15 0 1,0 -30,0z',
    c: 'M36,22L21,27L29,47L33.5,40.5L41.5,42z',
    meioNaFrente: true,
    detalhes: [
      {
        tom: 'fundo',
        d: 'M24 7.5l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6-4.9-4.6 6.7-.9z',
      },
    ],
  },
  configuracoes: {
    a: 'M20.42,5.4L38.32,36.4A2.6,2.6 0 0 1 37.37,39.95L31.13,43.55A2.6,2.6 0 0 1 27.58,42.6L9.68,11.6A2.6,2.6 0 0 1 10.63,8.05L16.87,4.45A2.6,2.6 0 0 1 20.42,5.4z',
    b: 'M6.1,17.8L41.9,17.8A2.6,2.6 0 0 1 44.5,20.4L44.5,27.6A2.6,2.6 0 0 1 41.9,30.2L6.1,30.2A2.6,2.6 0 0 1 3.5,27.6L3.5,20.4A2.6,2.6 0 0 1 6.1,17.8zM36.8,24A12.8,12.8 0 0 1 11.2,24A12.8,12.8 0 0 1 36.8,24z',
    c: 'M38.32,11.6L20.42,42.6A2.6,2.6 0 0 1 16.87,43.55L10.63,39.95A2.6,2.6 0 0 1 9.68,36.4L27.58,5.4A2.6,2.6 0 0 1 31.13,4.45L37.37,8.05A2.6,2.6 0 0 1 38.32,11.6z',
    meioNaFrente: true,
    detalhes: [
      {
        tom: 'fundo',
        d: 'M18.4 24a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0z',
      },
    ],
  },
  acesso: {
    a: 'M4,46v-6a15,15 0 0 1 15,-15h9v8h-9a7,7 0 0 0 -7,7v6z',
    b: 'M16,2h5v10h6V2h5v10h4a2,2 0 0 1 2,2v8a14,14 0 0 1 -28,0v-8a2,2 0 0 1 2,-2h4z',
    c: 'M44,46v-6a15,15 0 0 0 -15,-15h-9v8h9a7,7 0 0 1 7,7v6z',
    meioNaFrente: true,
    detalhes: [
      {
        tom: 'fundo',
        d: 'M24 16.5a3.6 3.6 0 0 1 1.8 6.7l1 5.3h-5.6l1-5.3a3.6 3.6 0 0 1 1.8-6.7z',
      },
    ],
  },
  perfil: {
    a: 'M4,10a3,3 0 0 1 3.6,-3L27,11v33L7,40a3.6,3.6 0 0 1 -3,-3.6z',
    b: 'M24,13a7.5,7.5 0 0 1 4.6,13.4C34,28 37,31.5 37.5,36.5H10.5C11,31.5 14,28 19.4,26.4A7.5,7.5 0 0 1 24,13z',
    c: 'M44,10a3,3 0 0 0 -3.6,-3L21,11v33l20,-4a3.6,3.6 0 0 0 3,-3.6z',
    meioNaFrente: true,
    detalhes: [
      { tom: 'fundo', d: 'M23.3 11h1.4v2.2h-1.4zM23.3 36.5h1.4V44h-1.4z' },
    ],
  },
};

export interface IconeDoModuloProps extends SvgIconProps {
  /**
   * Uma cor só, a do texto em volta: para a marca-d'água da faixa do módulo e
   * para o ícone sobre fundo cheio.
   */
  umaCor?: boolean;
}

/**
 * O ícone exclusivo de um módulo: três peças que se cruzam, e cada cruzamento
 * com a sua cor, como na coroa da marca. Usa-se como um ícone do MUI
 * (`fontSize`, `sx`); as cores são as do módulo, no tema aberto.
 */
function IconeDoModulo({
  modulo,
  umaCor = false,
  ...props
}: IconeDoModuloProps & { modulo: ChaveDoIcone }) {
  const { mode } = useTheme().palette;
  // o recorte é do próprio ícone: com o id repetido, esconder o primeiro da
  // página (o menu, no celular) apagava os cruzamentos de todos os outros
  const id = useId();
  const { a, b, c, meioNaFrente, detalhes } = DESENHOS[modulo];
  const tom = tonsDoIcone(modulo, mode, umaCor);

  return (
    <SvgIcon viewBox="0 0 48 48" {...props}>
      <clipPath id={`${id}b`}>
        <path d={b} />
      </clipPath>
      <clipPath id={`${id}c`}>
        <path d={c} />
      </clipPath>
      <path d={a} {...tom.a} />
      <path d={b} {...tom.b} />
      <path d={c} {...tom.c} />
      <path d={a} clipPath={`url(#${id}b)`} {...tom.ab} />
      {!meioNaFrente && <path d={a} clipPath={`url(#${id}c)`} {...tom.ac} />}
      <path d={b} clipPath={`url(#${id}c)`} {...tom.bc} />
      {!meioNaFrente && (
        <g clipPath={`url(#${id}b)`}>
          <path d={a} clipPath={`url(#${id}c)`} {...tom.abc} />
        </g>
      )}
      {detalhes.map(({ d, tom: qual }) => (
        <path key={d} d={d} {...tom[qual]} />
      ))}
    </SvgIcon>
  );
}

/** A igreja e o ingresso não são módulos: vestem as cores da marca e de Eventos */
export const IconeIgreja = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="igreja" {...props} />
);
export const IconeIngresso = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="ingresso" {...props} />
);
export const IconeMembros = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="membros" {...props} />
);
export const IconeEventos = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="eventos" {...props} />
);
export const IconeNoticias = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="noticias" {...props} />
);
export const IconeTesouraria = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="tesouraria" {...props} />
);
export const IconeSolicitacoes = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="solicitacoes" {...props} />
);
export const IconeOportunidades = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="oportunidades" {...props} />
);
export const IconeUsuarios = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="usuarios" {...props} />
);
export const IconeIgrejas = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="igrejas" {...props} />
);
export const IconePlanos = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="planos" {...props} />
);
export const IconeConfiguracoes = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="configuracoes" {...props} />
);
export const IconeAcesso = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="acesso" {...props} />
);
export const IconePerfil = (props: IconeDoModuloProps) => (
  <IconeDoModulo modulo="perfil" {...props} />
);
