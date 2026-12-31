/** A senha nova já vale? O mesmo critério do schema, para a cena e as marcas */
export const senhaValida = (senha: string, repetida: string) =>
  senha.length >= 8 && senha === repetida;
