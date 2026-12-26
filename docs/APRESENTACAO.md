# Página de apresentação

Visitante sem conta vê a apresentação; quem já entrou, quem usa o app instalado e quem abre um link como `#entrar` ou `#planos` vai direto ao app.

| Arquivo | Para quê |
|---|---|
| `index.html` (`#vitrine`) | Textos, preços e perguntas. Ficam no HTML para o Google ler sem JavaScript |
| `js/porta.js` | Decide entre apresentação e app. O `js/main.js` espera por ele |
| `js/vitrine.js` | Questões de experiência, troca mensal/anual e preços atuais do banco |
| `css/vitrine.css` | Visual, com as cores do app |

- As seções usam endereços `#v-...` para não confundir com as telas do app (`#planos`, por exemplo).
- Para ver a apresentação com a conta aberta: `?apresentacao`.
- **Ao mudar preços ou limites do plano grátis:** a página busca os preços no banco, mas atualize também o texto do `index.html`.
- **Ao desligar a liberação manual das contas novas:** troque a resposta "Quando posso começar?" e o aviso da tela de cadastro (`js/views/entrar.js`).
- **Ao trocar de domínio:** atualize os endereços no `<head>` e no `sitemap.xml`. Depois, envie o sitemap no Google Search Console.
