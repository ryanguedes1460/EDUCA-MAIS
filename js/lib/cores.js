// Cores do visual: a pessoa escolhe a cor de fundo e a de destaque, e daqui saem todas as
// outras (cartões, textos, bordas), sempre com contraste suficiente para ler.
// Lógica pura, sem tela: testada em tests/unidade.

export const okHex = v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

export const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
/** Mistura duas cores: t = 0 devolve a, t = 1 devolve b. */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export function lum(hex) {
  const c = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Fundo escuro pede texto branco. O limite é o ponto em que preto e branco contrastam igual. */
export const LIMITE = 0.179;
export const ehEscuro = hex => lum(hex) < LIMITE;
export const tinta = hex => contraste(hex, '#111111') >= contraste(hex, '#ffffff') ? '#111111' : '#ffffff';

/** Leva a cor em direção a "alvo" só o necessário para contrastar com todos os fundos. */
function ate(cor, alvo, fundos, minimo) {
  for (let t = 0; t < 1; t += 0.04) { const c = mix(cor, alvo, t); if (fundos.every(f => contraste(c, f) >= minimo)) return c; }
  return alvo;
}
/** Segunda cor do degradê: fica do mesmo lado (claro ou escuro) da cor de fundo, para o texto ler nas duas. */
export function mesmoLado(cor, bg) {
  const escuro = ehEscuro(bg), alvo = escuro ? '#000000' : '#ffffff';
  for (let t = 0; t < 1; t += 0.04) { const c = mix(cor, alvo, t); if (ehEscuro(c) === escuro) return c; }
  return alvo;
}

/** A mesma cor de fundo em versão clara (se era escura) ou escura (se era clara). */
export function espelho(hex) {
  const [r, g, b] = rgb(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const L = ehEscuro(hex) ? 0.95 : 0.08, S = Math.min(s, 0.6), c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs(h % 2 - 1)), m = L - c / 2;
  return toHex([[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6].map(v => (v + m) * 255));
}

/**
 * Todas as cores da tela a partir das escolhas da pessoa.
 * fundo: 'none' | 'degrade' | 'foto' | desenhos; veu: quanto da cor de fundo cobre a foto (0 a 1).
 */
export function derivar({ bg, accent, cor2, fundo = 'none', veu = 0.75 }) {
  const escuro = ehEscuro(bg), extremo = escuro ? '#ffffff' : '#000000', oposto = escuro ? '#000000' : '#ffffff';
  // cartões: um degrau acima do fundo; se a cor for "do meio", afastam-se dela para o texto ler bem
  let panel = escuro ? mix(bg, '#ffffff', 0.045) : mix(bg, '#ffffff', 0.8);
  while (escuro && lum(panel) > 0.06) panel = mix(panel, oposto, 0.08);
  while (!escuro && lum(panel) < 0.7) panel = mix(panel, oposto, 0.08);
  const panel2 = mix(panel, extremo, escuro ? 0.055 : 0.04);
  const bg2 = mix(bg, panel, 0.5);
  const c2 = mesmoLado(cor2 || mix(bg, accent, 0.45), bg);
  const fundos = [bg, bg2, panel, panel2];
  if (fundo === 'degrade') fundos.push(c2);
  let v = Math.min(0.95, Math.max(0.5, veu));
  if (fundo === 'foto') {
    // pior caso: um pedaço da foto bem claro (fundo escuro) ou bem escuro (fundo claro)
    while (v < 0.95 && contraste(extremo, mix(extremo, bg, v)) < 4.5) v = Math.min(0.95, v + 0.01);
    fundos.push(mix(extremo, bg, v));
  }
  const text = ate(mix(extremo, bg, 0.07), extremo, fundos, 7);
  return {
    escuro, veu: v, cor2: c2, bg, bg2, panel, panel2, text,
    muted: ate(mix(extremo, bg, 0.36), extremo, fundos, 4.5),
    faint: ate(mix(extremo, bg, 0.55), extremo, fundos, 3),
    accent: ate(accent, extremo, fundos, 3),
    line: rgba(extremo, escuro ? 0.1 : 0.11), line2: rgba(extremo, escuro ? 0.19 : 0.2)
  };
}
