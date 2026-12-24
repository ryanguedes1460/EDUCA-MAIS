// Visual do app: cada pessoa escolhe a cor de fundo, a cor de destaque e o plano de fundo.
// Guardado na conta em user_settings.custom_themes (item com "nexus: 1"), junto de theme,
// color_primary e background com valores que o banco já aceita: não precisa mudar o banco.
// Ordem: alto contraste > escolha da pessoa > tema antigo dela > visual da plataforma > padrão.
import * as aparencia from '../core/aparencia.js';
import * as store from '../core/store.js';
import { sb } from '../core/backend.js';
import { on, emit } from '../core/bus.js';
import { uuid } from '../core/util.js';
import { okHex, derivar, ehEscuro, espelho, rgba, tinta } from '../lib/cores.js';

export const ESCURO = { bg: '#0d0b09', accent: '#e0a83b' };
export const CLARO = { bg: '#f7f6f3', accent: '#b45309' };
export const CORES_FUNDO = ['#0d0b09', '#000000', '#0b1530', '#1b1035', '#2a0f1e', '#06231a', '#10282e', '#2b2118', '#f7f6f3', '#ffffff', '#eaf2ff', '#f1ebff', '#ffeef4', '#e9f7ee', '#fff6dc', '#f3ead7'];
export const CORES_DESTAQUE = ['#e0a83b', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#38bdf8', '#2dd4bf', '#22c55e', '#facc15'];
export const FUNDOS = [['none', 'Cor lisa'], ['degrade', 'Degradê'], ['ondas', 'Luzes suaves'], ['pontos', 'Pontinhos'], ['grade', 'Quadriculado'], ['cadernos', 'Pauta de caderno'], ['foto', 'Minha foto']];

// Temas prontos das versões anteriores: quem usava um deles continua com as mesmas cores.
const ANTIGOS = {
  dark: ['#0d0b09', '#e0a83b'], light: ['#f7f6f3', '#b45309'], 'meia-noite': ['#050a14', '#38bdf8'], roxo: ['#0b0710', '#facc15'],
  forest: ['#070d09', '#86efac'], ocean: ['#04121a', '#2dd4bf'], cafe: ['#140e0a', '#e0a46b'], sepia: ['#f3ead7', '#9a3412'], rosa: ['#fff5f8', '#db2777'],
  preto: ['#050a14', '#38bdf8'], verde: ['#070d09', '#86efac'], menta: ['#04121a', '#2dd4bf'], girassol: ['#f3ead7', '#9a3412'],
  azul: ['#f7f6f3', '#b45309'], lilas: ['#f7f6f3', '#b45309'], laranja: ['#0d0b09', '#e0a83b'], vermelho: ['#0d0b09', '#e0a83b']
};

const prefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches !== false;
const padrao = () => (prefersDark() ? ESCURO : CLARO);
const ehPadrao = v => v.fundo === 'none' && [ESCURO, CLARO].some(p => p.bg === v.bg && p.accent === v.accent);

/** Aceita só o que é válido (o visual vem da conta, do aparelho ou da configuração da plataforma). */
export function limpar(v) {
  if (!v || !okHex(v.bg) || !okHex(v.accent)) return null;
  const veu = Number(v.veu);
  return {
    bg: v.bg.toLowerCase(), accent: v.accent.toLowerCase(), cor2: okHex(v.cor2) ? v.cor2.toLowerCase() : null,
    fundo: FUNDOS.some(f => f[0] === v.fundo) ? v.fundo : 'none', veu: veu >= 0.5 && veu <= 0.95 ? veu : 0.75,
    foto: typeof v.foto === 'string' ? v.foto.slice(0, 40) : null, outro: okHex(v.outro) ? v.outro : null
  };
}

let daPlataforma = null;               // visual que a administração definiu para todos
const fotos = new Map();               // id da foto > { blob, url: endereço blob: }
const pessoal = s => limpar((Array.isArray(s.custom_themes) ? s.custom_themes : []).find(t => t?.nexus));

export const altoContraste = (s = aparencia.settings()) => s.theme === 'contrast';
/** De onde vem o visual atual: 'pessoal', 'antigo', 'plataforma' ou 'padrao'. */
export function origem(s = aparencia.settings()) {
  if (pessoal(s)) return 'pessoal';
  if (ANTIGOS[s.theme] || okHex(s.color_primary)) return 'antigo';
  return daPlataforma ? 'plataforma' : 'padrao';
}
export function visualAtual(s = aparencia.settings()) {
  const o = origem(s);
  if (o === 'pessoal') return pessoal(s);
  if (o === 'plataforma') return daPlataforma;
  const [bg, accent] = ANTIGOS[s.theme] || Object.values(padrao());
  return limpar({ bg, accent: okHex(s.color_primary) ? s.color_primary : accent });
}
export const telaEscura = () => altoContraste() || ehEscuro(visualAtual().bg);
export const fotoDisponivel = v => fotos.has(v.foto);
export const visualDaPlataforma = () => daPlataforma;

const VARS = ['--bg', '--bg2', '--panel', '--panel-solid', '--panel2', '--line', '--line2', '--text', '--muted', '--faint', '--accent', '--accent2', '--accent-ink', '--glow', '--fundo-cor2', '--fundo-foto', '--fundo-veu'];

/** Pinta a tela. Sem argumento, usa o que está salvo; com um visual, serve de prévia ao vivo. */
export function aplicar(previa) {
  const root = document.documentElement, st = root.style;
  const v = limpar(previa) || visualAtual();
  for (const p of VARS) st.removeProperty(p);
  if (altoContraste() && !previa) { root.dataset.world = 'contraste'; root.dataset.fundo = 'none'; }
  else {
    const c = derivar(v);
    root.dataset.world = c.escuro ? 'noite' : 'aurora';   // base das cores de certo, errado e aviso
    root.dataset.fundo = v.fundo === 'foto' && !fotoDisponivel(v) ? 'none' : v.fundo;
    if (!ehPadrao(v)) {
      const vars = { '--bg': c.bg, '--bg2': c.bg2, '--panel': c.panel, '--panel-solid': c.panel, '--panel2': c.panel2, '--line': c.line, '--line2': c.line2,
        '--text': c.text, '--muted': c.muted, '--faint': c.faint, '--accent': c.accent, '--accent2': c.accent, '--accent-ink': tinta(c.accent), '--glow': rgba(c.accent, 0.25), '--fundo-cor2': c.cor2 };
      for (const [k, x] of Object.entries(vars)) st.setProperty(k, x);
    }
    if (root.dataset.fundo === 'foto') { st.setProperty('--fundo-foto', `url("${fotos.get(v.foto).url}")`); st.setProperty('--fundo-veu', rgba(c.bg, c.veu)); }
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim() || ESCURO.bg;
}

const outrosTemas = () => (aparencia.settings().custom_themes || []).filter(t => !t?.nexus).slice(0, 11);

/** Muda parte do visual da pessoa (ex.: { bg: '#112233' }) e salva na conta. */
export function mudar(patch) {
  const v = limpar({ ...visualAtual(), ...patch });
  if (!v) return Promise.resolve();
  return aparencia.save({
    theme: ehEscuro(v.bg) ? 'dark' : 'light', color_primary: v.accent, background: v.fundo === 'foto' ? 'none' : v.fundo,
    custom_themes: [{ nexus: 1, ...v }, ...outrosTemas()]
  });
}
/** Volta ao visual da plataforma (ou ao padrão claro/escuro do aparelho). */
export async function restaurar() {
  await store.deleteRaw('meta', 'visual_foto');
  return aparencia.save({ theme: 'auto', color_primary: null, background: 'none', custom_themes: outrosTemas() });
}
export const usarAltoContraste = liga => {
  const p = pessoal(aparencia.settings());
  return aparencia.save({ theme: liga ? 'contrast' : p ? (ehEscuro(p.bg) ? 'dark' : 'light') : 'auto' });
};
/** Botão de sol e lua: troca entre a versão clara e a escura do visual da pessoa. Devolve se ficou escuro. */
export async function alternarLuz() {
  const eraEscura = telaEscura(), v = visualAtual();
  if (altoContraste() || (ehPadrao(v) && origem() !== 'plataforma')) await aparencia.save({ theme: eraEscura ? 'light' : 'dark', color_primary: null, custom_themes: outrosTemas() });
  else await mudar({ bg: v.outro && ehEscuro(v.outro) !== eraEscura ? v.outro : espelho(v.bg), outro: v.bg });
  return !eraEscura;
}

// ---------- foto de fundo ----------
/** Diminui a foto no próprio aparelho. Devolve um endereço data: em JPEG com até "max" caracteres. */
async function reduzir(arquivo, lado, max) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new Error('Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.'); });
    for (let l = lado, q = 0.82; ; l *= 0.85, q = Math.max(0.55, q - 0.07)) {
      const k = Math.min(1, l / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q);
      if (d.length <= max || l < 400) return d;
    }
  } finally { URL.revokeObjectURL(url); }
}
function paraBlob(data) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(data || '');
  return m ? new Blob([Uint8Array.from(atob(m[1]), ch => ch.charCodeAt(0))], { type: 'image/jpeg' }) : null;
}
function registrar(f) {
  if (!f?.id || fotos.has(f.id)) return;
  const b = paraBlob(f.data);
  if (b) fotos.set(f.id, { blob: b, url: URL.createObjectURL(b) });
}
/** Usa uma foto da pessoa como plano de fundo. A foto fica só neste aparelho. */
export async function usarFoto(arquivo) {
  const f = { id: uuid(), data: await reduzir(arquivo, 1920, 1200000) };
  await store.meta.set('visual_foto', f);
  registrar(f);
  await mudar({ fundo: 'foto', foto: f.id });
}

// ---------- visual da plataforma (administração) ----------
/** Lê o visual que a administração escolheu e, se houver foto nova, baixa uma vez só. */
async function carregarPlataforma() {
  daPlataforma = limpar((await store.meta.get('app_settings', {}))?.['visual.padrao']);
  registrar(await store.meta.get('visual_foto'));
  registrar(await store.meta.get('visual_foto_plataforma'));
  aplicar();
  emit('visual:change');
  const id = daPlataforma?.fundo === 'foto' ? daPlataforma.foto : null;
  if (!id || fotos.has(id) || !sb || !navigator.onLine) return;
  const { data } = await sb.from('app_settings').select('value').eq('key', 'visual.foto').maybeSingle();
  if (data?.value?.id !== id) return;
  await store.meta.set('visual_foto_plataforma', { id, data: data.value.data });
  registrar(data.value);
  aplicar();
  emit('visual:change');
}
async function gravarPlataforma(v) {
  const s = await store.meta.get('app_settings', {});
  await store.meta.set('app_settings', { ...s, 'visual.padrao': v });
  await carregarPlataforma();
}
/** O visual atual de quem administra vira o padrão de quem ainda não escolheu o seu. */
export async function publicarVisual() {
  const v = visualAtual();
  if (v.fundo === 'foto') {
    if (!fotoDisponivel(v)) throw new Error('A foto de fundo não está neste aparelho. Escolha a foto de novo e publique.');
    const data = await reduzir(fotos.get(v.foto).blob, 1600, 400000);
    const { error } = await sb.from('app_settings').upsert({ key: 'visual.foto', value: { id: v.foto, data }, description: 'Foto de fundo da plataforma (Perfil > Visual da plataforma).', is_public: true });
    if (error) throw error;
  }
  const { error } = await sb.from('app_settings').upsert({ key: 'visual.padrao', value: v, description: 'Cores e plano de fundo da plataforma (Perfil > Visual da plataforma).', is_public: true });
  if (error) throw error;
  await gravarPlataforma(v);
}
export async function restaurarPlataforma() {
  const { error } = await sb.from('app_settings').delete().in('key', ['visual.padrao', 'visual.foto']);
  if (error) throw error;
  await gravarPlataforma(null);
}

export async function iniciarVisual() {
  const carregar = () => carregarPlataforma().catch(e => console.warn('visual', e));
  on('aparencia:change', () => aplicar());
  on('store:change', ({ table }) => { if (table === 'user_settings' || table === '*') setTimeout(() => aplicar(), 50); });
  on('store:scope', () => carregar());
  on('content:change', () => carregar());
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => aplicar());
  await carregar();
}
