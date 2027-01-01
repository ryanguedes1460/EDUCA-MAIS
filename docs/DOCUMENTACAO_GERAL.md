# Educa Mais: documentação geral

Atualizado em 01/01/2027.

## Situação
O site oficial é https://educa-mais.pages.dev, com servidor próprio no Cloudflare ([SERVIDOR.md](SERVIDOR.md)). A branch `main` tem a versão publicada; cada versão está descrita em [HISTORICO_DE_ALTERACOES.md](HISTORICO_DE_ALTERACOES.md). Nenhuma chave secreta vai para o repositório, que é público.

## Documentos
| Arquivo | Para quê |
|---|---|
| [SERVIDOR.md](SERVIDOR.md) | Servidor e banco no Cloudflare, primeira administração, voltar atrás |
| [HOSPEDAGEM.md](HOSPEDAGEM.md) | Publicar o site |
| [COMUNIDADE.md](COMUNIDADE.md) | Amigos, salas, conversa e videochamada |
| [CONFIGURACAO.md](CONFIGURACAO.md) | Antigo: instalação no Supabase (não é mais usada) |
| [ARQUITETURA.md](ARQUITETURA.md) | Como o app é organizado por dentro |
| [BANCO_DE_DADOS.md](BANCO_DE_DADOS.md) | Tabelas, relações, sincronização e instalação |
| [SEGURANCA.md](SEGURANCA.md) | Proteções e limites honestos |
| [SISTEMA_ALUNOS.md](SISTEMA_ALUNOS.md) | O que o aluno faz, Minhas turmas, privacidade |
| [SISTEMA_PROFESSORES.md](SISTEMA_PROFESSORES.md) | Banco próprio, listas, turmas, regras |
| [SISTEMA_ADMINISTRATIVO.md](SISTEMA_ADMINISTRATIVO.md) | Painel do Ryan e acesso aos bancos dos professores |
| [MANUTENCAO.md](MANUTENCAO.md) | Rotina de cuidados e atualizações |
| [TESTES.md](TESTES.md) | Testes automáticos e o último resultado |
| [FORMACAO_CONDUTORES.md](FORMACAO_CONDUTORES.md) | Área de Habilitação (CNH): conteúdo, origem das questões, regras, administração e instalação |
| [HISTORICO_DE_ALTERACOES.md](HISTORICO_DE_ALTERACOES.md) | O que mudou em cada versão |

## Pendências
1. **Dados de quem vende e contato**: preencher em Administração > Vendas e assinaturas > Contato e videochamada.
2. **WhatsApp de vendas**: número completo, com DDD, na mesma tela. Sem ele, os botões de assinar não aparecem.
3. **Videochamada**: criar a conta do LiveKit e colar a chave no mesmo lugar.
4. **Pagamento**: combinado no WhatsApp e liberado pela administração ([ASSINATURAS.md](ASSINATURAS.md)).
5. **Domínio próprio**, que também permite enviar e-mail (confirmação de cadastro e senha).
6. Aviso de privacidade: revisão por advogado.
7. O limite de questões do plano grátis é contado no aparelho, não no servidor.
8. Testes em Safari/iPhone e Firefox (só Chromium é automatizado).
