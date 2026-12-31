# Oportunidades

Módulo do plano (`OPPORTUNITIES`) de vagas de emprego. O admin da igreja
publica vagas (na própria igreja ou na empresa de um membro), cada uma com o
seu formulário de candidatura. Os membros se candidatam, e o admin vê as
candidaturas e as exporta para mandar a quem ofereceu a vaga. Regras, rotas
e formato do formulário em `ic-backend/docs/oportunidades.md`.

## Vitrine do membro (`/oportunidades`)

- **Quem vê:** a barra lateral da área do participante mostra Oportunidades
  só a quem é membro de uma igreja com o módulo no plano
  (`memberChurch.modulos` da sessão). Quem abrir o endereço sem isso lê o
  motivo, e a tela nem consulta a API.
- **Filtros** (na linha das abas, só em Vagas e quando há vagas), feitos na
  tela sobre a lista que a API já entrega:
  - busca por nome ("Pesquisar vaga por nome"), que procura no título e em
    quem oferece, sem diferenciar acento nem maiúsculas;
  - "Publicada entre" (`SeletorDeIntervalo`, só datas, sem futuro). As duas
    pontas podem ficar vazias ("qualquer data" e "hoje"), e o fim vale o
    dia inteiro.
  - Se nada passar pelos filtros, a tela diz isso.
- **Agrupamento:** pelo mês de publicação ("Novembro de 2026", "3 vagas" num
  chip), das mais novas para as mais antigas.
- **Contratos** (`components/cardDaVaga.tsx`), o cartão próprio do módulo: a
  página de **"contrato de trabalho"** da carteira, em 3, 2 ou 1 coluna
  (`gradeDeVagas.ts`).
  - fundo de segurança de arcos finos na cor do módulo e, no lugar da foto
    3x4, o **crachá pequeno** (`crachaPequeno.tsx`) com a logo e a fita na cor
    dela (`vaga.cor`; sem ela, a do módulo);
  - anotados em fonte de máquina sobre linhas pontilhadas: Empregador, Cargo,
    Local ("—" sem local) e Remuneração ("A combinar" sem salário);
  - no pé, a assinatura do empregador em branco e a situação
    (`etiquetaDaVaga.tsx`): "Encerrada" (a página apaga), "✓ Candidatura
    enviada" ou o prazo quando está acabando; fora isso, "até dd/mm". As
    encerradas só aparecem para quem se candidatou;
  - o cartão inteiro abre o crachá (também com Enter e espaço). Com `rodape`,
    o pé é outro e, sem `onAbrir`, o cartão não é clicável;
  - ao chegar na tela, o contrato assenta e o crachá balança (sem animação
    com `prefers-reduced-motion`).
- **Detalhes** (`components/modalDetalhesDaVaga.tsx`): só o **crachá de
  "estamos contratando"** sobre o fundo escurecido. Fecha no X, no Esc ou
  clicando fora. Vai até 620px de altura (ou 90% da tela).
  - **Frente:** logo e quem oferece, "Estamos contratando!" (ou "Vaga
    encerrada"), o título, a descrição até onde couber
    (`descricaoCortada.tsx`, a ponta esmaece), a ficha (local, salário,
    candidaturas até, publicada em) e **Candidatar-me** ou **Ver
    candidatura**.
  - **Ver mais** só aparece quando o texto passa do corte, e vira o crachá. O
    **verso** (`descricaoPaginada.tsx`) traz a descrição inteira em páginas:
    são colunas CSS da largura da área, e o navegador quebra o HTML onde
    cabe. A face escondida fica `inert`.
  - Do `sm` para cima, um segundo crachá fica atrás, só com "Oportunidade".
  - **Cores** (`paletaDoCracha.ts`): o papel é o do tema; fita, destaques e
    botão são da logo, com o contraste ajustado por `legivelSobre` e
    `textoSobre`. Sem cor (vaga sem imagem ou logo preto e branco), a do
    módulo.
  - **De onde vem a cor:** `corDaImagem.ts` lê os pixels da logo quando ela é
    escolhida, com o arquivo ainda no navegador (ler a do bucket esbarraria no
    CORS), e a cor vai junto no upload.
- A vaga aberta fica no endereço (`?vaga=<id>`): a notificação de vaga nova
  e o voltar da candidatura caem direto no modal dela.

## Propor uma vaga (membro)

Qualquer membro que vê as vagas pode propor uma. Ela só vai ao ar depois que
o admin aprova.

- **Onde:** o botão **Propor vaga** no cabeçalho da vitrine, e a aba
  **Minhas propostas** ao lado de **Vagas** (`?aba=propostas`, onde cai o
  aviso de proposta aprovada ou recusada).
- **Página da proposta** (`pages/oportunidades/proposta.tsx`): em
  `/oportunidades/propor` para propor e `/oportunidades/propostas/:id` para
  editar a pendente. É o mesmo formulário do admin (`FormularioDaVaga`: a
  vaga, o salário, a data, a descrição, o formulário de candidatura com a
  prévia). No topo, o aviso: a proposta vai para o admin, que pode ajustar,
  aprovar ou recusar, e só aparece aos membros aprovada. Aprovada, quem
  propôs vê nome, celular, e-mail, currículo e respostas dos candidatos,
  para usar só no processo da vaga. Decidida, a página não edita mais e diz
  isso.
- **Minhas propostas** (`components/minhasPropostas.tsx`): os **mesmos
  contratos da vitrine**, na mesma grade, com o pé
  trocado pela situação da proposta e as opções dela. O card em si não abre
  nada: quem age são os botões do pé.
  - **Pendente:** "Aguardando aprovação" (laranja) e os botões **Editar** e
    **Retirar** (com confirmação).
  - **Aprovada:** "✓ Aprovada" (verde), ou "Encerrada" (cinza) quando a vaga
    fechou, e o botão **"N candidaturas ›"**, que abre a mesma página do
    admin (`/oportunidades/propostas/:id/candidaturas`), com a etapa, a
    anotação, o currículo pela rota da proposta e a exportação.
  - **Recusada:** "Recusada" (vermelho) e o motivo embaixo (ou "Recusada sem
    motivo informado").
  - Sem nenhuma, um convite para propor.

## Candidatura (`/oportunidades/:id/candidatura`)

`pages/oportunidades/candidatura.tsx`. Página, e não modal: o formulário pode
ser longo, e no celular o modal fica apertado.

- **Ao lado** (no celular, antes do formulário): o resumo da vaga, com a faixa
  na cor da logo, e **Seus dados**.
- **Seus dados:** nome, e-mail e celular, vindos do perfil (`useGetMe`), com
  link para editar. Sem celular, a página pede o cadastro no perfil e não
  deixa enviar.
- **Campos**, na ordem que o admin definiu:
  - currículo: botão de arquivo, só PDF até 5 MB, conferido antes de subir;
  - pretensão salarial: valor ou mínimo, e máximo opcional;
  - mensagem e resposta livre: texto com contador;
  - cada rede social: um campo de link com exemplo;
  - seleção: select;
  - opção única: radio;
  - caixas de marcação: checkboxes.
- Obrigatório leva o asterisco. Enquanto falta algum, o botão fica desligado
  e a página diz o que falta. Quem confere de verdade é a API, e a mensagem
  dela vira o toast.
- Antes do envio aparece o aviso de privacidade.
- **Já se candidatou:** a página mostra o que foi enviado e o botão
  **Retirar candidatura** (com confirmação). Para mudar, retira e manda de
  novo.
- Quem não é membro, ou é de igreja sem o módulo, lê o mesmo motivo da
  vitrine, e a página nem consulta a API. Vaga encerrada em que a pessoa não
  se candidatou: "não está mais recebendo candidaturas".

## Painel (`/admin/oportunidades`)

- **Quem vê:** só o admin da igreja (e dev/super admin), com o módulo no
  plano: rotas com `ADMIN_ROLES`; a tesouraria não tem o item no menu. O
  seletor de igreja do topo (`ChurchScopeBar` + `useIgrejaSelecionada`)
  escolhe de qual igreja são as vagas.
- **Abas** (`NavTabs`, no endereço como `?aba=`): **Pendentes** (as
  propostas dos membros), **Abertas**, **Encerradas** (a vencida entra aqui)
  e **Recusadas**, com a quantidade de cada uma, na barra da tabela. Sem aba no endereço, abre
  em Pendentes se houver alguma; senão, em Abertas. **Nova oportunidade**
  fica no cabeçalho.
- **Lista** (`components/listaDaIgreja.tsx`, só do painel;
  as ações de cada linha vêm de quem usa): vaga (a logo, o título e, com
  ícone, quem oferece, local e salário; na
  recusada, o motivo), candidaturas (botão com a contagem; "—" fora da
  aprovada), data com quem publicou ("proposta por Fulano" na proposta),
  data final com o prazo embaixo na aberta ("Faltam 3 dias", em laranja
  quando falta uma semana ou menos) e situação em chip: Pendente (laranja), Aberta
  (verde), Encerrada e Vencida (cinza), Recusada (vermelho). Abaixo do `lg`
  cada linha vira um cartão, e a ordem muda por um campo na barra. Ações na
  linha:
  - **pendente:** **Revisar e editar** (a página da vaga, com o aviso de
    que é proposta), **Aprovar** (confirmação: avisa os membros, e quem
    propôs passa a ver os candidatos) e **Recusar** (janela com motivo
    opcional, que vai para quem propôs);
  - **aprovada:** **Editar**; **Encerrar**/**Reabrir**, sem confirmação
    porque é reversível (reabrir uma vencida tira a data final e avisa); e
    **Excluir**, com confirmação, que sugere exportar antes se houver
    candidaturas;
  - **recusada:** só **Excluir**.
- **Publicar e editar** (`pages/admin/oportunidades/editar.tsx`, em
  `/admin/oportunidades/nova`, com o título **Cadastrar oportunidade** e sem
  subtítulo (como o "Cadastrar evento"), e `/admin/oportunidades/:id`; o formulário é
  `components/formularioDaVaga.tsx`, o mesmo da proposta do membro):
  - Em dois passos (`components/passosDaVaga.tsx`): **1. Vaga**, com
    Cancelar e **Próximo**, travado enquanto falta algo (o "Falta:" diz o
    quê); **2. Formulário de inscrição**, com **Voltar** e Salvar, que confere
    os dois. Dá para tocar no passo, mas o 2 só abre com a vaga completa.
    Trocar de passo volta a rolagem para o topo.
  - **A vaga:** imagem (prévia, trocar, remover; sobe depois de salvar),
    Vaga\*, Quem oferece\*, Local e Descrição\* no `ReactQuillEditor`, o editor do sistema,
    com fundo, borda e ícones iguais aos dos campos.
  - **Salário** (opcional): "Valor fixo" ou "Faixa", num
    `ToggleButtonGroup` como o de Nova tesouraria. Valor fixo mostra um
    campo ("Salário"); faixa mostra dois ("De" e "Até"), e o "Até" fica em
    vermelho se for menor que o "De". Voltar para fixo descarta o máximo. A
    vaga com máximo já abre em faixa.
  - **Candidaturas até** (opcional): o `InputDatePicker` do sistema (o
    mesmo da data de nascimento no cadastro de usuário), sem dias passados
    e com o botão de limpar.
  - **Formulário de candidatura** (`components/editorDoFormulario.tsx`), com
    a **prévia** ao lado (`previaDoFormulario.tsx`; no celular, embaixo). Ela
    usa o mesmo `CampoDoFormulario` da candidatura e é só para olhar
    (`inert`).
  - Cada campo é um cartão, com a faixa do módulo à esquerda no que está
    sendo editado, subir/descer, remover e a chave **Obrigatório**. O campo
    pronto cabe numa linha; a pergunta própria tem o enunciado e o tipo de
    resposta.
  - As opções das perguntas de escolha são uma lista de campos, cada um com
    o marcador do tipo (círculo, quadrado ou número) e um X. **Adicionar
    opção** ou Enter na última cria a próxima. **Adicionar campo** oferece os quatro tipos de
    pergunta e os campos prontos que não estão no formulário (um por rede
    social). A vaga nova já vem com Currículo, Pretensão salarial,
    Mensagem, LinkedIn e Instagram.
  - O botão salvar fica desligado e diz o que falta, como na candidatura.
- **Candidaturas** (página, `components/paginaDeCandidaturas.tsx`): o botão
  com a contagem, na lista, leva a `/admin/oportunidades/:id/candidaturas`
  (e, para quem propôs a vaga, a `/oportunidades/propostas/:id/candidaturas`,
  a mesma página).
  - **Números no topo** (`ResumoEmFaixa`): candidaturas, com currículo, novas
    nas últimas 24 horas e selecionadas.
  - **Lista à esquerda:** foto, nome, data, a etapa num chip, o ícone de
    currículo e a pretensão salarial. À vista, busca por nome ou e-mail,
    etapa e ordem (mais recentes, mais antigas, nome); no botão de filtro, "só
    com currículo", "pretensão até" e um filtro para cada pergunta de escolha do formulário
    (seleção, opção única, caixas). "Limpar filtros" volta tudo.
  - **Detalhe à direita:** foto, nome, contato, data e hora da candidatura,
    botões **WhatsApp** (`wa.me`), **E-mail** (com a vaga no assunto) e
    **Copiar contato**. Depois o **acompanhamento** e as respostas na ordem
    do formulário (resposta a campo que saiu vem no fim, com o rótulo de
    quando respondeu), com os links das redes clicáveis. O currículo tem
    **Ver** (numa janela, `visualizadorDeCurriculo.tsx`; alguns celulares não
    mostram PDF ali, e a tela diz para baixar) e **Baixar**. Embaixo,
    **Anterior** e **Próximo**, na ordem da lista filtrada.
  - **Acompanhamento** (interno; o candidato não vê): a **etapa** (Nova, Em
    análise, Entrevista, Selecionada, Descartada), que grava ao escolher, e
    a **anotação interna**, com "Salvar anotação".
  - **Celular:** a lista ocupa a tela; tocar num candidato abre o detalhe,
    com "Todos os candidatos" para voltar. Na tela grande, o primeiro da
    lista já aparece aberto. O candidato aberto fica no endereço
    (`?candidato=<id>`).
  - **Exportar (N):** exporta o que está filtrado. O **PDF**
    (`components/pdfCandidaturas.tsx`) traz a tabela de contato e um bloco
    por candidato com as respostas. O **Excel** tem uma coluna por pergunta
    do formulário, mais nome, celular, e-mail, data e etapa. A anotação, que
    é interna, não vai em nenhum dos dois.
- **Home do painel:** card de Oportunidades para o admin da igreja
  (`modulosDaIgreja.tsx`), como os outros módulos.

## Identidade

Ícone do crachá (o do módulo no Purim)
e a paleta "Mãos à obra" (Ne 2:18), laranja, em
`CORES_DO_MODULO`: claro `#8A3A00` / `#AD4A00` / `#D9650B`, escuro
`#F2B07C` / `#FF9B52` / `#EE7A22` (contrastes conferidos: primária 7,8:1 e
8,6:1 com o texto do botão; secundária 4,9:1 e 7:1; terciária 3,2:1 e
5,2:1). Todas as telas abrem com `TemaDoModulo`.

Arquivos:

- `src/features/oportunidades/`: api, tipos, `formulario.ts` (redes, prazo,
  salário e o espelho das regras da API), `candidaturas.ts` (os filtros da
  lista de candidatos) e os componentes
  (`campoDoFormulario.tsx` é o campo da candidatura, usado também na
  prévia);
- `src/pages/oportunidades/`: a vitrine e a candidatura;
- `src/pages/admin/oportunidades/`: a lista e a página da vaga.
