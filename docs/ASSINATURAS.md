# Planos e assinaturas (fase 1)

## Como funciona hoje
1. O aluno abre **Planos e assinatura** (`#planos`, item "Assinar um plano" no menu), escolhe o plano e o período.
2. O banco cria um pedido (`payments`) com o **valor calculado no servidor** e um código (`txid`, ex.: `EMA1B2C3...`).
3. O app mostra o **QR Code e o Pix copia e cola** com a chave configurada, o valor e o código do pedido (`js/lib/pix.js`).
4. A administradora vê o Pix no extrato e confirma em **Administração > Vendas e assinaturas > Pix para confirmar**.
   A confirmação ativa o plano na hora; pagar de novo o mesmo plano soma os dias no fim.

## Primeira configuração (Administração > Vendas e assinaturas > Pix e cadastro)
- **Chave Pix**, **nome do recebedor** (até 25 letras) e **cidade** (até 15 letras).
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

Para mudar preço: `update public.plans set short_cents = 2990 where id = 'enem';` no SQL Editor.

## Plano grátis (`app_settings.planos.limites_gratis`)
20 questões por dia, 1 simulado por mês, 20 questões da CNH por dia e 1 simulado da CNH por semana.
Flashcards, foco, cronograma, trilhas e resumos continuam livres. Listas e simulados de turma (professor) não contam.
Professores e administração têm tudo liberado.

**Limite atual:** a contagem é feita no aparelho (o app funciona offline). Para um bloqueio no servidor, use
`public.plan_allows('<recurso>')` nas regras de segurança das tabelas que forem só do plano pago.

## Duo e Família
Quem paga adiciona as outras pessoas pelo e-mail da conta, em `#planos` (função `add_plan_member`).
Cada pessoa tem o próprio progresso.

## Próximo passo: confirmação automática pelo Inter
Precisa de conta **PJ no Inter** (MEI serve) com a API Pix ativada (certificado + client id/secret).
Uma Edge Function do Supabase cria a cobrança pela API e consulta se foi paga; quando foi, chama
`public.apply_payment(id, 'pix_inter')` (só o servidor pode chamar essa função). As telas não mudam.
