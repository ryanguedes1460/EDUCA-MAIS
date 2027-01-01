// Educa Mais · Service Worker: guarda o app no aparelho para funcionar offline.
// VERSION e ASSETS são gerados por scripts/build.mjs (não edite à mão).
// Regras:
//  * Arquivos do app: guardados na instalação; servidos do cache e atualizados em segundo plano.
//  * Página: tenta a rede primeiro (versão nova), senão usa a guardada.
//  * Supabase (dados, login, arquivos privados): NUNCA passa pelo cache. Dados pessoais
//    ficam no IndexedDB de cada conta, e credenciais só no armazenamento do Supabase.
//  * Atualização controlada: a versão nova espera o usuário tocar em "Atualizar agora".
const VERSION = '5d2c5fbe7809';
const CACHE = 'educa-mais-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/educa.css',
  './css/vitrine.css',
  './js/app/busca.js',
  './js/app/entrada.js',
  './js/app/icones.js',
  './js/app/jogo.js',
  './js/app/roleta.js',
  './js/app/roleta3d.js',
  './js/app/telas/anotacoes.js',
  './js/app/telas/area-particular.js',
  './js/app/telas/comunidade.js',
  './js/app/telas/condutores.js',
  './js/app/telas/cronograma.js',
  './js/app/telas/erros.js',
  './js/app/telas/estudar.js',
  './js/app/telas/ferramentas.js',
  './js/app/telas/flashcards.js',
  './js/app/telas/foco.js',
  './js/app/telas/inicio.js',
  './js/app/telas/objetivo.js',
  './js/app/telas/perfil.js',
  './js/app/telas/planos.js',
  './js/app/telas/praticar.js',
  './js/app/telas/progresso.js',
  './js/app/telas/provas.js',
  './js/app/telas/questoes.js',
  './js/app/telas/redacao.js',
  './js/app/telas/roleta.js',
  './js/app/telas/tempo.js',
  './js/app/telas/trilhas.js',
  './js/app/telas/vestibular.js',
  './js/app/ui.js',
  './js/app/visual.js',
  './js/contato.js',
  './js/core/antiga-chave.js',
  './js/core/antiga.js',
  './js/core/aparencia.js',
  './js/core/area-particular.js',
  './js/core/atividade.js',
  './js/core/auth.js',
  './js/core/backend.js',
  './js/core/banco.js',
  './js/core/bus.js',
  './js/core/comunidade.js',
  './js/core/conteudo.js',
  './js/core/controles.js',
  './js/core/icones.js',
  './js/core/plano.js',
  './js/core/protecao.js',
  './js/core/resolucoes.js',
  './js/core/senha.js',
  './js/core/store.js',
  './js/core/sync.js',
  './js/core/tabelas.js',
  './js/core/uso.js',
  './js/core/util.js',
  './js/core/vestibular.js',
  './js/criar-senha.js',
  './js/data/conteudo-inicial.js',
  './js/data/curriculo.js',
  './js/data/instituicoes.js',
  './js/data/placas-cnh.js',
  './js/data/resumos.js',
  './js/lib/area-particular.js',
  './js/lib/condutores.js',
  './js/lib/cores.js',
  './js/lib/cronograma.js',
  './js/lib/duplicadas.js',
  './js/lib/editor-questao.js',
  './js/lib/graficos.js',
  './js/lib/migrar-v02.js',
  './js/lib/objetivo.js',
  './js/lib/pix.js',
  './js/lib/roleta.js',
  './js/lib/srs.js',
  './js/lib/stats.js',
  './js/lib/tempo.js',
  './js/lib/tri.js',
  './js/lib/vestibular.js',
  './js/main.js',
  './js/porta.js',
  './js/views/admin-alunos.js',
  './js/views/admin-condutores.js',
  './js/views/admin-faculdades.js',
  './js/views/admin-vendas.js',
  './js/views/admin.js',
  './js/views/aulas.js',
  './js/views/conta.js',
  './js/views/duvidas.js',
  './js/views/entrar.js',
  './js/views/materiais.js',
  './js/views/professor.js',
  './js/views/redacao.js',
  './js/views/turmas.js',
  './js/vitrine.js',
  './vendor/preact-htm.js',
  './vendor/qrcode.js',
  './vendor/supabase.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/marca.svg',
  './conteudo/placas/a-12.svg',
  './conteudo/placas/a-14.svg',
  './conteudo/placas/a-15.svg',
  './conteudo/placas/a-17.svg',
  './conteudo/placas/a-18.svg',
  './conteudo/placas/a-19.svg',
  './conteudo/placas/a-1a.svg',
  './conteudo/placas/a-1b.svg',
  './conteudo/placas/a-20a.svg',
  './conteudo/placas/a-20b.svg',
  './conteudo/placas/a-21a.svg',
  './conteudo/placas/a-25.svg',
  './conteudo/placas/a-28.svg',
  './conteudo/placas/a-2a.svg',
  './conteudo/placas/a-2b.svg',
  './conteudo/placas/a-30a.svg',
  './conteudo/placas/a-31.svg',
  './conteudo/placas/a-32a.svg',
  './conteudo/placas/a-32b.svg',
  './conteudo/placas/a-33a.svg',
  './conteudo/placas/a-37.svg',
  './conteudo/placas/a-41.svg',
  './conteudo/placas/a-45.svg',
  './conteudo/placas/a-5a.svg',
  './conteudo/placas/a-6.svg',
  './conteudo/placas/a-8.svg',
  './conteudo/placas/a-9.svg',
  './conteudo/placas/ind-dir.svg',
  './conteudo/placas/obras.svg',
  './conteudo/placas/r-1.svg',
  './conteudo/placas/r-10.svg',
  './conteudo/placas/r-12.svg',
  './conteudo/placas/r-13.svg',
  './conteudo/placas/r-15.svg',
  './conteudo/placas/r-19.svg',
  './conteudo/placas/r-2.svg',
  './conteudo/placas/r-20.svg',
  './conteudo/placas/r-24a.svg',
  './conteudo/placas/r-25a.svg',
  './conteudo/placas/r-25b.svg',
  './conteudo/placas/r-25c.svg',
  './conteudo/placas/r-25d.svg',
  './conteudo/placas/r-26.svg',
  './conteudo/placas/r-28.svg',
  './conteudo/placas/r-29.svg',
  './conteudo/placas/r-3.svg',
  './conteudo/placas/r-32.svg',
  './conteudo/placas/r-34.svg',
  './conteudo/placas/r-37.svg',
  './conteudo/placas/r-4a.svg',
  './conteudo/placas/r-4b.svg',
  './conteudo/placas/r-5a.svg',
  './conteudo/placas/r-5b.svg',
  './conteudo/placas/r-6a.svg',
  './conteudo/placas/r-6b.svg',
  './conteudo/placas/r-6c.svg',
  './conteudo/placas/r-7.svg',
  './conteudo/placas/r-8a.svg',
  './conteudo/placas/r-8b.svg',
  './conteudo/placas/r-9.svg',
  './conteudo/placas/sau-est.svg',
  './conteudo/placas/sau-hosp.svg',
  './conteudo/placas/tur.svg'
];

// Endereços do servidor (contas, dados e arquivos de cada pessoa): nunca vão para o cache.
const DO_SERVIDOR = /\/(auth|rest|storage)\/v1\//;
/** As versões 4.0.0 e 4.1.0 guardavam respostas do servidor. Quem tem uma delas recebe esta na hora, sem esperar o toque em "Atualizar agora". */
async function guardouServidor() {
  for (const k of (await caches.keys()).filter(k => k.startsWith('educa-mais-') && k !== CACHE))
    if ((await (await caches.open(k)).keys()).some(r => DO_SERVIDOR.test(new URL(r.url).pathname))) return true;
  return false;
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(async () => { if (await guardouServidor()) await self.skipWaiting(); }));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('educa-mais-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  if (sameOrigin && DO_SERVIDOR.test(url.pathname)) return;
  const fonts = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !fonts) return; // Supabase e outros: direto na rede, sem cache
  if (sameOrigin && url.pathname.endsWith('/config.js')) { // configuração: rede primeiro
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req)));
    return;
  }
  if (req.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(url.pathname)) return; // outras páginas (link pessoal de senha, privacidade) não podem virar a página inicial guardada
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); } return r; })
      .catch(() => caches.match('./').then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: sameOrigin });
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
