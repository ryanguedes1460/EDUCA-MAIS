# Meu Vestibular (`#vestibular`)

Área do plano **Meu Vestibular** (recurso `vestibular`, veja [ASSINATURAS.md](ASSINATURAS.md)). Quem não assina vê a apresentação com o preço e o botão de assinar.

## O que a pessoa recebe
- **Até 5 faculdades** (lista de `js/data/instituicoes.js`, mais IME e faculdade particular), 10 a 40 questões por dia e matérias que quer reforçar.
- **Questões do dia**: cerca de 15% de revisão do que errou, 35% de reforço nos pontos fracos e o resto dividido entre as faculdades. A lista é a mesma em todos os aparelhos e muda a cada dia.
- **Treino intensivo**: 15 questões dos conteúdos com menos de 60% de acerto. Sem histórico, usa as matérias marcadas.
- **Simulado por faculdade**: 15 a 60 questões, 3 minutos por questão, com correção no fim.
- **Flashcards exclusivos**: 10 novos por dia, numa coleção própria, com revisão espaçada.

## De onde vêm as questões
`js/lib/vestibular.js` liga cada faculdade aos estilos de prova do banco:
- **vestibular próprio** (USP, Unicamp, UEMA...): questões autorais no estilo dela. Quando falta uma matéria nesse estilo, entram as do ENEM. ITA e IME recebem só Matemática, Física e Química;
- **demais**: ENEM oficial e estilo ENEM, mais o estilo da região quando existe.

A divisão entre matérias (`PESOS`) é uma escolha de estudo da Educa Mais, não o peso oficial dos editais.

## Faculdades por pedido
`conteudo/faculdades.json` tem as instituições do Censo da Educação Superior 2024 que não estão em `instituicoes.js` (`node scripts/gerar-faculdades.mjs` refaz o arquivo). O id delas é `ies:<código do INEP>`.

1. Ao salvar a escolha, o servidor grava o pedido com prazo de 24 horas (`faculty_requests`). O prazo é marcado no servidor.
2. Na mesma hora a pessoa já treina com o ENEM e o estilo de prova do estado.
3. A administração responde em **Administração > Faculdades pedidas** (`faculty_kits`): escolhe os estilos das questões ou avisa que não há prova pública. A resposta vale para todos que escolherem aquela faculdade.
4. Se o prazo passar sem resposta, a tela muda sozinha para "Treino geral" e diz que ainda não há questões no estilo próprio.

## Área particular
Tabela `private_area`: uma conta com a parte `geral` gravada no banco vê, em Meu Vestibular, a contagem de dias, conteúdos, provas, videoaulas, flashcards e a revisão total. Só a própria conta lê (nem outra administração), e pela internet ela só muda a parte `estado` (o andamento). **O conteúdo não fica neste repositório**: está nos arquivos do projeto, em `instalacao/`.

## Banco de dados (migração `20261224001700_meu_vestibular.sql`)
- `vestibular_profiles`: escolhas da pessoa. Só ela lê; só grava quem tem o plano.
- `vestibular_cards`: flashcards exclusivos. O servidor só entrega com `plan_allows('vestibular')`.

**O texto dos cartões não fica neste repositório**, que é público. Ele está nos arquivos do projeto, em `instalacao/meu-vestibular/` (`cartoes.txt` e o SQL pronto). Não o adicione aqui.

Os cartões já recebidos continuam na conta se a assinatura acabar; os novos param de chegar.
Sem a migração, a aba abre normalmente e informa que as assinaturas ainda não começaram.
