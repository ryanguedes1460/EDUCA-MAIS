// Motor da roleta 3D: cartões com espessura em anel, desenhados em WebGL2, sem bibliotecas.
// Até dois anéis no mesmo desenho, um dentro do outro. Só gasta bateria enquanto algo se move.
// Quem usa: js/app/roleta.js (parte de tela). Aqui não há texto nem regra de matéria.
import { iconSvg } from './icones.js';

const VS = `#version 300 es
in vec3 aPos; in vec3 aNor; in float aFace;
uniform mat3 uRot; uniform vec3 uCentro; uniform vec3 uTam; uniform vec2 uTela; uniform vec4 uUV;
out vec3 vNor; out vec2 vUV; out float vFace;
const float D = 1500.0, N = 700.0, F = 2300.0;
void main() {
  vec3 p = uRot * (aPos * uTam.z) + uCentro;
  vNor = uRot * aNor; vFace = aFace;
  vec2 t = vec2(aPos.x / uTam.x + .5, .5 - aPos.y / uTam.y);
  vUV = uUV.xy + t * uUV.zw;
  float w = D - p.z;
  gl_Position = vec4(p.x * 2.0 / uTela.x * D, p.y * 2.0 / uTela.y * D, (F + N) / (F - N) * w - 2.0 * F * N / (F - N), w);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vNor; in vec2 vUV; in float vFace;
uniform sampler2D uTex; uniform float uAtivo, uApaga, uLinha; uniform vec3 uFundo, uBorda, uBrilho; out vec4 cor;
// "estúdio" de luz refletido nas bordas: duas faixas claras, como metal polido
float estudio(vec3 r) { return smoothstep(.55, .8, r.y) * .9 + smoothstep(.72, .92, -r.x) * .7 + smoothstep(.93, .99, r.x) * .5; }
void main() {
  vec3 n = normalize(vNor);
  vec3 a = texture(uTex, vUV).rgb, b = texture(uTex, vUV + vec2(0., uLinha)).rgb;
  float luz = .5 + .55 * max(0., dot(n, normalize(vec3(-.42, .3, .86))));
  vec3 face = mix(a, b, uAtivo) * min(luz, 1.03);
  vec3 r = reflect(vec3(0., 0., -1.), n);
  vec3 borda = uBorda * (.55 + .5 * luz) + uBrilho * estudio(r);
  vec3 c = mix(borda, face, smoothstep(.35, .65, vFace));
  cor = vec4(mix(c, uFundo, uApaga), 1.);
}`;

// ---------- forma do cartão: retângulo de cantos redondos com borda chanfrada ----------
function malha(w, h) {
  const r = w * 0.25, e = w * 0.075, b = e * 0.5, SEG = 7, pts = [];
  for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= SEG; i++) {
    const a = (a0 + i / SEG) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    pts.push([cx * (w / 2 - r) + c * r, cy * (h / 2 - r) + s * r, c, s]);
  }
  const v = [], idx = [], n = pts.length;
  const anel = (recuo, z, nr, nz, face) => { const k = v.length / 7; for (const [x, y, c, s] of pts) v.push(x - c * recuo, y - s * recuo, z, c * nr, s * nr, nz, face); return k; };
  const liga = (p, q) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(p + i, q + i, q + j, p + i, q + j, p + j); } };
  const tampa = (z, nz) => { const k = v.length / 7; v.push(0, 0, z, 0, 0, nz, 1); const a = anel(b, z, 0, nz, 1); for (let i = 0; i < n; i++) idx.push(k, a + i, a + (i + 1) % n); };
  tampa(e / 2, 1);
  let ant = null;
  for (let i = 0; i <= 8; i++) {   // meia volta da borda, da frente para trás
    const a = Math.PI / 2 - i / 8 * Math.PI, k = anel(b * (1 - Math.cos(a)), Math.sin(a) * e / 2, Math.cos(a), Math.sin(a), 0);
    if (ant != null) liga(ant, k); ant = k;
  }
  tampa(-e / 2, -1);
  return { v: new Float32Array(v), idx: new Uint16Array(idx) };
}

// ---------- figuras dos cartões ----------
const CW = 256, CH = 336, COLS = 8;
const imagem = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
async function figuras(itens, cores, fonte) {
  const lin = Math.ceil(itens.length / COLS), cv = document.createElement('canvas');
  cv.width = CW * COLS; cv.height = CH * lin * 2;
  const g = cv.getContext('2d');
  const tons = it => [it.claro ? [cores.text, cores.bg] : [cores.panel, cores.text], [cores.accent, cores.accentInk]];
  const icones = await Promise.all(itens.flatMap(it => tons(it).map(([, tinta]) => imagem(iconSvg(it.icone, 116, 1.6).replace('currentColor', tinta)))));
  itens.forEach((it, i) => tons(it).forEach(([fundo, tinta], k) => {
    const x = (i % COLS) * CW, y = (Math.floor(i / COLS) + k * lin) * CH;
    g.fillStyle = fundo; g.fillRect(x, y, CW, CH);
    if (icones[i * 2 + k] && !it.sigla) g.drawImage(icones[i * 2 + k], x + 70, y + 58, 116, 116);
    g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
    const escrever = tam => { g.font = `600 ${tam}px ${fonte}`; };
    // nome em até 2 linhas, sem passar da largura do cartão
    const palavras = it.nome.split(' '); let linhas = [it.nome], tam = it.sigla ? 48 : 38; escrever(tam);
    if (palavras.length > 1 && g.measureText(it.nome).width > CW - 34) {
      let melhor = Infinity;
      for (let c = 1; c < palavras.length; c++) { const l = [palavras.slice(0, c).join(' '), palavras.slice(c).join(' ')], m = Math.max(...l.map(t => g.measureText(t).width)); if (m < melhor) { melhor = m; linhas = l; } }
    }
    while (tam > 20 && Math.max(...linhas.map(t => g.measureText(t).width)) > CW - (it.sigla ? 56 : 34)) escrever(--tam);
    linhas.forEach((t, j) => g.fillText(t, x + CW / 2, y + (it.sigla ? CH / 2 : 242) + (j - (linhas.length - 1) / 2) * tam * 1.12));
  }));
  return { cv, lin };
}

const rgb = css => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = css; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x / 255); };
const mod = (a, n) => ((a % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;

export const temWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/**
 * Cria a roleta num <canvas>. aneis: 'fora' (sempre) e 'dentro' (quando aberta).
 * aoMudar(anel, item) dispara a cada cartão que passa no topo; aoParar(anel, item), quando assenta;
 * aoTocar(anel, item), depois que o cartão tocado chega ao topo.
 */
export function criarRoleta(canvas, { reduzir = () => false, aoMudar, aoParar, aoTocar } = {}) {
  let gl = null, prog, loc, W = 0, H = 0, dpr = 1, quadro = 0, antes = 0, vivo = true, aberta = 0, alvoAberta = 0, cores = null, formas = {};
  const novo = () => ({ itens: [], n: 0, pos: 0, vel: 0, alvo: 0, topo: null, movendo: false, esc: 0, alvoEsc: 0, tex: null, lin: 1, tocado: null, versao: 0, fila: null });
  const A = { fora: novo(), dentro: novo() };

  function iniciar() {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('sem WebGL');
    prog = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(prog, sh); }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('roleta: ' + gl.getProgramInfoLog(prog));
    gl.useProgram(prog); loc = {};
    for (const u of ['uRot', 'uCentro', 'uTam', 'uTela', 'uUV', 'uTex', 'uAtivo', 'uApaga', 'uLinha', 'uFundo', 'uBorda', 'uBrilho']) loc[u] = gl.getUniformLocation(prog, u);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    // forma única (100 × 131); cada anel muda só a escala
    const m = malha(100, 131), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    [['aPos', 3, 0], ['aNor', 3, 12], ['aFace', 1, 24]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 28, o); });
    formas = { vao, n: m.idx.length };
  }

  function lerCores() {
    const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim();
    const escuro = s.colorScheme !== 'light', bg = v('--bg');
    // o painel do app pode ser transparente; o cartão precisa de cor cheia
    const css = { text: v('--text'), bg, panel: v('--panel2') || v('--panel-solid'), accent: v('--accent'), accentInk: v('--accent-ink') };
    cores = { css, fonte: v('--font') || 'sans-serif', fundo: rgb(bg), borda: escuro ? [.13, .125, .12] : [.62, .6, .57], brilho: escuro ? [.85, .82, .76] : [.42, .42, .42] };
  }

  async function pintar(a) {
    const vez = ++a.versao, { cv, lin } = await figuras(a.itens, cores.css, cores.fonte);
    if (!vivo || vez !== a.versao || gl.isContextLost()) return;
    if (a.tex) gl.deleteTexture(a.tex);
    a.tex = gl.createTexture(); a.lin = lin;
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    acordar();
  }

  // ---------- medidas ----------
  function medidas(nome) {
    const u = Math.min(W, H * .86), t = aberta;
    if (nome === 'fora') return { R: lerp(u * .375, u * .48, t), w: lerp(u * .165, u * .132, t), apaga: t * .5, z: -40 * t, salto: 1 - t * .8 };
    const s = A.dentro.esc; return { R: u * .262 * lerp(.4, 1, s), w: u * .12 * s, apaga: 0, z: 40, salto: 1 };
  }
  /** Posição de cada cartão: gira no plano da tela e vai "virando de lado" até ficar de perfil embaixo. */
  function cartoes(nome) {
    const a = A[nome], m = medidas(nome), passo = 2 * Math.PI / a.n, out = [];
    if (!a.n || m.w < 1) return out;
    for (let i = 0; i < a.n; i++) {
      let th = mod((i - a.pos) * passo + Math.PI, 2 * Math.PI) - Math.PI;
      const longe = Math.abs(th) / passo;
      th += Math.sign(th) * Math.min(1, longe) * passo * .6 * (1 - Math.abs(th) / Math.PI);   // abre espaço para o cartão do topo
      const frente = Math.max(0, 1 - longe), f = frente * frente * (3 - 2 * frente);
      const tau = Math.abs(th) / 2 * (1 - f), R = m.R + m.w * .16 * f * m.salto, esc = m.w / 100 * (1 + .24 * f * m.salto);
      const s = Math.sin(th), c = Math.cos(th), ct = Math.cos(tau), st = Math.sin(tau);
      out.push({ i, f, esc, apaga: m.apaga * (1 - f * .7), centro: [R * s, R * c, m.z + m.w * .5 * f], rot: [ct * c, -ct * s, -st, s, c, 0, st * c, -st * s, ct] });
    }
    return out;
  }

  function desenhar() {
    if (!gl || gl.isContextLost() || !W) return;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(loc.uTela, W, H);
    gl.uniform3fv(loc.uFundo, cores.fundo); gl.uniform3fv(loc.uBorda, cores.borda); gl.uniform3fv(loc.uBrilho, cores.brilho);
    for (const nome of ['fora', 'dentro']) {
      const a = A[nome]; if (!a.tex) continue;
      gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1f(loc.uLinha, .5);
      for (const c of cartoes(nome)) {
        const k = c.i % a.itens.length, du = 1 / COLS, dv = 1 / (a.lin * 2);
        gl.uniformMatrix3fv(loc.uRot, false, c.rot); gl.uniform3fv(loc.uCentro, c.centro); gl.uniform3f(loc.uTam, 100, 131, c.esc);
        gl.uniform4f(loc.uUV, (k % COLS) * du, Math.floor(k / COLS) * dv, du, dv);
        gl.uniform1f(loc.uAtivo, c.f); gl.uniform1f(loc.uApaga, c.apaga);
        gl.drawElements(gl.TRIANGLES, formas.n, gl.UNSIGNED_SHORT, 0);
      }
    }
  }

  // ---------- movimento ----------
  const itemNo = a => a.itens[mod(Math.round(a.pos), a.itens.length)];
  function passo(dt) {
    let ativo = false;
    const parado = reduzir();
    const chega = (x, y, v) => { const d = y - x; return parado || Math.abs(d) < .002 ? y : x + d * (1 - Math.exp(-v * dt)); };
    if (aberta !== alvoAberta) { aberta = chega(aberta, alvoAberta, 7); ativo = true; }
    for (const nome of ['fora', 'dentro']) {
      const a = A[nome]; if (!a.n) continue;
      if (a.esc !== a.alvoEsc) { a.esc = chega(a.esc, a.alvoEsc, a.alvoEsc ? 8 : 16); ativo = true; }
      if (a.esc === 0 && a.fila) { const f = a.fila; a.fila = null; colocar(a, f.itens, f.id); a.alvoEsc = 1; avisar(nome, a); ativo = true; continue; }
      if (a.arrasta) { avisar(nome, a); ativo = true; continue; }
      if (!a.movendo) continue;
      ativo = true;
      if (parado) { a.pos = a.alvo; a.vel = 0; }
      else for (let k = 0; k < 4; k++) { const h = dt / 4; a.vel += ((a.alvo - a.pos) * 60 - a.vel * 15) * h; a.pos += a.vel * h; }
      avisar(nome, a);
      if (Math.abs(a.alvo - a.pos) < .004 && Math.abs(a.vel) < .02) {
        a.pos = a.alvo = mod(a.alvo, a.n); a.vel = 0; a.movendo = false;
        const it = itemNo(a), foiToque = a.tocado; a.tocado = null;
        aoParar?.(nome, it); if (foiToque) aoTocar?.(nome, it);
      }
    }
    return ativo;
  }
  function avisar(nome, a) { const it = itemNo(a); if (it !== a.topo) { a.topo = it; aoMudar?.(nome, it); } }
  function laco(t) {
    quadro = 0; if (!vivo) return;
    const dt = Math.min(.04, (t - (antes || t - 16)) / 1000); antes = t;
    const mais = passo(dt); desenhar();
    if (mais) acordar(); else antes = 0;
  }
  function acordar() { if (!quadro && vivo) quadro = requestAnimationFrame(laco); }
  const irPara = (nome, i) => { const a = A[nome]; let d = mod(i - a.pos, a.n); if (d > a.n / 2) d -= a.n; a.alvo = Math.round(a.pos + d); a.movendo = true; acordar(); };

  function colocar(a, itens, id) {
    a.itens = itens; a.topo = null; a.tex = null;
    a.n = itens.length * Math.max(1, Math.round(22 / itens.length));   // repete os cartões até fechar o anel
    if (a.n < 16) a.n = itens.length * Math.ceil(16 / itens.length);
    a.pos = a.alvo = Math.max(0, itens.findIndex(x => x.id === id)); a.vel = 0; a.movendo = false; a.tocado = null;
    pintar(a);
  }

  // ---------- toque ----------
  const D = 1500, proj = (c, x, y) => { const X = x * c.esc, Y = y * c.esc, r = c.rot, z = r[2] * X + r[5] * Y + c.centro[2], k = D / (D - z); return [(r[0] * X + r[3] * Y + c.centro[0]) * k, (r[1] * X + r[4] * Y + c.centro[1]) * k]; };
  function achar(x, y) {
    let melhor = null;
    for (const nome of alvoAberta ? ['dentro', 'fora'] : ['fora']) {
      for (const c of cartoes(nome)) {
        const q = [[-50, -65], [50, -65], [50, 65], [-50, 65]].map(([a, b]) => proj(c, a, b));
        let s = 0; for (let i = 0; i < 4; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4]; if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0) s++; }
        const d = Math.hypot(c.centro[0] - x, c.centro[1] - y) - c.f * 1e3;
        if ((s === 4 || s === 0) && (!melhor || d < melhor.d)) melhor = { nome, i: c.i, d };
      }
      if (melhor) return melhor;
    }
    return null;
  }
  const ponto = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, r.height / 2 - (e.clientY - r.top)]; };
  let toque = null;
  const baixa = e => {
    if (e.button) return;
    const [x, y] = ponto(e), corte = (medidas('dentro').R + medidas('fora').R) / 2;
    toque = { id: e.pointerId, x0: x, y0: y, ang: Math.atan2(x, y), nome: alvoAberta && Math.hypot(x, y) < corte ? 'dentro' : 'fora', moveu: false, t: performance.now(), v: 0 };
  };
  const move = e => {
    const [x, y] = ponto(e);
    if (!toque || toque.id !== e.pointerId) { if (e.pointerType === 'mouse') canvas.style.cursor = achar(x, y) ? 'pointer' : 'grab'; return; }
    if (!toque.moveu) { if (Math.hypot(x - toque.x0, y - toque.y0) < 7) return; toque.moveu = true; toque.ang = Math.atan2(x, y); toque.t = performance.now(); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; A[toque.nome].arrasta = true; A[toque.nome].tocado = null; }
    const a = A[toque.nome], ang = Math.atan2(x, y); let d = ang - toque.ang; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    const t = performance.now(), dp = -d / (2 * Math.PI / a.n), dt = Math.max(1, t - toque.t) / 1000;
    a.pos += dp; toque.v = lerp(toque.v, dp / dt, .4); toque.ang = ang; toque.t = t; acordar();
  };
  const solta = e => {
    if (!toque || toque.id !== e.pointerId) return;
    const q = toque, a = A[q.nome]; toque = null; canvas.style.cursor = 'grab';
    if (q.moveu) {
      a.arrasta = false; const v = performance.now() - q.t > 90 ? 0 : Math.max(-60, Math.min(60, q.v));
      a.vel = v; a.alvo = Math.round(a.pos + v * .22); a.movendo = true; acordar();
    } else if (e.type === 'pointerup') { const c = achar(q.x0, q.y0); if (c) { A[c.nome].tocado = true; irPara(c.nome, c.i); } }
  };
  const perdeu = e => e.preventDefault();
  const voltou = () => { iniciar(); for (const a of [A.fora, A.dentro]) { a.tex = null; if (a.itens.length) pintar(a); } acordar(); };
  const eventos = [['pointerdown', baixa], ['pointermove', move], ['pointerup', solta], ['pointercancel', solta], ['webglcontextlost', perdeu], ['webglcontextrestored', voltou]];
  eventos.forEach(([n, f]) => canvas.addEventListener(n, f));
  const medir = () => { const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); if (quadro) cancelAnimationFrame(quadro); quadro = 0; desenhar(); acordar(); };

  iniciar(); lerCores(); canvas.style.cursor = 'grab';
  const obs = new ResizeObserver(medir); obs.observe(canvas);
  A.fora.esc = A.fora.alvoEsc = 1;

  return {
    /** Itens da roleta de fora; "entrada" faz a roleta chegar girando. */
    fora(itens, id, entrada) { colocar(A.fora, itens, id); if (entrada && !reduzir()) { A.fora.pos = A.fora.alvo - 7; A.fora.movendo = true; } avisar('fora', A.fora); acordar(); },
    /** Abre a roleta de dentro (ou troca os itens dela). */
    abrir(itens, id) {
      const a = A.dentro; alvoAberta = 1;
      if (a.esc > 0 && a.itens.length) { a.fila = { itens, id }; a.alvoEsc = 0; } else { colocar(a, itens, id); a.alvoEsc = 1; avisar('dentro', a); }
      acordar();
    },
    fechar() { alvoAberta = 0; A.dentro.alvoEsc = 0; A.dentro.fila = null; acordar(); },
    girar(nome, k) { const a = A[nome]; if (!a.n) return; a.alvo = Math.round(a.movendo ? a.alvo : a.pos) + k; a.movendo = true; acordar(); },
    /** Gira e para num cartão ao acaso. */
    sortear(nome) { const a = A[nome]; if (!a.n) return; a.alvo = Math.round(a.pos) + a.n + Math.floor(Math.random() * a.itens.length); a.movendo = true; acordar(); },
    cores() { lerCores(); for (const a of [A.fora, A.dentro]) if (a.itens.length) pintar(a); },
    /** Centro na tela do cartão que está no topo ou de um item (usado nos testes). */
    onde(nome, id) { const a = A[nome], c = cartoes(nome).filter(x => a.itens[x.i % a.itens.length].id === id).sort((x, y) => y.centro[1] - x.centro[1])[0]; if (!c) return null; const [x, y] = proj(c, 0, 0), r = canvas.getBoundingClientRect(); return { x: r.left + r.width / 2 + x, y: r.top + r.height / 2 - y }; },
    parada: () => !quadro,
    destruir() { vivo = false; if (quadro) cancelAnimationFrame(quadro); obs.disconnect(); eventos.forEach(([n, f]) => canvas.removeEventListener(n, f)); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
