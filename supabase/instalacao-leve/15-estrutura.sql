-- Educa Mais · instalação leve, estrutura 15 de 15 (gerado por scripts/gerar-sql-leve.mjs)
-- Rode os arquivos desta pasta na ordem dos números. Inclui: 20261202001500_formacao_condutores.sql

-- >>>>>>>>>> 20261202001500_formacao_condutores.sql
-- =====================================================================
-- Educa Mais · Migração 15: área "Formação de Condutores" (preparação para a prova teórica do DETRAN).
-- Gerado por scripts/gerar-condutores.mjs. Não apaga nada; pode rodar de novo.
--  - nível de questão "cnh" e perfil de estudo "cnh";
--  - parte "condutores" que a administração libera ou bloqueia por aluno;
--  - tabela driver_materials (resumos, aulas, regras por estado), editável pelo painel;
--  - regras da prova (app_settings.cnh_regras), editáveis pelo painel;
--  - área, matérias, conteúdos e banca autoral da categoria.
-- As questões ficam em supabase/banco-de-questoes/condutores-01.sql.
-- =====================================================================

alter table public.questions drop constraint if exists questions_level_check;
alter table public.questions add constraint questions_level_check check (level in ('fundamental', 'medio', 'enem', 'concurso', 'cnh'));
alter table public.profiles drop constraint if exists profiles_study_profile_check;
alter table public.profiles add constraint profiles_study_profile_check check (study_profile in ('enem', 'medio', 'fundamental', 'concurso', 'cnh'));

alter table public.student_controls drop constraint if exists student_controls_blocked_features_check;
alter table public.student_controls add constraint student_controls_blocked_features_check check (blocked_features <@ array[
  'questoes', 'flashcards', 'plano', 'foco', 'anotacoes', 'desempenho', 'resultados', 'redacao', 'aulas', 'materiais', 'turmas', 'duvidas', 'condutores',
  'prof_banco', 'prof_listas', 'prof_turmas', 'prof_pdf', 'prof_pesquisa', 'prof_banco_geral']);

-- ---------------------------------------------------------------------
-- Materiais da Formação de Condutores
-- ---------------------------------------------------------------------
create table if not exists public.driver_materials (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('resumo', 'aula', 'regra_estadual', 'aviso')),
  subject_id   bigint references public.subjects (id) on delete set null,
  uf           text check (uf ~ '^[A-Z]{2}$'),                         -- só para regras de um estado (vazio = nacional)
  title        text not null check (char_length(btrim(title)) between 2 and 160),
  summary      text check (char_length(summary) <= 600),
  body         text not null default '' check (char_length(body) <= 60000),
  video_url    text check (video_url ~ '^https://[^\s<>"]{4,490}$'),
  legal_basis  text check (char_length(legal_basis) <= 300),          -- fundamento legal (CTB, resolução)
  source_url   text check (source_url ~ '^https://[^\s<>"]{4,490}$'), -- link oficial (DETRAN, SENATRAN, CONTRAN)
  reviewed_at  date,                                                  -- última conferência com a legislação
  duration_min smallint check (duration_min between 1 and 600),
  position     integer not null default 0,
  status       text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists driver_materials_order_idx on public.driver_materials (kind, subject_id, position);
comment on table public.driver_materials is 'Resumos, aulas e regras por estado da área Formação de Condutores. Edição: content.manage.';

drop trigger if exists touch_driver_materials on public.driver_materials;
create trigger touch_driver_materials before update on public.driver_materials for each row execute function public.touch_updated_at();
drop trigger if exists set_created_by on public.driver_materials;
create trigger set_created_by before insert on public.driver_materials for each row execute function public.set_created_by();
drop trigger if exists audit_driver_materials on public.driver_materials;
create trigger audit_driver_materials after insert or update or delete on public.driver_materials for each row execute function public.audit_trg();

alter table public.driver_materials enable row level security;
grant select, insert, update, delete on public.driver_materials to authenticated;
drop policy if exists driver_materials_read on public.driver_materials;
create policy driver_materials_read on public.driver_materials for select to authenticated
  using (((select public.is_active()) and status = 'published' and not (select public.feature_blocked('condutores')))
         or (select public.has_permission('content.manage')) or (select public.has_permission('teacher.area')));
drop policy if exists driver_materials_insert on public.driver_materials;
create policy driver_materials_insert on public.driver_materials for insert to authenticated with check ((select public.has_permission('content.manage')));
drop policy if exists driver_materials_update on public.driver_materials;
create policy driver_materials_update on public.driver_materials for update to authenticated
  using ((select public.has_permission('content.manage'))) with check ((select public.has_permission('content.manage')));
drop policy if exists driver_materials_delete on public.driver_materials;
create policy driver_materials_delete on public.driver_materials for delete to authenticated using ((select public.has_permission('content.manage')));

-- Regras da prova teórica (a administração atualiza quando a legislação mudar)
insert into public.app_settings (key, value, description, is_public) values
  ('cnh_regras', '{"questoes":30,"acertos":20,"minutos":60,"alternativas":4,"fonte":"Resolução CONTRAN nº 1.020/2025, arts. 31 a 34","conferido_em":"2026-12-01"}'::jsonb, 'Formação de Condutores: questões, acertos mínimos e tempo do simulado completo, com a fonte legal.', true)
on conflict (key) do nothing;

-- Área, matérias, conteúdos e banca autoral
insert into public.areas (id, name, position) overriding system value values (6, 'Formação de Condutores (CNH)', 6) on conflict (id) do nothing;
insert into public.subjects (id, area_id, name, color, position) overriding system value values
  (40, 6, 'Legislação de Trânsito', '#1d4f9c', 60),
  (41, 6, 'Placas e Sinalização', '#c8102e', 61),
  (42, 6, 'Circulação e Conduta', '#0e7490', 62),
  (43, 6, 'Direção Defensiva', '#15803d', 63),
  (44, 6, 'Primeiros Socorros', '#b91c1c', 64),
  (45, 6, 'Meio Ambiente e Cidadania', '#4d7c0f', 65),
  (46, 6, 'Mecânica Básica', '#57534e', 66),
  (47, 6, 'Infrações e Penalidades', '#a16207', 67),
  (48, 6, 'Situações Práticas', '#7c3aed', 68)
on conflict (id) do nothing;
insert into public.topics (id, subject_id, parent_id, name) overriding system value values
  (900, 40, null, 'Sistema Nacional de Trânsito e o CTB'),
  (901, 40, null, 'Habilitação e documentos do condutor'),
  (902, 40, null, 'Veículos: registro, licenciamento e equipamentos'),
  (903, 40, null, 'Crimes de trânsito'),
  (904, 41, null, 'Tipos e cores das placas'),
  (905, 41, null, 'Sinalização horizontal, semáforos e gestos'),
  (906, 41, null, 'Placas na prática'),
  (907, 42, null, 'Preferência de passagem'),
  (908, 42, null, 'Ultrapassagem e mudança de faixa'),
  (909, 42, null, 'Velocidade'),
  (910, 42, null, 'Parada e estacionamento'),
  (911, 42, null, 'Luzes e uso do veículo'),
  (912, 43, null, 'Conceitos e elementos'),
  (913, 43, null, 'Distância de seguimento e frenagem'),
  (914, 43, null, 'Condições adversas e situações de risco'),
  (915, 43, null, 'Pedestres, ciclistas e motociclistas'),
  (916, 44, null, 'Sinalização do local e pedido de socorro'),
  (917, 44, null, 'Atendimento às vítimas'),
  (918, 45, null, 'Poluição e manutenção'),
  (919, 45, null, 'Convívio social no trânsito'),
  (920, 46, null, 'Motor e sistemas do veículo'),
  (921, 46, null, 'Painel, pneus e manutenção preventiva'),
  (922, 47, null, 'Pontuação e valores das multas'),
  (923, 47, null, 'Penalidades e medidas administrativas'),
  (924, 48, null, 'Cenários do dia a dia'),
  (925, 41, null, 'Placas de regulamentação'),
  (926, 41, null, 'Placas de advertência'),
  (927, 41, null, 'Placas de indicação, serviços e obras'),
  (928, 47, null, 'Natureza das infrações')
on conflict (id) do nothing;
insert into public.exam_boards (id, name, kind) overriding system value values (90, 'Educa Mais · Formação de Condutores', 'autoral') on conflict (id) do nothing;

-- Resumos, aulas e informações gerais (a administração edita pelo painel)
insert into public.driver_materials (id, kind, subject_id, uf, title, summary, body, video_url, legal_basis, source_url, reviewed_at, duration_min, position, status, updated_at) values
  ('e4000000-0000-4000-c000-000000000001', 'regra_estadual', null, null, 'Como é a prova teórica (regra nacional)', 'Regras nacionais do exame teórico. Datas, agendamento, taxas e locais de prova são definidos pelo DETRAN de cada estado.', '## O que diz a regra nacional
- A prova tem **30 questões** de múltipla escolha, com **4 alternativas** e apenas uma correta.
- Para ser aprovado é preciso acertar **pelo menos 20 questões**.
- A duração é de **no mínimo 1 hora**. Para candidatos com dislexia, TDAH ou TEA, o tempo é obrigatoriamente dobrado.
- As questões saem do **Banco Nacional de Questões**, organizado pela SENATRAN, que deve ficar disponível à sociedade nos canais oficiais do governo federal.
- Quem for reprovado pode fazer novas provas, **sem limite de tentativas**; a segunda tentativa pode ser feita sem taxa adicional.

## Requisitos do candidato
- Ser penalmente imputável (18 anos), saber ler e escrever, ter documento de identidade e CPF.
- Fazer a coleta biométrica no DETRAN e os exames médico e psicológico.

## O que muda de estado para estado
Cada DETRAN define o agendamento, as taxas, os locais e o formato (presencial, eletrônico, remoto). Procure sempre o **site oficial do DETRAN do seu estado** (endereço terminado em **.gov.br**) e o aplicativo oficial do governo federal antes de marcar a prova.

## Sobre as questões da Educa Mais
As questões desta área são **autorais**: foram escritas pela Educa Mais para treino, com base na legislação. Elas **não são questões oficiais** do DETRAN nem do Banco Nacional de Questões. Questões de provas anteriores só aparecem com o selo de origem quando a origem for comprovada.', null, 'Resolução CONTRAN nº 1.020/2025, arts. 17, 31 a 34', null, '2026-12-01', null, 0, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000002', 'resumo', 40, null, 'Resumo: Legislação de trânsito', 'CTB, órgãos do Sistema Nacional de Trânsito, habilitação, categorias e documentos.', '## Base
- O **Código de Trânsito Brasileiro (CTB)** é a Lei nº 9.503/1997.
- **CONTRAN**: órgão máximo normativo; edita as resoluções. **DETRAN**: órgão executivo do estado; faz exames e expede a CNH. **JARI**: julga recursos de multas. **PRF**: fiscaliza rodovias federais.

## Habilitação
- Requisitos: 18 anos (penalmente imputável), saber ler e escrever, identidade e CPF.
- Etapas: inscrição e biometria, exames médico e psicológico, curso teórico, **prova teórica**, aulas práticas e **prova prática**.
- Aprovado recebe a **Permissão para Dirigir (PPD)**, válida por **1 ano**. A CNH definitiva só vem se, nesse ano, não houver infração **grave** ou **gravíssima**, nem reincidência em **média**.

## Categorias
- **ACC**: ciclomotor. **A**: motos, motonetas, triciclos. **B**: carros até 3.500 kg e até 8 lugares além do motorista.
- **C**: carga acima de 3.500 kg. **D**: passageiros, mais de 8 lugares. **E**: combinações com unidade acoplada (reboque, semirreboque, articulado).

## Documentos
- Porte obrigatório do documento de habilitação e do **CRLV** (podem ser digitais).
- CNH vencida há **mais de 30 dias**: infração gravíssima.', null, 'Lei nº 9.503/1997 (CTB), arts. 1º a 25, 140 a 160', null, '2026-12-01', null, 1, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000003', 'resumo', 41, null, 'Resumo: Placas e sinalização', 'Formas e cores das placas, sinalização horizontal, semáforo, apito e gestos do agente.', '## Placas verticais
- **Regulamentação**: círculo com borda vermelha. Obriga, proíbe ou limita. Exceções: **PARE** (octógono) e **Dê a preferência** (triângulo invertido).
- **Advertência**: losango amarelo. Avisa sobre perigo à frente.
- **Indicação**: verde (direção e distância), azul (serviços auxiliares), marrom (turismo).
- **Obras**: laranja (temporária).

## Sinalização horizontal
- **Amarelo** separa sentidos opostos. **Branco** separa faixas do mesmo sentido.
- Linha **contínua**: proibido ultrapassar ou transpor. Linha **seccionada**: permitido, com segurança.
- Linha dupla mista: vale a linha do seu lado.

## Semáforo
- Verde: siga. Amarelo: pare, salvo se for perigoso parar. Vermelho: pare. Amarelo piscando: atenção, valem as regras de preferência.

## Agente de trânsito
- Ordem de prevalência: **agente > semáforo > demais sinais**.
- Apito: **1 silvo breve** = siga; **2 silvos breves** = pare; **1 silvo longo** = diminua a marcha.
- Braço levantado na vertical: parada para todos.', null, 'CTB, Anexo II; Manual Brasileiro de Sinalização de Trânsito (CONTRAN)', null, '2026-12-01', null, 2, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000004', 'resumo', 42, null, 'Resumo: Circulação e conduta', 'Preferência, ultrapassagem, velocidades, parada e estacionamento, luzes e buzina.', '## Preferência (cruzamento sem sinalização)
1. Quem está na **rodovia**.
2. Quem já circula na **rotatória**.
3. Nos demais casos, quem vem pela **direita**.
- Pedestre na faixa sem semáforo e veículos de socorro com sirene e luz têm prioridade.

## Ultrapassagem
- Pela **esquerda**. Pela direita só se o da frente indicar que vai entrar à esquerda.
- Proibida em curvas e aclives sem visibilidade, pontes, viadutos, passagens de nível e faixas de pedestres.
- Ao passar por bicicleta: **1,50 m** de distância lateral.

## Velocidades (sem placa)
- Urbanas: trânsito rápido **80**, arterial **60**, coletora **40**, local **30** km/h.
- Rodovia pista dupla: **110** (carros e motos) e 90 (demais). Pista simples: **100** e 90. Estrada: **60**.
- Mínima: metade da máxima.

## Luzes e buzina
- Luz baixa à noite, em túneis, sob chuva, neblina e em rodovia de pista simples fora da cidade (se o carro não tiver luz diurna).
- Farol alto só em via sem iluminação e sem veículo à frente ou vindo.
- Buzina: toque breve para evitar acidente; proibida das 22 h às 6 h.', null, 'Lei nº 9.503/1997 (CTB), arts. 26 a 67', null, '2026-12-01', null, 3, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000005', 'resumo', 43, null, 'Resumo: Direção defensiva', 'Elementos, condições adversas, distância de seguimento e cuidados com os vulneráveis.', '## Elementos
**Conhecimento, atenção, previsão, decisão e habilidade.**
- Previsão **mediata**: antes de sair (manutenção, rota). **Imediata**: durante a direção.

## Condições adversas
Luz, tempo (clima), via, trânsito, veículo e condutor (sono, álcool, emoções).

## Distância e frenagem
- Regra dos **2 segundos** (aumente com chuva).
- Distância de parada = distância de **reação** + distância de **frenagem**.

## Situações de risco
- **Aquaplanagem**: volante firme, tire o pé do acelerador, não frear bruscamente.
- **Neblina**: luz baixa, menos velocidade, mais distância. Nada de farol alto.
- **Ofuscamento**: olhe para a borda direita da pista.
- **Descida longa**: marcha reduzida, freio-motor; nunca em ponto morto.

## Vulneráveis
Os maiores cuidam dos menores, os motorizados dos não motorizados e **todos cuidam dos pedestres**.', null, 'Conteúdo programático do CONTRAN; CTB, art. 29', null, '2026-12-01', null, 4, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000006', 'resumo', 44, null, 'Resumo: Primeiros socorros', 'Sequência de ação, telefones de emergência e o que fazer (e não fazer) com a vítima.', '## Sequência
1. **Mantenha a calma** e garanta a sua segurança.
2. **Sinalize** o local: pisca-alerta e triângulo bem atrás do veículo.
3. **Peça socorro**: **192** (SAMU), **193** (Bombeiros), **191** (PRF, rodovias federais).
4. Informe local, tipo de ocorrência, número e estado das vítimas.

## Com a vítima
- **Não remova** a vítima, salvo risco de incêndio, explosão ou atropelamento.
- **Não retire o capacete** do motociclista.
- Sangramento: **compressão direta** com pano limpo.
- Queimadura leve: **água corrente**. Nada de pasta de dente ou manteiga.
- Suspeita de fratura: não mexa no membro.
- Não dê água, comida ou remédio. Mantenha a vítima aquecida e calma.

## Dever legal
Deixar de prestar socorro, podendo fazê-lo, é infração gravíssima e crime. Se não puder ajudar diretamente, chame o socorro.', null, 'Conteúdo programático do CONTRAN; CTB, arts. 46, 176 e 304', null, '2026-12-01', null, 5, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000007', 'resumo', 45, null, 'Resumo: Meio ambiente e cidadania', 'Poluentes, manutenção, ruído e convivência respeitosa no trânsito.', '## Poluição
- **Monóxido de carbono (CO)**: tóxico, sem cor e sem cheiro. Nunca deixe o motor ligado em garagem fechada.
- **Catalisador** transforma gases poluentes em gases menos nocivos.
- **PROCONVE** limita as emissões dos veículos novos.
- Manutenção em dia (motor regulado, filtros) polui menos e gasta menos.
- Óleo usado vai para a coleta, nunca para o esgoto.

## Ruído
Escapamento em bom estado e buzina só quando necessário.

## Cidadania
- Respeite pedestres, ciclistas, idosos, crianças e pessoas com deficiência.
- Não revide provocações.
- Jogar lixo pela janela e molhar pedestres com água da pista são infrações médias.
- Vagas especiais só com credencial (infração gravíssima).', null, 'Conteúdo programático do CONTRAN; CTB, arts. 171, 172 e 229', null, '2026-12-01', null, 6, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000008', 'resumo', 46, null, 'Resumo: Mecânica básica', 'Sistemas do veículo, luzes do painel, pneus e manutenção preventiva.', '## Sistemas
- **Motor de 4 tempos**: admissão, compressão, combustão, escape.
- **Arrefecimento**: radiador e líquido; mantém a temperatura.
- **Lubrificação**: óleo; reduz atrito e desgaste.
- **Elétrico**: bateria (partida) e **alternador** (gera energia e recarrega).
- **Transmissão**: embreagem e câmbio. **Suspensão**: estabilidade. **Freios**: ABS evita o travamento.

## Painel
- Luz **vermelha** (óleo, temperatura, freio): pare em local seguro.
- Motor quente: **não abra** o radiador.

## Pneus
- Sulco mínimo de **1,6 mm** (indicador TWI).
- Calibre com o pneu frio. Rodízio iguala o desgaste. Volante vibrando: balanceamento. Carro puxando: alinhamento.

## Antes de sair
O condutor deve verificar os equipamentos obrigatórios e se há combustível suficiente (CTB, art. 27).', null, 'Conteúdo programático do CONTRAN; CTB, arts. 27 e 230', null, '2026-12-01', null, 7, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000009', 'resumo', 47, null, 'Resumo: Infrações, penalidades e pontuação', 'Natureza das infrações, pontos, valores, suspensão e cassação.', '## Natureza, pontos e valores
| Natureza | Pontos | Multa |
|---|---|---|
| Leve | 3 | R$ 88,38 |
| Média | 4 | R$ 130,16 |
| Grave | 5 | R$ 195,23 |
| Gravíssima | 7 | R$ 293,47 |
Algumas gravíssimas têm multa multiplicada (×2, ×3, ×5 ou ×10).

## Suspensão por pontos (em 12 meses)
- **20 pontos** com 2 ou mais gravíssimas.
- **30 pontos** com 1 gravíssima.
- **40 pontos** sem gravíssimas.
- Prazo: 6 meses a 1 ano (reincidência: 8 meses a 2 anos). Para voltar: **curso de reciclagem**.

## Penalidades × medidas administrativas
- **Penalidades**: advertência por escrito, multa, suspensão, cassação, frequência obrigatória em curso de reciclagem.
- **Medidas administrativas**: retenção e remoção do veículo, recolhimento do documento, entre outras.

## Cassação
Ocorre, por exemplo, ao dirigir com o direito de dirigir suspenso. Depois de 2 anos, pode-se pedir nova habilitação.', null, 'Lei nº 9.503/1997 (CTB), arts. 256 a 268', null, '2026-12-01', null, 8, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000a', 'resumo', 48, null, 'Resumo: Situações práticas', 'Como pensar nas questões de situação: segurança primeiro, depois a regra.', '## Como responder questões de situação
1. Procure a alternativa que **protege a vida** (a sua e a dos outros).
2. Depois, confira se ela **obedece ao CTB**.
3. Desconfie de alternativas com "acelerar", "buzinar para apressar", "passar rápido" ou "parar na pista".

## Situações clássicas
- Pedestre terminando a travessia com o sinal verde: **espere**.
- Ambulância atrás: vá para a direita e pare se necessário, **sem avançar o vermelho**.
- Pneu furado: pisca-alerta, saia do fluxo e use o triângulo.
- Bebeu: **não dirija**.
- Semáforo apagado: valem as regras de preferência.', null, 'CTB e direção defensiva', null, '2026-12-01', null, 9, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000b', 'aula', 40, null, 'Aula 1: O caminho até a CNH', 'Passo a passo do processo de habilitação e o que é a Permissão para Dirigir.', '## Objetivo da aula
Entender cada etapa para tirar a primeira habilitação e as regras do primeiro ano.

## 1. Quem pode tirar
Ter 18 anos, saber ler e escrever, ter documento de identidade e CPF.

## 2. As etapas
1. **Inscrição** no DETRAN e coleta da biometria (foto, assinatura e digitais).
2. **Exames médico e psicológico**.
3. **Curso teórico**: pela Resolução CONTRAN nº 1.020/2025 ele pode ser feito em autoescola (presencial ou a distância), pelo curso a distância do governo federal e por outras entidades autorizadas. Não há carga horária mínima pré-definida.
4. **Prova teórica**: 30 questões, mínimo de 20 acertos.
5. **Licença de Aprendizagem** e **aulas práticas** com instrutor (mínimo de 2 horas pela regra nacional).
6. **Prova prática** de direção.

## 3. O primeiro ano
Você recebe a **Permissão para Dirigir**, válida por um ano. Para receber a CNH definitiva, não pode cometer infração grave ou gravíssima, nem repetir infração média.

## Para fixar
Faça as questões de "Habilitação e documentos do condutor" e crie os flashcards de legislação.', null, 'CTB, arts. 140 a 148; Resolução CONTRAN nº 1.020/2025', null, '2026-12-01', 12, 1, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000c', 'aula', 41, null, 'Aula 2: Lendo as placas pela forma e pela cor', 'Como reconhecer o tipo de placa antes mesmo de ler o símbolo.', '## Objetivo da aula
Reconhecer rapidamente o tipo de placa e o que ela exige de você.

## 1. Forma e cor dizem muito
- **Círculo com borda vermelha**: regra. Desobedecer é infração.
- **Tarja vermelha diagonal**: proibição. Sem tarja: obrigação.
- **Losango amarelo**: aviso de perigo.
- **Octógono vermelho (PARE)** e **triângulo invertido (Dê a preferência)**: formas exclusivas.

## 2. Pense na ação
Para cada placa, pergunte: "o que eu faço agora?". Exemplo: PARE = parada total, mesmo sem carros vindo.

## 3. Pegadinhas comuns
- "Proibido estacionar" (E cortado) **permite parar** para embarque e desembarque. "Proibido parar e estacionar" tem um **X**.
- A placa de velocidade indica a **máxima** a partir dela.

## Para fixar
Abra a aba **Placas**, estude por categoria e gere os flashcards de placas.', null, 'CTB, Anexo II; Manual Brasileiro de Sinalização de Trânsito', null, '2026-12-01', 15, 2, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000d', 'aula', 42, null, 'Aula 3: Quem passa primeiro?', 'Preferência em cruzamentos, rotatórias, veículos de socorro e pedestres.', '## Objetivo da aula
Resolver qualquer cruzamento sem sinalização com uma sequência simples.

## A sequência
1. Tem sinalização ou agente? **Obedeça** (agente > semáforo > placas).
2. Sem sinalização: quem vem da **rodovia** tem preferência.
3. Rotatória: quem **já está nela**.
4. Demais casos: quem vem pela **direita**.

## Sempre têm prioridade
- Pedestres na faixa sem semáforo e quem já iniciou a travessia.
- Ambulância, bombeiros e polícia com sirene e luz vermelha ligadas.

## Exemplo
Você chega a um cruzamento sem placa; um carro vem pela sua direita. Ele passa primeiro.

## Para fixar
Faça as questões de "Preferência de passagem" e de "Situações práticas".', null, 'CTB, art. 29', null, '2026-12-01', 12, 3, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000e', 'aula', 42, null, 'Aula 4: Velocidades e ultrapassagem', 'Limites de velocidade sem placa, velocidade mínima e regras de ultrapassagem.', '## Velocidade sem placa
Memorize em pares: **80-60-40-30** na cidade (trânsito rápido, arterial, coletora, local) e **110 / 100 / 60** fora dela (pista dupla, pista simples, estrada) para carros e motos.

## Velocidade mínima
Metade da máxima. Muito devagar também atrapalha e é infração média.

## Excesso de velocidade
- Até 20% acima: média. De 20% a 50%: grave. Mais de 50%: gravíssima, multa ×3 e suspensão.

## Ultrapassagem segura
1. Verifique se ninguém atrás já começou a ultrapassar você.
2. Sinalize com a seta e confira a faixa contrária livre.
3. Ultrapasse pela **esquerda**, com distância lateral segura (1,50 m de bicicletas).
4. Volte para a direita sinalizando, sem fechar o veículo ultrapassado.', null, 'CTB, arts. 29, 32, 61, 62 e 218', null, '2026-12-01', 14, 4, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-00000000000f', 'aula', 43, null, 'Aula 5: Dirigir prevendo o perigo', 'Os cinco elementos da direção defensiva aplicados a situações reais.', '## Objetivo da aula
Aprender a agir antes do perigo, e não depois.

## Os cinco elementos
- **Conhecimento**: saber as regras e o próprio veículo.
- **Atenção**: olhos na via, espelhos a cada poucos segundos, sem celular.
- **Previsão**: imaginar o que pode dar errado (porta abrindo, criança correndo, carro saindo da garagem).
- **Decisão**: escolher a ação mais segura a tempo.
- **Habilidade**: executar a manobra com controle.

## Condições adversas
Luz, clima, via, trânsito, veículo e condutor. Quando uma delas piora, a resposta quase sempre é **reduzir e aumentar a distância**.

## Regra dos 2 segundos
Escolha um ponto fixo. Quando o carro da frente passar por ele, conte "mil e um, mil e dois". Chegou antes? Afaste-se.', null, 'Conteúdo programático do CONTRAN', null, '2026-12-01', 15, 5, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000010', 'aula', 44, null, 'Aula 6: O que fazer num sinistro com vítima', 'Sequência segura de atendimento até o socorro especializado chegar.', '## Objetivo da aula
Saber agir sem colocar a si mesmo e a vítima em mais perigo.

## Passo a passo
1. **Pare em local seguro**, ligue o pisca-alerta.
2. **Sinalize** bem antes do local (triângulo e, se possível, outros recursos).
3. **Ligue 192 ou 193** com as informações principais.
4. **Avalie** a vítima sem movê-la: está consciente? respira?
5. **Controle sangramentos** com compressão direta.
6. **Acalme e aqueça** a vítima até o socorro chegar.

## Nunca faça
Remover a vítima sem risco iminente, retirar capacete de motociclista, dar água ou comida, tentar colocar osso no lugar.', null, 'Conteúdo programático do CONTRAN; CTB, arts. 46, 176 e 304', null, '2026-12-01', 12, 6, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000011', 'aula', 46, null, 'Aula 7: Conhecendo o seu veículo', 'Sistemas principais, luzes de alerta do painel e checklist antes de sair.', '## Objetivo da aula
Entender o básico para identificar problemas e manter o veículo seguro.

## Checklist antes de sair
- Pneus calibrados e sem desgaste além do TWI (1,6 mm).
- Nível de óleo e de líquido de arrefecimento.
- Luzes, setas e freio funcionando.
- Combustível suficiente.

## Painel
- **Vermelho**: problema sério, pare com segurança (óleo, temperatura, freio, bateria).
- **Amarelo**: atenção, leve à oficina.

## Sinais de problema
Volante vibrando (balanceamento), carro puxando (alinhamento), pedal de freio baixo (fluido ou ar no sistema), barulho no escapamento (vazamento).', null, 'Conteúdo programático do CONTRAN; CTB, art. 27', null, '2026-12-01', 12, 7, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000012', 'aula', 47, null, 'Aula 8: Pontos, multas e suspensão', 'Como os pontos se somam e quando o direito de dirigir é suspenso.', '## Objetivo da aula
Calcular a pontuação e saber quando ocorre a suspensão.

## Pontos
Leve 3, média 4, grave 5, gravíssima 7.

## Limite em 12 meses
- 2 ou mais gravíssimas: **20 pontos**.
- 1 gravíssima: **30 pontos**.
- Nenhuma gravíssima: **40 pontos**.

## Exemplo
Em 12 meses, Ana fez 1 gravíssima (7) e 6 graves (30): total 37 pontos. Como tem 1 gravíssima, o limite é 30: **ela atingiu a suspensão**.

## Atenção
Algumas infrações suspendem o direito de dirigir sozinhas, sem depender de pontos (ex.: dirigir sob efeito de álcool, recusar o bafômetro, racha, moto sem capacete).', null, 'CTB, arts. 256 a 268 (Lei nº 14.071/2020)', null, '2026-12-01', 12, 8, 'published', '2026-11-28T00:00:00.000Z'),
  ('e4000000-0000-4000-c000-000000000013', 'aula', 45, null, 'Aula 9: Trânsito, meio ambiente e convivência', 'Como o seu jeito de dirigir afeta o ar, o ruído e as pessoas.', '## Objetivo da aula
Relacionar direção, manutenção e respeito ao meio ambiente e às pessoas.

## Dirigir poluindo menos
- Acelere de forma suave e evite deixar o motor ligado parado.
- Faça a manutenção em dia e não retire o catalisador.
- Pneus calibrados reduzem o consumo.

## Convivência
O trânsito é um espaço público. Gentileza, paciência e atenção com os mais vulneráveis evitam conflitos e sinistros.', null, 'Conteúdo programático do CONTRAN', null, '2026-12-01', 10, 9, 'published', '2026-11-28T00:00:00.000Z')
on conflict (id) do nothing;
