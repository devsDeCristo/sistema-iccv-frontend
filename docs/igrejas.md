# Igrejas (`/admin/igrejas`)

A igreja é o tenant do sistema: cada uma tem painel próprio, e os eventos, os
inscritos e as notícias de uma não aparecem para o admin da outra. Este módulo
é a lista de igrejas do super admin — criar, renomear, definir a situação e o
líder espiritual, e (quando possível) remover.

## Quem pode acessar

A rota `/admin/igrejas` (lista) e `/admin/igrejas/:churchId` (home de uma
igreja específica) exigem `SUPER_ADMIN_ROLES` (`Role.DEV` ou
`Role.SUPER_ADMIN`), via `RequireRole`. Mexer nessa lista mexe no recorte de
todos os painéis, por isso nem o `Role.ADMIN` de uma igreja entra aqui — ele
não vê "Igrejas" no menu e, se forçar a URL, é redirecionado para
`/admin/inicio`.

O `RequireRole` do front é só usabilidade (esconder o item de menu e evitar a
tela piscando antes do 403); quem garante a restrição de fato é o backend em
`/churches`.

Arquivos: `src/pages/admin/churches/routes/index.tsx`, `src/components/requireRole/index.tsx`, `src/constants/roles.ts`.

## Lista de igrejas

Cards (o padrão) ou tabela, com busca por nome sem diferenciar acento nem maiúscula. No celular são sempre cards.

- **Faixa:** três prédios com a quantidade de igrejas ativas, em teste e inativas (`ResumoDasIgrejas`) e "Nova igreja".
- **Card** (`CartaoDaIgreja`): o prédio da igreja em cima e os dados embaixo — situação, nome (até duas linhas), líder ("Sem líder definido" quando não há), plano com os módulos na dica ("Sem plano" quando não há) e, no pé, eventos (`_count.events`) e administradores (`_count.users`: só quem entra no painel dela, admin e tesouraria). O card inteiro abre o painel.
- **O prédio:** são quatro, e cada igreja tem sempre o mesmo, escolhido pelo `id` (`predioDe`, em `fachada.ts`). A cena acompanha o cadastro: andaime em teste, apagado e em cinza quando inativa, luzes acesas conforme o que já está preenchido. O desenho mora em `src/assets/igrejas/cenas.svg` e entra por `<use>` (`Cena`), então a lista não repete o SVG a cada card.
- **Tabela** (`TabelaDeIgrejas`): as mesmas informações em colunas, para ordenar.
- **Carregando:** quatro cards em esboço, ou linhas em esqueleto. **Vazio:** "Nenhuma igreja cadastrada", ou "Nenhuma igreja com esse nome" com busca. **Erro:** "Não deu para buscar as igrejas", com "Tentar de novo"; o resumo da faixa some, para não mostrar zero.

Ações no menu de três pontos (`MenuDaIgreja`):

- **Abrir painel:** leva para `/admin/igrejas/:churchId`, que
  renderiza a mesma `Home` que o admin daquela igreja vê ao entrar — não é uma
  tela separada, é a home real "de fora".
- **Editar igreja:** abre o formulário preenchido.
- **Remover igreja:** só habilitado quando a igreja não tem evento nem administrador
  vinculado; com vínculo, o motivo aparece no próprio menu ("Tem evento
  vinculado: removê-la apagaria os eventos junto" / "Tem administrador
  vinculado: mude o perfil deles antes"). Confirma numa janela em que o prédio
  se apaga (`RemoverIgreja`). O backend também recusa a remoção nesse caso e
  devolve o motivo na mensagem, que sobe como toast — a checagem do front é só
  para não deixar clicar à toa.

Arquivos: `src/features/admin/churches/index.tsx`, `src/features/admin/churches/fachada.ts`, `src/features/admin/churches/components/`.

## Cadastro de igreja

Janela com a fachada no topo (`FormularioDaIgreja` em `JanelaFachada`), a mesma para criar e editar. O letreiro mostra o nome e o líder enquanto se preenche, e o prédio muda com a situação. Depois de salvar, o contorno do card acende por um instante.

| Campo | Regra |
| --- | --- |
| **Nome** | obrigatório, mínimo 3 caracteres (validado no front antes de enviar) |
| **Situação** | três opções lado a lado: `ACTIVE`, `TEST` ou `INACTIVE` (ver tabela abaixo); igreja nova nasce sempre `ACTIVE` |
| **Líder espiritual** | opcional; busca por nome entre todos os usuários (`useGetUsers`, carregado só com o formulário aberto); pode ficar vazio (`null` desfaz o vínculo) |
| **Plano** | select com os planos (`useGetPlanos`), cada um com o valor ("Completo · R$ 249,90/mês"), e "Sem plano"; a ajuda lista os módulos do plano escolhido, ou avisa que sem plano a igreja só tem o painel básico. Ver `docs/planos.md` |

- Enviar com Enter no campo nome também dispara o salvamento.
- Ao editar, o texto de ajuda do modal lembra que "o nome aparece na escolha
  da igreja ao criar evento e ao dar permissão"; ao criar, lembra que "ela
  nasce vazia: depois é só criar o admin e os eventos dela".
- Vincular alguém como líder espiritual **também o torna admin da igreja**
  (texto de ajuda do campo: "Assina o e-mail dos eventos desta igreja e vira
  admin dela"). O front não expõe aqui outros vínculos de admin — só o do
  líder; vincular outras pessoas como admin/tesouraria de uma igreja é feito
  na tela de Usuários.

Arquivos: `src/features/admin/churches/components/formularioDaIgreja.tsx`, `src/features/admin/churches/components/janelaFachada.tsx`, `src/features/admin/churches/api/saveChurch.ts`, `src/features/admin/churches/api/getChurches.ts`.

## Situação da igreja

| Situação | Selo | O que muda no sistema |
| --- | --- | --- |
| `ACTIVE` (Ativa) | verde (`chips.success`) | No ar: aparece no filtro de igrejas da home |
| `TEST` (Em teste) | laranja (`chips.alert`) | Em implantação: o painel funciona, mas para o público ela não existe — não aparece na escolha de igreja da inscrição nem no filtro da home, e os eventos dela ficam fora do catálogo (só quem a administra os vê) |
| `INACTIVE` (Inativa) | cinza (`chips.canceled`) | Fora do ar: some do filtro da home; os dados continuam guardados (nada é apagado). Admin e tesouraria dela viram usuários comuns: perdem a área de admin, ou ficam só com as outras igrejas ativas que administram. Reativar devolve o acesso |

O vocabulário e as cores acompanham de propósito o status do evento (Ativo /
Inativo / Teste), para não obrigar a aprender duas escalas diferentes.

Arquivo: `src/features/admin/churches/constants.ts`.

## Vínculo de administradores

- A igreja em si não guarda uma lista de admins editável nesta tela — só o
  líder espiritual, que vira admin automaticamente ao ser vinculado.
- O vínculo de outras pessoas como admin ou tesouraria de uma igreja (o
  `role` por igreja) é gerenciado na tela de Usuários
  (`src/features/admin/users/components/modalEditRole.tsx`), que lista os
  vínculos `{ churchId, churchName, role }` de cada pessoa.
- Quem tem vínculo de admin numa igreja passa pelo `RequireEventRole` em
  qualquer evento dela (não pela lista de igrejas): a permissão efetiva é a
  mais alta entre os vínculos da pessoa, e a igreja do evento entra na conta
  para decidir se a rota abre.

Não confirmei no código desta pasta se há limite de quantas pessoas podem ser
líder espiritual/admin de uma mesma igreja, nem regra de que uma pessoa não
possa ser admin de mais de uma igreja — isso está fora de
`src/features/admin/churches` e `src/pages/admin/churches`.

Arquivos: `src/features/admin/churches/index.tsx`, `src/features/admin/users/components/modalEditRole.tsx`, `src/components/requireRole/index.tsx`.
