# Planos e assinaturas (fase 1)

## Como funciona hoje
1. O aluno abre **Planos e assinatura** (`#planos`, item "Assinar um plano" no menu), escolhe o plano e o período.
2. O botão abre o WhatsApp de quem vende com a mensagem pronta: plano, valor, período e conta (`js/lib/venda.js`). O site não mostra chave Pix nem desconto.
3. Ao mesmo tempo, o servidor registra o pedido (`payments`) com o valor da tabela. Tocar de novo no mesmo plano usa o pedido que já está aberto.
4. O pagamento e o desconto são combinados na conversa. Com o dinheiro na conta, a administração toca em **Liberar plano** em **Administração > Vendas e assinaturas > Pedidos** e escreve o valor recebido. O plano vale na hora; renovar o mesmo plano soma os dias no fim.

Na página inicial, sem conta, o botão "Quero este plano" abre a mesma conversa, mas não registra pedido.

## Primeira configuração (Administração > Vendas e assinaturas)
- **Contato e videochamada**: WhatsApp com DDD. Sem um número completo, os botões de assinar não aparecem.
- **Contas novas**: para vender, desligue "Contas novas de alunos esperam a minha liberação". Quem se cadastra já começa no plano grátis.

## Planos (tabela `plans`, preços em centavos)
| id | Plano | Curto | Longo | Recursos | Contas |
|---|---|---|---|---|---|
| escola | Escola | R$ 14,90 / 30 dias | R$ 119 / ano | questoes, simulados | 1 |
| cnh | Passe CNH | R$ 14,90 / 30 dias | R$ 29,90 / 90 dias | cnh | 1 |
| enem | ENEM | R$ 24,90 / mês | R$ 199 / ano | questoes, simulados | 1 |
| concursos | Concursos | R$ 29,90 / mês | R$ 249 / ano | questoes, simulados | 1 |
| vestibular | Meu Vestibular | R$ 34,90 / mês | R$ 289 / ano | questoes, simulados, vestibular | 1 |
| duo | Duo | R$ 34,90 / mês | R$ 289 / ano | questoes, simulados, cnh | 2 |
| familia | Família | R$ 44,90 / mês | R$ 399 / ano | questoes, simulados, cnh | 4 |
| instituicao | Escolas e cursinhos | sob consulta | sob consulta | questoes, simulados, cnh | 1 (dado pela administração) |

Para mudar preço: `update plans set short_cents = 2990 where id = 'enem';` no D1.

## Plano grátis (`app_settings.planos.limites_gratis`)
20 questões por dia, 1 simulado por mês, 20 questões da CNH por dia e 1 simulado da CNH por semana.
Flashcards, foco, cronograma, trilhas e resumos continuam livres. Listas e simulados de turma (professor) não contam.
Professores e administração têm tudo liberado.

**Limite atual:** a contagem é feita no aparelho (o app funciona offline). Para um bloqueio no servidor, use
`plan_allows('<recurso>')` nas regras de segurança das tabelas que forem só do plano pago.

## Duo e Família
Quem paga adiciona as outras pessoas pelo e-mail da conta, em `#planos` (função `add_plan_member`).
Cada pessoa tem o próprio progresso.

## Confirmação automática
Não é usada, por escolha de quem vende: o pagamento é combinado no WhatsApp.
