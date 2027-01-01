# Manutenção

## Rotina sugerida
| Quando | O quê |
|---|---|
| Toda semana | Olhar os alunos **aguardando liberação** e as **Dúvidas dos alunos** no painel. Olhar a aba **Auditoria** e os eventos de segurança no painel. |
| Todo mês | Aceitar os pedidos do **Dependabot** que passarem nos testes. Ver uso do plano grátis no Cloudflare (pedidos, linhas gravadas, banco). |

## Adicionar questões
- **Pelo painel** (mais fácil): Administração > Questões > Nova questão. Salve como rascunho, revise, e mude para Publicada.
- **Em lote** (para quem programa): edite `conteudo/questoes-iniciais.json` e `conteudo/catalogo.json`, rode `npm run conteudo` e `npm run build`, e crie uma migração nova com o SQL gerado.

- **Formação de Condutores (CNH)**: pelo painel em Administração > Formação de Condutores, ou em lote em `scripts/condutores/` com `node scripts/gerar-condutores.mjs`. Ver [FORMACAO_CONDUTORES.md](FORMACAO_CONDUTORES.md), inclusive a revisão quando a lei de trânsito mudar.

Use só questões próprias ou com licença de uso. Questões do ENEM/INEP são públicas, mas cite a fonte no campo "Fonte".

## Mudar o app
1. Edite os arquivos em `js/`, `css/` ou `index.html`.
2. Rode `npm run build` (atualiza a versão do `sw.js`; sem isso os aparelhos continuam com a versão antiga guardada).
3. Rode `npm test` e `npm run test:tudo`.
4. Envie para o GitHub. O workflow **Testes** roda tudo de novo automaticamente.

## Mudar o banco
Mude `servidor/esquema.sql` (banco novo) e crie `servidor/mudancas/<data>_<nome>.sql` (banco que já está no ar). Rode `npm run test:banco`, aplique o arquivo novo no D1 `educa-mais` e só depois publique o site.

## Problemas comuns
| Sintoma | Causa provável |
|---|---|
| Aluno esqueceu a senha | Não há envio de e-mail: o pedido aparece em Administração > Usuários |
| Site abre em "modo local" | `config.js` vazio ou com URL errada |
| Aparelho não mostra a versão nova | Faltou `npm run build`, ou o aluno ainda não tocou em "Atualizar agora" |
| "Limite de uso atingido" | Proteção contra abuso: espere alguns minutos (a janela é de 1 hora) |
