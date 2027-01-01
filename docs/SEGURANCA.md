# Segurança

Resumo honesto do que protege os dados do Educa Mais, e do que **não** é possível garantir num site.

## Onde a segurança realmente acontece
O site (HTML/JavaScript) é público e qualquer pessoa pode ler o código. Por isso **nenhuma regra de acesso depende do site**. Tudo é conferido no servidor (`servidor/`, veja [SERVIDOR.md](SERVIDOR.md)):

| Proteção | Como |
|---|---|
| Senhas | A senha digitada não sai do aparelho: vai para o servidor só um código calculado a partir dela (PBKDF2, 600 mil voltas), e o servidor guarda um resumo desse código com sal. Mínimo de 8 caracteres com letras e números. |
| Chaves | O site não tem chave nenhuma. O único segredo (`SEGREDO`, que assina as sessões) fica no Cloudflare. |
| Acesso aos dados | Toda tabela tem a sua regra em `servidor/tabelas.js`: cada aluno só lê e altera as próprias linhas, e só as colunas permitidas (ex.: o aluno não consegue mudar o próprio papel nem a situação da conta). Tabela sem regra não existe para quem está de fora. |
| Administração | Funções do servidor que conferem a permissão antes de agir e gravam **auditoria**. O primeiro admin só pode ser criado direto no banco, no painel do Cloudflare. |
| Contas bloqueadas | Perdem acesso a todos os dados na hora e as sessões são encerradas. |
| Professores | Banco de questões de cada professor é privado: outro professor e os alunos não leem; o aluno só vê questões que estão numa lista enviada à turma dele. O professor não se aprova sozinho, não publica no banco geral sem o Ryan e só vê resultados de quem aceitou compartilhar. Imagens em pasta própria. Tudo conferido no banco e testado ([SISTEMA_PROFESSORES.md](SISTEMA_PROFESSORES.md)). |
| Correção das questões | O gabarito vai para o aparelho para a correção funcionar offline, mas o resultado que fica no histórico e nas estatísticas é recalculado pelo servidor (gatilho `grade_answer`): ninguém consegue gravar um acerto falso. |
| Injeção de SQL | O texto do usuário entra nas consultas sempre como parâmetro. Nomes de tabela e coluna só são aceitos se estiverem na lista do servidor. |
| XSS (código malicioso em textos) | Todo texto do usuário passa por escape automático (`html\`...\``) e a política **CSP** proíbe scripts que não sejam do próprio site. Testado no navegador com `<script>` e `<img onerror>`. |
| CSRF | O login não usa cookies: o token vai no cabeçalho `Authorization`, então outro site não consegue agir em nome do aluno. `form-action 'self'` na CSP. |
| Força bruta | O servidor bloqueia um e-mail por até 15 minutos após 10 senhas erradas e limita tentativas por IP. O app ainda trava o formulário no aparelho após 5 erros. |
| Abuso / spam | Limites no servidor por usuário: 1.500 respostas/h, 30 comentários/h, 3.000 flashcards/h, 600 anotações/h, 5.000 revisões/h, 60 materiais/h. |
| Validação | Tamanhos, formatos e valores permitidos são verificados por `check` no banco (ex.: cores só `#RRGGBB`, dificuldade 1 a 5, enunciado até 8.000 caracteres), além do formulário. |
| HTTPS | O Cloudflare e o GitHub Pages só funcionam por HTTPS. |
| Cache offline | O service worker guarda **só os arquivos do app**. Respostas do servidor (dados, sessões) nunca são guardadas em cache. Ao sair da conta, o banco local daquela conta é apagado do aparelho (se houver algo não enviado, o app avisa antes). |
| Dependências | Só uma biblioteca no site (supabase-js, versão fixa em `vendor/`). O Dependabot avisa sobre atualizações e falhas de segurança. |
| Menores de 18 | O cadastro pede idade e, para menores, nome e contato do responsável. O servidor recusa cadastro sem isso. A Comunidade (conversa com outras pessoas) começa desligada para eles ([COMUNIDADE.md](COMUNIDADE.md)). |
| LGPD | Aviso em `privacidade.html`, aceito no cadastro (a data do aviso fica na conta; ao mudar o texto, mude também `AVISO` em `servidor/contas.js`). Em **Conta**, o aluno baixa todos os seus dados, apaga o histórico ou exclui a conta (apaga tudo em cascata). |

## Proteção de conteúdo: limites honestos
- **Materiais** (PDFs etc.) ficam num local privado. Só alunos com conta ativa conseguem abrir, por um link que **vale 60 segundos**, e cada acesso é registrado. Abrir muitos materiais em pouco tempo gera um evento de segurança para o admin.
- **Não existe forma técnica de impedir** que alguém que pode ver um conteúdo o copie (print da tela, foto com o celular, salvar o PDF aberto). Nenhum site consegue isso. O que fazemos é: exigir conta, limitar a quantidade, registrar quem acessou e permitir bloquear a conta.
- As **questões publicadas** precisam chegar ao aparelho para funcionar offline, então quem tem acesso ao app pode, com conhecimento técnico, extrair o texto delas.

## O que depende de configuração (fora do código)
- O e-mail do cadastro não é verificado: mantenha a liberação manual das contas novas ligada.

## Se algo der errado
1. **`SEGREDO` vazou**: troque a variável no projeto Pages, no Cloudflare. Todas as sessões caem e cada um entra de novo. Chave do LiveKit: revogue lá e cole a nova no painel.
2. **Conta suspeita**: Administração > Usuários > Bloquear (derruba as sessões). Veja a aba Auditoria.
3. **Senha do Ryan comprometida**: troque em Conta e use Sessões > Encerrar as outras. Se não conseguir entrar, use o link pessoal descrito em [SERVIDOR.md](SERVIDOR.md).
4. **Dados corrompidos**: o D1 guarda 7 dias de histórico (Time Travel). Veja "Voltar atrás" em [SERVIDOR.md](SERVIDOR.md).
