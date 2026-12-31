# Usuários (/admin/usuarios)

Gestão de usuários pelo admin: listagem, permissões por igreja, cadastro e
edição de dados pessoais. O formulário de dados (`Form`, em
`src/features/admin/users/components/form.tsx`) é compartilhado com o cadastro
público e a edição de perfil — ver `docs/login-e-cadastro.md` e `docs/perfil.md`
para essas outras telas; aqui o foco é o que muda no uso pelo admin.

## Listagem (`/admin/usuarios`)

- **Acesso:** só **dev e super admin** (`SUPER_ADMIN_ROLES`). As igrejas (admin, tesouraria) não veem a tela nem o item no menu: chegam numa pessoa pelos inscritos do evento e pela tela de Membros (menu ⋮ → "Ver cadastro"), que abrem a edição abaixo.
- **Resumo na faixa** (`CardsStatus`): quatro crachás pendurados. Total de usuários, quantos têm acesso ao painel (`ADMIN_AREA_ROLES`), quantos estão em algum evento `ACTIVE` agora (sem recorte de período) e quantos estão sem nome de crachá (`badgeName`) — esse último importa porque o PDF de crachás descarta em silêncio quem não tem o campo preenchido.
- **Busca:** por nome ou CPF, no cliente.
- **Sem seletor de igreja:** os usuários são do sistema, e não de uma igreja — o que a igreja tem são membros (tela de Membros). A lista e os cards mostram todos os cadastrados.
- **Tabela ou cards:** um botão na barra troca a visão; no celular são sempre cards (um crachá por pessoa, `CartaoDoUsuario`). É o mesmo DataGrid nas duas, então busca, filtro, seleção, paginação (5 por página; 10, 25, 50 e 100) e exportação valem igual. Nos cards, sem cabeçalho de coluna, a ordem sai de um campo na barra.
- **Colunas:** foto, nome com o nome do crachá embaixo (coluna "Nome/Crachá", como na lista de inscritos do evento; a busca também acha pelo crachá), CPF, data de nascimento, contato (celular/e-mail, cada um copiável ao clicar), religião, eventos em que a pessoa está inscrita que ainda vão acontecer ou estão acontecendo — status `ACTIVE` e término hoje ou depois, contando só o dia (chip clicável que leva para a aba de inscritos do evento) e data de cadastro. A coluna "Permissão" mostra um chip por vínculo de igreja (`churchRoles`) para o super admin — ex. "Admin · Igreja X" — e, para quem não é super admin, só o perfil efetivo. A altura da linha é automática (`getRowHeight` `'auto'`): os chips de eventos quebram em várias linhas, e com a altura fixa de antes vazavam por cima da linha de baixo.
- **Seleção e edição em massa:** a tabela tem caixa de seleção por linha (`checkboxSelection`). Marcar é só pela caixa: as células copiam o valor no clique, e cada cópia marcaria a pessoa sem querer. A busca esconde linhas sem desmarcar quem já foi marcado (`keepNonExistentRowsSelected`).
  - **Barra flutuante** (`BarraDeSelecao`, `src/components/barraDeSelecao`, a mesma da lista de eventos): aparece no pé da tela enquanto há alguém marcado, com a quantidade, "Editar permissão" (só para admin) e o X que limpa a seleção. No celular ocupa a largura e o botão diz só "Permissão", com o texto cortando antes de quebrar. O card da tabela ganha margem embaixo enquanto a barra está na tela, só o suficiente para a página rolar e a tabela e a paginação saírem de trás dela: a altura da barra e a distância dela do fundo, mais 8px de folga, descontado o respiro que a página já tem (44px no celular, 52px na tela grande). A contagem do rodapé da tabela fica escondida: seria a mesma da barra.
  - **Modal "Editar permissão"** (`ModalPermissaoEmMassa`): escolhe a igreja (o super admin vê todas; o admin, as que administra; com uma só, ela já vem escolhida) e o perfil, em cartões: Admin, Tesouraria ou "Sem perfil nesta igreja", que tira o acesso ao painel dela. Muda só a igreja escolhida; o que cada pessoa tem nas outras fica como está. Chama `PUT /users/permissions`.
  - **Resultado:** tudo certo vira toast e a seleção limpa. Se o servidor recusar alguém (a própria conta, super admin, gente fora do alcance), a janela mostra quantos foram atualizados e a lista de quem ficou de fora com o motivo; ao fechar, só esses continuam marcados na tabela.
  - A exportação e a impressão da tabela também respeitam a seleção (exportam só os marcados, quando há).
- **Sem resposta do servidor:** "Não deu para buscar os usuários", com "Tentar de novo"; o resumo da faixa some, para não mostrar zero.
- **Menu de ações (três pontos, `MenuDoUsuario`):** "Ver detalhes do usuário" (abre a edição) e "Editar Permissões" (abre o modal de papéis). Os dois ficam desabilitados quando a linha é uma conta Dev e quem está olhando não é Dev — o servidor recusa a alteração com 403, e o menu evita a pessoa esbarrar nesse erro.
- **Bloquear / Desbloquear conta** (menu da linha, só super admin e dev): some na própria conta e, para o super admin, nas contas de super admin e dev (só um dev bloqueia essas — a mesma regra do servidor). Abre o `ModalBloqueio`:
  - **Bloquear:** explica o efeito (não entra mais, quem estiver logado cai na hora, inscrições e pagamentos ficam) e pede o **motivo**, obrigatório (3 a 500 caracteres), com o aviso de que só o painel vê — a pessoa lê apenas "Sua conta está bloqueada. Fale com a organização.".
  - **Desbloquear:** mostra o motivo, quem bloqueou e quando, e confirma.
  - **Na tabela:** conta bloqueada ganha o chip vermelho "Bloqueada" acima do nome, com o motivo no tooltip.
  - Chamadas: `PUT /users/:id/block` e `DELETE /users/:id/block` (`api/acoesDaConta.ts`). Regras completas no backend, `docs/autenticacao.md`.
- **Excluir conta** (menu da linha, só **dev**, nunca na própria conta): abre o `ModalExcluirConta`, no mesmo desenho do "Apagar evento" — diz o que vai junto (permissões, contas Google, aceites de termo), que não há como desfazer, e pede que se digite EXCLUIR. Conta com histórico (inscrição, pagamento, check-in, quarto, equipe, notícia) o servidor recusa, e a recusa aparece no próprio diálogo com o que a conta tem; o texto lembra que, nesse caso, o caminho é bloquear. Chama `DELETE /users/:id` (`api/acoesDaConta.ts`); regras no backend, `docs/usuarios.md`.

Arquivos: `src/pages/admin/users/index.tsx` e, em `src/features/admin/users/components/`, `list.tsx`, `cardsStatus.tsx`, `cartaoDoUsuario.tsx`, `celulasDoUsuario.tsx` (o conteúdo de cada coluna, o mesmo na tabela e no card) e `menuDoUsuario.tsx`.

## Papéis do usuário (roles)

| Perfil | Valor | Escopo |
| --- | --- | --- |
| Dev | -1 | interno; atravessa todas as igrejas; só outro Dev altera a conta |
| Super Admin | 1 | atravessa todas as igrejas; não fica preso a nenhuma |
| Admin | 2 | por igreja — administra os eventos e inscritos daquela igreja |
| Tesouraria | 3 | por igreja — acesso restrito a abas financeiras (era "Financeiro") |
| Usuário | 5 | sem vínculo administrativo; é o perfil de quem só se inscreve em eventos |

- **Permissão por igreja:** Admin e Tesouraria são vínculos (`churchRoles`), não um valor único — a mesma pessoa pode ser admin de uma igreja e tesouraria de outra ao mesmo tempo. `role` no usuário é o perfil efetivo (o mais alto entre os vínculos, ou super admin/usuário comum); é o que decide se ela alcança uma rota. Em qual igreja ela é o quê, quem responde é `churchRoles`.
- **Tesoureiro(a) de evento:** não é perfil, é vínculo com um evento (básico ou completo), dado pelo admin da igreja nos detalhes do evento. Quem é só isso continua usuário comum, mas entra no painel nos eventos dele — ver `docs/tesouraria.md`, seção "Tesoureiro(a) de evento".
- **Sem vínculo nenhum:** a pessoa é usuário comum — não entra no painel, mas continua podendo se inscrever em evento de qualquer igreja.
- **Editar permissões (`ModalEditRole`):** lista os vínculos atuais (igreja + perfil), permite trocar o perfil de um vínculo, remover um vínculo ou adicionar um novo. Uma igreja só entra uma vez na lista. Quem edita só pode conceder vínculo nas igrejas que administra (`igrejasQueAdministra`); o super admin concede em qualquer igreja.
  - **Interruptor "Super admin"** (só visível ao super admin, e não sobre conta Dev): ligá-lo apaga todos os vínculos de igreja ao salvar, porque o super admin não é de igreja nenhuma.
  - **Conta Dev:** o modal não a rebaixa — ao salvar, o perfil Dev é preservado independente dos vínculos mostrados, e o formulário fica travado (com aviso) para quem não é Dev.
  - **Vínculo "pendente":** se a pessoa escolher igreja e perfil no formulário de adicionar e clicar direto em Salvar (sem clicar em Adicionar antes), o vínculo montado nos campos entra na gravação do mesmo jeito.

Arquivo: `src/features/admin/users/components/modalEditRole.tsx`.

## Cadastro pelo super admin (`/admin/usuario/cadastrar`)

- Só dev e super admin: o botão de cadastrar mora na listagem.

- Mesmo `Form` de dados pessoais do cadastro público, sem a seção de senha (a conta criada pelo admin ainda não tem senha própria).
- Envia `role: 5` (usuário comum) — o cadastro pelo admin não atribui permissão; isso é feito depois, pelo modal de permissões.
- Ao salvar, volta para a listagem de usuários.
- Envia para `POST /users/panel` (`usePostCreateUserPeloPainel`), e não para
  o cadastro público: a conta nasce sem sessão e a resposta não traz token. Pela
  rota pública, cada cadastro feito aqui abria uma sessão no nome da pessoa e
  deixava o token dela no navegador do admin.

Cadastrar e editar usam a mesma moldura (`MolduraDoCadastro`): a foto e a lista das partes do cadastro ao lado (`NavegacaoDasPartes`; no celular, uma fita presa em cima), as partes em cartões e a barra de salvar no pé (`BarraDeSalvar`). A lista marca com um ponto vermelho a parte que tem campo com erro, e a barra diz quantos faltam conferir.

Arquivos: `src/pages/admin/users/register/index.tsx`; `molduraDoCadastro.tsx`, `navegacaoDasPartes.tsx`, `barraDeSalvar.tsx` em `src/features/admin/users/components/`; `src/features/admin/users/partesDoCadastro.ts`.

## Edição pelo admin (`/admin/usuario/:id/editar`)

- **Quem abre:** dev, super admin e o admin da igreja da pessoa (`ADMIN_ROLES`; a API confere a igreja). O admin chega aqui pelos inscritos do evento ou por Membros. Aberta direto pela URL, o voltar leva o super admin à lista de usuários e o admin a Membros.

- **Abre em modo leitura:** os dados aparecem como texto, não como campos editáveis. O botão "Editar" libera a edição; "Cancelar" descarta e volta a exibir os dados salvos.
- **Foto de perfil:** upload de arquivo ou captura por webcam (`WebcamModal`); a foto escolhida fica pendente até o "Salvar" — só então é enviada (`POST` separado do PUT de dados).
- **Permissão fora do formulário:** o `PUT` desta tela nunca envia `role` — quem muda o acesso é só o modal de permissões, para uma edição de dados pessoais nunca rebaixar ou promover ninguém por acidente.
- **CPF editável** aqui (diferente da edição do próprio perfil, onde o CPF é a identidade de acesso e fica travado).

Arquivo: `src/pages/admin/users/edit/index.tsx`.

## Campos do formulário (`Form`)

| Campo | Obrigatório | Regra |
| --- | --- | --- |
| Nome completo | Sim | — |
| Nome do crachá | Não | some do crachá impresso se vazio (ver card "Sem nome no crachá") |
| CPF | Sim | 11 dígitos |
| Data de nascimento | Sim | define se exige dados do responsável |
| Celular | Sim | telefone válido com máscara |
| Contato de emergência | Sim (menor de idade: some, vira "Telefone do responsável") | telefone válido |
| E-mail | Sim | formato de e-mail válido; vazio é barrado no zod e no servidor; não pode ser de outro cadastro (o servidor responde 409) |
| Profissão | Sim | mínimo 2 caracteres |
| CEP | Sim (formato) | 8 dígitos quando preenchido; busca automática de endereço |
| Rua, Bairro, Cidade, Estado | Sim | preenchidos pela busca de CEP ou à mão |
| Número | Sim | texto livre — aceita "s/n" ou "120-A" |
| Dados de saúde (diabetes, hipertensão) | Só com consentimento | exigidos apenas quando "Autorizo o uso dos dados de saúde e de religião" está marcado |
| Observações | Não | alergias etc. |
| Religião | Não | trava em "Não informado" sem o consentimento acima |
| Igreja (congregação) | Não | texto livre — pode ser igreja fora do sistema |
| Ministério | Não | cargo de liderança na igreja |
| Nome do pastor | Não | — |
| Nome do responsável | Só se menor de 18 anos | exigido junto do telefone do responsável |
| Indicado por | Sim | quem indicou o evento, mínimo 2 caracteres |

### Endereço e busca automática de CEP

- Digitar os 8 dígitos do CEP dispara uma consulta ao ViaCEP; a resposta preenche rua, bairro, cidade e estado.
- **BrasilAPI de reserva (`useBuscaCep`):** o ViaCEP não tem todos os CEPs — falta parte dos CEPs gerais de município, como o 59280-000 (Macaíba/RN), e para eles responde "não existe". Quando o ViaCEP não acha ou está fora do ar, a consulta vai à BrasilAPI (`/api/cep/v1`), que junta outras bases; só é "CEP não encontrado" quando nenhuma das duas acha. O mesmo hook serve o cadastro de eventos.
- Cada campo preenchido pela consulta é travado individualmente (cadeado, somente leitura) — não o bloco inteiro, porque em municípios de CEP único o ViaCEP devolve a rua vazia, e travar tudo impediria completá-la à mão.
- Apagar um dígito do CEP destrava tudo de novo.
- CEP não encontrado ou serviço fora do ar: destrava os campos e mostra erro, mas não bloqueia o cadastro — o endereço pode ser preenchido manualmente. O link "Endereço errado? Editar manualmente" também destrava tudo.
- Cadastro antigo aberto para edição começa destravado: o dado gravado não veio de consulta nenhuma, então travar impediria corrigir justamente um endereço errado.

### Menor de idade e responsável

- **Idade de corte:** menor de 18 anos (`GUARDIAN_REQUIRED_BELOW_AGE`; era 16 até 13/10/2026), calculada a partir da data de nascimento.
- Abaixo dessa idade, o formulário exibe a seção "Dados do responsável do menor" com **Nome do responsável** (obrigatório) e reaproveita o campo de contato de emergência como **Telefone do responsável** (o rótulo muda, o campo é o mesmo).
- Em modo leitura, um cadastro salvo quando a pessoa era menor continua mostrando os dados do responsável mesmo que a idade calculada hoje já tenha passado dos 18 anos — o dado gravado não desaparece da tela.

### Dados de saúde e religião (consentimento)

- Diabetes, hipertensão e religião só ficam disponíveis para preencher com o consentimento explícito ("Autorizo o uso dos dados de saúde e de religião deste cadastro"), amparado no art. 11 da LGPD. Sem ele, os campos aparecem travados em "Não informado" e o servidor descarta o que vier de qualquer forma.
- Desmarcar um consentimento que já estava dado mostra aviso: ao salvar, os dados de saúde e religião deste cadastro são apagados.
- O envio ao servidor só leva `sensitiveDataConsent` quando ele muda em relação ao que o formulário abriu — assim, um admin que corrige só o telefone de um cadastro antigo (com saúde já registrada, sem o consentimento ainda marcado no sistema) não revoga esse consentimento por engano.

Arquivos: `src/features/admin/users/components/form.tsx`, `src/features/admin/users/constants.ts` (`REGISTER_USERS_SCHEMA`), `src/features/admin/users/utils.ts`.

## Associar usuário a evento (associateEvent)

As telas `src/pages/admin/users/associateEvent/index.tsx` e
`src/pages/users/associateEvent/index.tsx` — que ligariam um usuário a um
evento perguntando se ele participa como cursilhista ou cursilheiro (`worker`)
— estão **inteiramente comentadas** e sem rota registrada (a rota em
`src/pages/admin/users/routes/index.tsx` também está comentada). O hook que
faria a chamada, `usePostCreRelationEventToUser`
(`src/features/admin/users/api/postRelationEventUser.tsx`, `POST
/users/:idUser/event/:idEvent`), existe mas não é usado em nenhum componente
ativo. Hoje a associação de usuário a evento acontece pelo fluxo normal de
inscrição no evento (ver `docs/inscricao-no-evento.md`), não por esta tela.

## Pontos de atenção

- `src/pages/users/routes/index.tsx` (rotas do módulo `pages/users`) está inteiramente comentado e não é montado em lugar nenhum — as rotas reais de cadastro/edição pública vivem em `src/routes/index.tsx` e em `src/pages/admin/users/routes/index.tsx`.
- `src/pages/users/edit/index.tsx` não é referenciado por nenhuma rota encontrada no código — parece ser uma versão anterior da edição pelo admin, hoje substituída por `src/pages/admin/users/edit/index.tsx`.
- `src/pages/admin/users/utils.ts` e `src/pages/users/utils.ts` (`getRole`) não têm nenhum import ativo encontrado no código.
- As regras de servidor (campos aceitos, vínculos por igreja, o que cada perfil edita) estão no `ic-backend`, em `docs/usuarios.md`.

## Filtro e ordenação das colunas (08/12/2026)

Lista de usuários: Data de nascimento vira data de verdade (`type: 'date'`), Contato (celular e e-mail; a linha não tem o campo `contato`, e a coluna não filtrava nada), Eventos (os nomes dos chips) e Permissão (o texto dos chips, com a igreja para o super admin). O valor de cada coluna (`valueGetter`) é o texto que aparece na tela, e não o código guardado: é com ele que o filtro e a ordenação do cabeçalho comparam, e é ele que vai para a exportação. Com o código no valor, filtrar "Pago" ou "Lançamento manual" não achava nada, e a ordenação seguia a ordem dos códigos.
