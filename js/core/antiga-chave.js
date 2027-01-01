// TEMPORÁRIO: antes de ligar a biblioteca, separa a entrada que o site antigo deixou no aparelho.
// As duas usam o mesmo nome; sem isso, o servidor novo recusaria a antiga e ela seria apagada (veja antiga.js).
export const ANTIGA = 'educa-mais-antiga';
try {
  const s = JSON.parse(localStorage.getItem('educa-mais-auth') || 'null');
  const emissor = s?.access_token && JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).iss;
  if (/\.supabase\.co\//.test(emissor || '')) {
    localStorage.setItem(ANTIGA, JSON.stringify({ refresh_token: s.refresh_token }));
    localStorage.removeItem('educa-mais-auth');
  }
} catch (e) { console.warn('entrada antiga', e); }
