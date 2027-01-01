# Servidor do Educa Mais (Cloudflare)

O site e o servidor ficam no mesmo endereço. As páginas são arquivos estáticos; só `/auth/v1`, `/rest/v1` e `/storage/v1` passam pelo servidor.

| Parte | Onde fica |
|---|---|
| Código | `servidor/` (`index.js` é a entrada) |
| Banco | D1 `educa-mais` (`servidor/esquema.sql` e `servidor/semente.sql`) |
| Arquivos enviados | Workers KV `educa-mais-arquivos` |
| Segredo das sessões | variável secreta `SEGREDO` do projeto Pages; foi sorteada dentro do Cloudflare e não está escrita em lugar nenhum |

O navegador continua usando a biblioteca `vendor/supabase.js`, porque o servidor responde no mesmo formato. Nada é enviado ao Supabase.

## Regras de acesso
Toda regra é conferida no servidor: `tabelas.js` diz quem lê e grava em cada tabela, `contexto.js` monta quem está pedindo e `funcoes.js` tem as ações da administração. Tabela que não está em `tabelas.js` não existe para quem está de fora.

## Senhas
- O aparelho calcula um código a partir da senha (`js/core/senha.js`, PBKDF2 com 600 mil voltas). O servidor recebe só o código e guarda um resumo dele com sal.
- Depois de 10 erros em 15 minutos no mesmo e-mail, a entrada fica bloqueada até o fim do período.
- Não há envio de e-mail. Quem esquece a senha usa **Esqueci a senha**; o pedido aparece em **Administração > Usuários**, e a administração entrega uma senha provisória, que a pessoa é obrigada a trocar ao entrar. Antes de entregar, confirme que é a própria pessoa.
- O e-mail do cadastro não é verificado. A proteção é a liberação manual das contas novas.

## Primeira conta de administração
A pessoa cria a conta pelo site. Depois, no banco D1:
```sql
UPDATE profiles SET role = 'admin', status = 'active' WHERE id = (SELECT id FROM usuarios WHERE email = 'EMAIL');
DELETE FROM student_controls WHERE user_id = (SELECT id FROM usuarios WHERE email = 'EMAIL');
```

## Link pessoal para criar a senha
Quando a administração não consegue entrar, crie um link de uso único: sorteie um código, grave em `guardados` a chave `convite:` + SHA-256 do código (base64url), com o id da pessoa em `valor` e a validade em `em`, e entregue `https://ENDERECO/criar-senha#CODIGO` só a ela. O link só troca a senha uma vez, e a senha não passa por mais ninguém.

## Contas que vieram do Supabase (temporário)
As contas antigas chegam de dois jeitos, sempre com o mesmo id, papel, liberações e estudos:
- **Sozinhas:** quem já estava dentro do site antigo entra sem digitar nada (`js/core/antiga.js`).
- **Com a senha de antes:** o aparelho confirma a senha no Supabase, e a conta é completada aqui.

Quem ainda não entrou aparece na lista com a senha `aguardando.entrada`, que não confere com nada. Quando a administração entra, vêm também os e-mails dos alunos e os vídeos das aulas, em pedaços de 8 MB. Cada cópia fica no KV em `migracao/<id>/<parte>-<data>`, e o andamento, na tabela `guardados`.

O Supabase precisa continuar ativo até todos entrarem. Depois disso, apague `servidor/migracao.js`, `js/core/antiga.js`, `js/core/antiga-chave.js`, os trechos marcados com TEMPORÁRIO, `antigo` no `config.js`, o endereço do Supabase na política de segurança do `index.html` e as cópias no KV.

## Voltar atrás
1. **Site:** no Cloudflare, em Pages > `educa-mais` > Deployments, escolha a publicação anterior e use "Rollback". No GitHub, reverta o PR #30.
2. **Banco:** o D1 guarda 7 dias de histórico no plano grátis (Time Travel).
3. O Supabase não foi alterado: a versão antiga volta a funcionar com os dados que tinha. O que for feito no servidor novo depois da troca não volta sozinho para lá.

## Limites do plano grátis
| Limite por dia | Quanto |
|---|---|
| Pedidos ao servidor | 100 mil |
| Linhas gravadas | 100 mil (cada índice conta) |
| Linhas lidas | 5 milhões |

O banco vai até 500 MB, os arquivos somam até 1 GB e cada um tem no máximo 24 MB. Vídeos maiores entram por link do YouTube ou do Vimeo. Ao passar de um limite diário, o servidor para de responder até a virada do dia (21h de Brasília); o app continua funcionando no aparelho e envia tudo depois.

Ao mexer no banco, confira com `EXPLAIN QUERY PLAN` se consultas frequentes usam índice: percorrer a tabela de questões inteira gasta 23 mil leituras por pedido.

## Instalar em um banco vazio
1. Aplique `servidor/esquema.sql` e `servidor/semente.sql`.
2. `node scripts/gerar-banco-d1.mjs` cria os arquivos das questões em `dist-banco/`. Todas somam cerca de 93 mil gravações, quase a cota de um dia.
3. No projeto Pages, ligue `DB` (D1), `ARQUIVOS` (KV) e `SEGREDO` (32 caracteres ou mais).

Para testar no computador: `npm run servir` ou `node scripts/servidor.mjs` sobe o site e o servidor com um banco na memória.
