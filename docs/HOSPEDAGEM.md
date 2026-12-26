# Hospedagem no Cloudflare Pages

O Cloudflare entrega as páginas e roda o servidor de contas e dados, descrito em [SERVIDOR.md](SERVIDOR.md).

## Configuração do projeto
| Campo | Valor |
|---|---|
| Nome do projeto | `educa-mais` |
| Repositório | `ryanguedes1460/educa-mais` |
| Branch de produção | `main` |
| Comando de build | `node scripts/publicar.mjs` |
| Pasta de saída | `dist` |
| Variável `SITE_URL` | endereço público, só se for diferente de `https://educa-mais.pages.dev/` |

O comando copia para `dist/` o que o site usa e, em `dist/_worker.js/`, o servidor. O que não está na lista `ITENS` de `scripts/publicar.mjs` não vai ao ar: ao criar uma pasta nova que o site precise, inclua-a lá.

## Ao mudar de endereço
1. O site do GitHub Pages usa o servidor de `https://educa-mais.pages.dev` (veja `config.js`). Se o endereço do servidor mudar, troque lá e na política de segurança do `index.html`.
2. O que estava guardado só no aparelho (modo sem conta, cópia offline) não passa de um endereço para o outro. O que está na conta aparece ao entrar.
3. Quem instalou o app pelo endereço antigo precisa instalar de novo pelo novo.
4. Só desligue o GitHub Pages depois de conferir login e recuperação de senha no endereço novo.
