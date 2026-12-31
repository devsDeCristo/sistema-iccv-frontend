# Eventos (`/historicoEventos`)

O histórico de eventos: todos os que o sistema mostra para a pessoa, passados e
futuros. A home mostra só os abertos; aqui fica tudo.

## Regras

- **Quais aparecem:** todos os eventos do catálogo (`useGetEvents({})`), **menos os inativos** (`status === 'INACTIVE'`).
- **Ordem e agrupamento:** do mais recente para o mais antigo, pela data de início, **agrupados por ano**, com a quantidade ("3 eventos").
- **Marca "Hoje":** separa o que vem do que já passou. Só aparece quando há evento dos dois lados.
- **Situação da pessoa:** "Inscrito" ou "Lista de espera" (`useMinhaSituacao`). Quem tem as duas no mesmo evento aparece como inscrito.
- **Sem eventos:** "Nenhum evento por aqui ainda."

## Formato

- **Cartaz:** o mesmo da página inicial (ver [pagina-inicial.md](pagina-inicial.md#cartaz-do-evento-cartazdoevento)), na versão `compacto`.
- **Grade:** 2 por linha a partir de `md`, 1 no celular. O evento em andamento ocupa a linha inteira, em destaque.
- **Anos:** com mais de um ano, há atalhos que saltam entre eles e acompanham a rolagem. A partir de `lg`, uma coluna à esquerda, onde o ano da vez cresce e mostra a quantidade; abaixo disso, botões presos no alto.
- **Clique:** abre a página do evento.

## Menu e rota

- **Menu:** item "Eventos" no menu lateral do usuário, abaixo de "Minhas inscrições" (`src/components/sideBar/index.tsx`).
- **Rota:** `/historicoEventos`. O `/eventos` **continua redirecionando para `/home`**, porque é um endereço antigo que tem gente com ele salvo. Por isso a página não usa `/eventos`.
- **Rota nova com o app aberto:** o roteador (`createBrowserRouter`) é montado uma vez, quando o app carrega. Uma rota adicionada com o app aberto só passa a valer depois de recarregar a página inteira. Antes disso, a rota cai no `*` → `/login` → `/home`.

Arquivos: `src/pages/events/historico/index.tsx`,
`src/pages/events/routes/index.tsx` e, em `src/features/events/components/`,
`historico.tsx`, `reguaDosAnos.tsx`, `pilulasDosAnos.tsx` e
`cartazDoEvento.tsx`.
