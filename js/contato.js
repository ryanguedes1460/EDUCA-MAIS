// Preenche os dados de contato e de quem vende (Administração > Vendas e assinaturas > Contato) onde houver [data-contato].
const navegador = typeof document !== 'undefined', c = navegador && window.EDUCA_CONFIG || {}, lugares = !navegador ? [] : [...document.querySelectorAll('[data-contato-bloco]')];

/** Link certo para cada tipo de contato (ou null, quando é só texto). */
export function linkContato(tipo, valor) {
  if (tipo === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) ? 'mailto:' + valor : null;
  if (tipo !== 'whatsapp') return null;
  const n = String(valor).replace(/\D/g, '');
  return n.length === 10 || n.length === 11 ? 'https://wa.me/55' + n : n.length >= 12 && n.length <= 13 && n.startsWith('55') ? 'https://wa.me/' + n : null;
}

if (c.servidor && lugares.length) fetch(`${c.servidor}/rest/v1/app_settings?select=key,value&key=in.(contato.nome,contato.documento,contato.endereco,contato.email,contato.whatsapp)`)
  .then(r => r.ok ? r.json() : []).then(ls => {
    for (const { key, value } of ls) {
      const tipo = key.replace('contato.', ''), v = String(value ?? '').trim(); if (!v) continue;
      for (const b of lugares) {
        const linha = b.querySelector(`[data-contato-linha="${tipo}"]`); if (!linha) continue;
        const el = linha.querySelector(`[data-contato="${tipo}"]`), link = linkContato(tipo, v);
        el.textContent = v; if (link) el.href = link; linha.hidden = false; b.hidden = false;
        const vazio = b.querySelector('[data-contato-vazio]'); if (vazio && ['email', 'whatsapp'].includes(tipo)) vazio.hidden = true;
      }
    }
  }).catch(() => {});
