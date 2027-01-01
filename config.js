// Endereço do servidor do Educa Mais (contas, dados e arquivos). É público: não há segredo nenhum aqui.
// No site do Cloudflare e nos testes, o servidor fica no mesmo endereço da página.
// Deixando vazio, o app funciona em "modo local" (dados só no aparelho, sem login).
window.EDUCA_CONFIG = {
  servidor: /\.github\.io$/.test(location.hostname) ? 'https://educa-mais.pages.dev' : location.origin,
  // TEMPORÁRIO: de onde trazer as contas antigas na primeira entrada (veja servidor/migracao.js)
  antigo: { url: 'https://aisordjzjqxomwoenymj.supabase.co', chave: 'sb_publishable_XMLAS5NLoNym3FmFf25smw_k5xlfmuE' },
  // Opcional: chave pública do Cloudflare Turnstile (anti-robô no login)
  turnstileSiteKey: ''
};
