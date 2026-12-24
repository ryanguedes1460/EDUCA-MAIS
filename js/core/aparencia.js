// Preferências de leitura (letra, cantos, animações) e modo de dispositivo, aplicados a partir
// das preferências da conta (tabela user_settings). Cores e plano de fundo: js/app/visual.js.
import * as store from './store.js';
import { on, emit } from './bus.js';

export const DEFAULTS = {
  id: 'me', theme: 'auto', color_primary: null, color_secondary: null, color_accent: null, device_mode: 'auto',
  card_style: 'elevated', density: 'comfortable', font_scale: 1, reduce_motion: false,
  home_sections: ['continuar', 'metas', 'revisoes', 'trilha', 'ferramentas'], daily_goal_min: 60,
  focus_minutes: 25, short_break_min: 5, long_break_min: 15, last_view: null,
  background: 'none', radius: 'normal', font_family: 'padrao', custom_themes: [], protect_content: true, study_goal: null
};

export const FONTS = [['padrao', 'Padrão'], ['arredondada', 'Arredondada'], ['leitura', 'Para leitura longa'], ['dislexia', 'Mais legível (dislexia)']];
export const RADII = [['reto', 'Retos'], ['normal', 'Normais'], ['redondo', 'Bem redondos']];

let current = { ...DEFAULTS };
let carregado = false;
export const foiCarregado = () => carregado;
export const settings = () => current;

export async function load() {
  const s = await store.get('user_settings', 'me');
  current = { ...DEFAULTS, ...(s || {}) };
  carregado = true;
  apply();
  return current;
}

let fila = Promise.resolve();
export function save(patch) {
  // aplica na hora (resposta imediata na tela) e grava em ordem, uma mudança de cada vez
  current = { ...current, ...patch };
  apply();
  emit('aparencia:change', current);
  const gravar = async () => store.put('user_settings', { ...DEFAULTS, ...(await store.get('user_settings', 'me') || {}), ...patch, id: 'me' });
  const p = fila.then(gravar);
  fila = p.catch(() => {});
  return p;
}

export function apply(s = current) {
  const root = document.documentElement;
  root.dataset.theme = s.theme || 'auto';
  root.dataset.cards = s.card_style || 'elevated';
  root.dataset.density = s.density || 'comfortable';
  root.dataset.motion = s.reduce_motion ? 'reduce' : 'normal';
  root.dataset.radius = s.radius || 'normal';
  root.dataset.font = s.font_family || 'padrao';
  root.style.fontSize = `${Math.round(16 * (Number(s.font_scale) || 1))}px`;
  root.style.setProperty('--fs', `${(15 * (Number(s.font_scale) || 1)).toFixed(1)}px`);
  applyDevice();
}

// ---------- Modo de dispositivo ----------
export function detectDevice(width = innerWidth) {
  if (width < 700) return 'mobile';
  if (width < 1100) return 'tablet';
  return 'desktop';
}
export function applyDevice() {
  const mode = current.device_mode && current.device_mode !== 'auto' ? current.device_mode : detectDevice();
  const root = document.documentElement;
  if (root.dataset.device !== mode) { root.dataset.device = mode; emit('device:change', mode); }
  root.dataset.deviceChoice = current.device_mode || 'auto';
}

export function startWatchers() {
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(applyDevice, 120); });
  on('store:change', ({ table, source }) => { if ((table === 'user_settings' || table === '*') && source === 'remote') load(); });
}
