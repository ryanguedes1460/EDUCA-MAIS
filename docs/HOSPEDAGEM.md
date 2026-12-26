# Hospedagem no Cloudflare Pages

O site é estático. O login, as contas e o banco de questões continuam no Supabase; o Cloudflare só entrega os arquivos.

## Configuração do projeto
| Campo | Valor |
|---|---|
| Nome do projeto | `educa-mais` |
| Repositório | `ryanguedes1460/educa-mais` |
| Branch de produção | `main` |
| Comando de build | `node scripts/publicar.mjs` |
| Pasta de saída | `dist` |
| Variável `SITE_URL` | endereço público, só se for diferente de `https://educa-mais.pages.dev/` |

O comando copia para `dist/` só o que o site usa. O que não está na lista `ITENS` de `scripts/publicar.mjs` não vai ao ar: ao criar uma pasta nova que o site precise, inclua-a lá.

## Ao mudar de endereço
1. No Supabase, em **Authentication > URL Configuration**, coloque o endereço novo em **Site URL** e acrescente-o, com `**` no final, em **Redirect URLs**. Sem isso, os links de confirmação e de recuperar senha voltam para o endereço antigo.
2. O que estava guardado só no aparelho (modo sem conta, cópia offline) não passa de um endereço para o outro. O que está na conta aparece ao entrar.
3. Quem instalou o app pelo endereço antigo precisa instalar de novo pelo novo.
4. Só desligue o GitHub Pages depois de conferir login e recuperação de senha no endereço novo.
