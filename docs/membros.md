# Membros (/admin/membros)

Os membros da igreja — o recorte, entre todos os usuários do sistema, de quem é dela — e as famílias. Os dizimistas da tesouraria **são** estes membros: todo membro é um dizimista em potencial.

Regras de servidor: `docs/membros.md` no `ic-backend`.

## Quem acessa e de qual igreja

- **Quem mexe:** o **admin da igreja**, além de dev e super admin.
- **Quem só consulta:** a **tesouraria** da igreja e o **tesoureiro(a)** e o **admin de um evento** dela — os três veem a mesma tela. Sem a aba de Pedidos, sem "Adicionar membro", sem marcar linhas, sem a coluna de ações nem os menus (do membro e da família), e sem aviso de "Só consulta" (até 13/10/2026 havia um, e o admin de evento tinha o menu ⋮ para abrir o cadastro). O seletor de igreja traz também as igrejas dos eventos deles. A rota aceita `ADMIN_AREA_ROLES` e o tesoureiro (`aceitaTesoureiro="BASICO"`); a API devolve a lista sem os pedidos.
- No menu, "Membros" fica na seção **Módulos**, para todos esses perfis.
- Sempre **uma igreja** (`ChurchScopeBar` com `useIgrejaSelecionada(true, undefined, true)`): as que a pessoa administra, as em que é tesouraria e as dos eventos de que é tesoureira. Com várias e nenhuma escolhida, a tela pede a escolha.

## Como alguém vira membro

- **Pedido da inscrição:** quem escolhe a igreja ao se cadastrar aparece na aba **Pedidos** (abas do sistema, `NavTabs`, com a contagem), com Aceitar e Recusar. Aceito, vira membro; recusado, o pedido some. A aba fica na URL (`?aba=pedidos`): é por ela que a notificação de pedido abre direto nos pedidos ([notificacoes.md](notificacoes.md)) e a tarefa "pedindo para ser membro" da home.
- **Adicionar membro:** busca qualquer pessoa do sistema pelo **CPF completo** ou por **pelo menos dois nomes** (ex.: Maria Souza), sem acento ("livia araujo" acha "Lívia Araújo"). A mesma busca serve ao **Nova Inscrição** do evento ([admin-inscritos.md](admin-inscritos.md)). Cada resultado mostra o CPF pela metade e a situação: "Membro de ICCV Filial" (desligado: lá precisam tirar antes), "Já é membro desta igreja", "Pediu para entrar nesta igreja", "Disse ser de: Batista Central" (o "Outra" da inscrição) ou "Sem igreja".
- **Planilha de dízimos** (em Tesouraria › Administrativa › Dízimos, só o admin): quem a planilha liga e ainda não é membro de nenhuma igreja vira membro desta. Ver `docs/tesouraria.md`.
- Uma pessoa é membro de **uma igreja só**.

## Aba Membros

- **Resumo na faixa do módulo** (`resumoDosMembros.tsx`): quantos membros, famílias e quantos estão sem família, e a **fita** — um pedaço por família, na cor e no tamanho dela, e o tracejado de quem não tem. Clicar num pedaço busca aquela família (ou filtra os sem família). Com mais de 14 famílias, ficam as maiores e o resto vira um pedaço só. Os pedidos são a contagem na aba.
- **Filtros:** busca na lista (nome, CPF ou nome da família) e família (todos, em família, sem família), em botões.
- **Um bloco por família** (`blocoDaFamilia.tsx`), pelo nome, com a borda e o alto na cor dela, o nome (clicável) e quantas pessoas estão à vista; no fim, o bloco de quem não tem família, com a borda tracejada. A cor vem da ordem de **todas** as famílias (`comCores`), então não muda ao filtrar. 50 pessoas por página (25 ou 100); uma família pode seguir na página de baixo.
- **Em cada linha:** foto, nome, CPF, contato, **perfil** (selo Admin ou Tesouraria nesta igreja), membro desde e o menu ⋮ (ver cadastro — abre a edição do usuário, já que a tela de Usuários é só do super admin; permissão na igreja; tirar da família; deixar de ser membro, com confirmação — perde também o valor do dízimo). No celular a linha vira um cartão, e "Marcar todos" fica em cima da lista.
- **Marcados:** seguem marcados ao mudar a busca ou a página, e se perdem ao trocar de igreja.
- **Estados:** esqueleto e "Buscando membros…" na faixa; igreja sem membros; busca sem ninguém (com "Limpar busca"); erro (com "Tentar de novo").
- **Juntar em família:** marcar membros na caixa de seleção abre a barra flutuante (`BarraDeSelecao`) com "Juntar em família". A janela (`modalFamilia.tsx`) cria uma **nova família** (o nome já vem sugerido pelo sobrenome do primeiro: "Família Mendes") ou junta a uma **família que já existe**. A janela mostra **como vai ficar**: quem já está, quem chega e quem sai de outra família. Quem estava em outra família sai dela; família que fica vazia some sozinha.
- **Família (clique no nome):** renomear ou desfazer (com confirmação; as pessoas continuam membros).
- **Permissão na igreja** (só o admin): no menu ⋮ do membro, ou para vários de uma vez na barra de seleção (ao lado de "Juntar em família"). Abre a mesma janela da edição em massa da tela de Usuários (`ModalPermissaoEmMassa`, com `igrejaFixa`: sem escolher igreja). No topo, quem está sendo editado (com uma pessoa só: foto, nome e o perfil de agora; com várias, as fotos) e as opções em cartões com ícone — **Admin**, **Tesouraria** ou **Sem perfil nesta igreja**; a opção que a pessoa já tem leva a etiqueta "Atual", e salvar sem mudar fica desligado. **Só o perfil na igreja:** admin e tesoureiro(a) de evento se definem no cadastro do evento. Grava em `PUT /users/permissions`, com as travas de lá (a própria permissão não muda por aqui; super admin e dev não têm perfil de igreja). Quem o servidor recusar aparece listado, com o motivo.

## Código

- Tela: `src/pages/admin/membros`, rota em `src/pages/admin/membros/routes`.
- `src/features/admin/membros/familias.ts`: as cores das famílias (`comCores`) e o que a tabela de Dizimistas usa para juntá-las em linhas (`emBlocos`, classe e `sx` do fundo, com `components/faixaDaFamilia.tsx`).
- `src/features/admin/membros`: `api.ts` (hooks; mexer em membro recarrega também os dizimistas, e a tesouraria recarrega os membros), `types.ts` e `components/` (`listaDeMembros`, `linhaDoMembro`, `blocoDaFamilia`, `resumoDosMembros`, `esqueletoDosMembros`, `listaDePedidos`, `modalAdicionarMembro`, `modalFamilia`).
