// Conexão com o servidor do Educa Mais (contas, dados e arquivos). O código dele está em servidor/.
// A biblioteca vendor/supabase.js é só a "forma de pedir": o servidor entende o mesmo formato, mas é nosso, no Cloudflare.
import './antiga-chave.js';   // TEMPORÁRIO: precisa vir antes de ligar a biblioteca

const cfg = window.EDUCA_CONFIG || {};

export const config = {
  url: String(cfg.servidor || '').trim().replace(/\/+$/, ''),
  antigo: cfg.antigo || null,
  turnstile: String(cfg.turnstileSiteKey || '').trim()
};

export const configured = !!(/^https?:\/\//.test(config.url) && window.supabase?.createClient);

export const sb = configured
  ? window.supabase.createClient(config.url, 'educa-mais', {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'educa-mais-auth' },
      global: { headers: { 'x-client-info': 'educa-mais-web' } }
    })
  : null;
