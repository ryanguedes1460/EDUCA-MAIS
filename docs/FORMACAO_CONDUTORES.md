# Educa Mais — Formação de Condutores (CNH)

Área de estudos para a prova teórica do DETRAN e a primeira habilitação. Atualizado em 01/12/2026 (versão 3.1, em desenvolvimento).

## O que o aluno tem
Tudo fica no menu **Habilitação > Formação de Condutores** (`#condutores`; também abre por `#cnh`, `#detran` e `#habilitacao`).

| Parte | O que faz |
|---|---|
| Painel | Questões feitas, acerto, simulados, aprovações, acerto por assunto, recomendações (conteúdos com menos de 70% de acerto e assuntos ainda não estudados) e o aviso de origem das questões |
| Assuntos | Os 9 assuntos do conteúdo programático. Cada um tem resumo, aulas explicativas, prática por conteúdo, simulado do assunto e flashcards |
| Placas | 63 placas (regulamentação, advertência, indicação, serviços e obras) desenhadas pela plataforma. Modo estudar (vira o cartão) e modo testar, treino com 20 questões de placas e criação de flashcards |
| Simulados | Prova completa (30 questões, 4 alternativas, mínimo de 20 acertos, tempo configurável a partir de 60 min) e simulado por assunto. Correção automática, porcentagem, aprovado ou não, explicação de cada alternativa, gráfico de evolução e histórico |
| Revisão | Revisão inteligente (erros atuais, conteúdos fracos e questões nunca vistas), plano de estudos em ordem de prioridade e botão para montar o cronograma da CNH |
| Regras | Regra nacional da prova e escolha do estado, com o aviso de que datas, taxas, agendamento e locais são do DETRAN de cada estado |

Reaproveita o que já existia: a tela Questões faz o simulado e a correção (`#questoes/novo-simulado`), o histórico fica em `exam_attempts` e `answers`, os erros viram flashcards automaticamente, o cronograma ganhou o objetivo "CNH" e a busca encontra a área.

## Origem das questões (regra da plataforma)
- As 351 questões são **autorais da Educa Mais**: nível `cnh`, banca "Educa Mais · Formação de Condutores" (id 90, tipo autoral), código `CNH-XXX-0000`.
- A referência de cada uma diz o fundamento (artigo do CTB ou resolução do CONTRAN) e termina com "Não é questão oficial do DETRAN nem do Banco Nacional de Questões da SENATRAN."
- O Banco Nacional de Questões da SENATRAN não é público. Por isso nenhuma questão é apresentada como oficial.
- Questão de prova anterior só pode entrar como tal com a origem comprovada: escolha a instituição (crie a banca do DETRAN em Matérias e categorias), o ano, e escreva na referência onde a prova foi publicada. O painel mostra "Prova anterior" para toda questão que não é autoral.

## Regras usadas (conferidas em 01/12/2026)
Resolução CONTRAN nº 1.020/2025 (publicada no DOU de 09/12/2025):
- prova teórica com 30 questões de 4 alternativas, aprovação com pelo menos 20 acertos (arts. 31 a 34);
- tempo mínimo de 1 hora (o dobro para pessoas com dislexia, TDAH ou TEA);
- questões sorteadas do Banco Nacional de Questões da SENATRAN;
- curso teórico sem carga horária mínima; aulas práticas com no mínimo 2 horas;
- tentativas sem limite, com a segunda gratuita.

Esses números ficam em `app_settings.cnh_regras` e podem ser mudados pela administração quando a norma mudar. O resumo "Como é a prova teórica" fica em `driver_materials` e também pode ser editado.

Os 9 assuntos seguem o conteúdo programático do curso teórico: legislação de trânsito, placas e sinalização, circulação e conduta, direção defensiva, primeiros socorros, meio ambiente e cidadania, mecânica básica, infrações e penalidades, situações práticas.

## Administração
**Administração > Formação de Condutores** (permissão `content.manage`):
- **Questões**: lista das questões da área com filtro por assunto, situação e palavra-chave, contagem por assunto e origem (autoral ou prova anterior). "Nova questão de CNH" abre o editor já com nível, banca autoral e referência preenchidos. Editar, arquivar (tira do ar e guarda as respostas) e excluir (só sem respostas) usam o editor de sempre, com histórico de versões.
- **Resumos, aulas e regras**: criar, editar, publicar, arquivar, excluir e mudar a ordem dos materiais. Campos: tipo (resumo, aula, regra por estado, aviso), assunto, estado (UF), título, resumo curto, texto, fundamento legal, link oficial (só `https://`), vídeo, duração, data de conferência com a lei e ordem.
- **Regras da prova**: muda número de questões, acertos mínimos, tempo e fonte (precisa de `settings.manage`).
- **Placas (imagens)**: o código pronto para colar a imagem de uma placa numa questão ou material, por exemplo `![R-1](conteudo/placas/r-1.svg)`.

Por aluno: em Alunos e liberação, a parte "Formação de Condutores (CNH)" pode ser liberada ou bloqueada como as outras (`condutores` em `blocked_features`). Professores (`teacher.area`) leem os materiais e usam as questões nas listas.

## Banco de dados
Migração `supabase/migrations/20261202001500_formacao_condutores.sql` (pode rodar de novo sem duplicar):
- nível `cnh` em `questions.level` e `profiles.study_profile`; `condutores` nas partes que podem ser bloqueadas por aluno;
- tabela `driver_materials` com RLS: lê quem está ativo e não tem a parte bloqueada (só publicados), a equipe com `content.manage` e professores; grava só `content.manage`; toda alteração vai para a auditoria;
- `app_settings.cnh_regras`; área 6, matérias 40 a 48, conteúdos a partir de 900, banca 90 e os 19 materiais iniciais.

As questões ficam em `supabase/banco-de-questoes/condutores-01.sql`.

**Ordem para instalar no Supabase** (só com autorização): 1) a migração; 2) `condutores-01.sql` no SQL Editor. Enquanto o servidor não tiver a migração, o app continua funcionando e a área avisa a administração; quem usa o app com conta só vê as questões de CNH depois que elas estiverem no servidor.

## Para quem programa
- Conteúdo: `scripts/condutores/` (questões por assunto, placas em SVG e materiais) e `node scripts/gerar-condutores.mjs`, que gera `conteudo/condutores.json`, `conteudo/placas/*.svg`, `js/data/placas-cnh.js`, a migração e o SQL das questões. É determinístico (mesmos ids). Depois rode `npm run build` e `npm test`.
- Telas: `js/app/telas/condutores.js` (aluno) e `js/views/admin-condutores.js` (administração). Lógica sem tela: `js/lib/condutores.js`.
- Ids: questões `e4000000-0000-4000-a000-…`, alternativas `…-b000-…`, materiais `…-c000-…`.

## Manter atualizado
- A cada mudança no CTB ou nas resoluções do CONTRAN: revise as questões do assunto (filtro por assunto no painel), arquive as desatualizadas e atualize os materiais e a data "conferido com a lei".
- Fontes: CTB (Lei nº 9.503/1997) no planalto.gov.br; resoluções do CONTRAN e o Manual Brasileiro de Sinalização de Trânsito no gov.br/transportes (SENATRAN); o DETRAN de cada estado para datas, taxas e agendamento.
