// Administração: faculdades pedidas pelos assinantes do Meu Vestibular. Cada pedido tem prazo de um dia.
// "Preparar" escolhe de quais estilos de prova saem as questões dela; vale para todos que a escolherem.
import { html, setHTML, toast, formDialog, friendlyError, fmtDateTime } from '../core/util.js';
import { sb } from '../core/backend.js';
import { faculdades } from '../core/vestibular.js';
import { faculdade, siglaDe } from '../lib/vestibular.js';

async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }
const SITUACAO = { pronta: ['Pronta', 'good'], sem_material: ['Sem prova pública', ''] };

export function views(cat) {
  const estilos = cat.boards.filter(b => /^Estilo (?!concursos|seletivo)|^INEP \(ENEM\)/.test(b.name)).map(b => b.name).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return {
    async faculdades(box) {
      const draw = async () => {
        await faculdades().catch(() => {});
        const [pedidos, kits] = await Promise.all([q(sb.from('faculty_requests').select('faculdade, created_at, due_at').order('due_at').limit(1000)), q(sb.from('faculty_kits').select('faculdade, situacao, estilos, recado, updated_at').order('updated_at', { ascending: false }))]);
        const prontos = new Map(kits.map(k => [k.faculdade, k])), grupos = new Map();
        for (const p of pedidos) { const g = grupos.get(p.faculdade) || { id: p.faculdade, n: 0, prazo: p.due_at }; g.n++; grupos.set(p.faculdade, g); }
        const fila = [...grupos.values()].filter(g => !prontos.has(g.id)), nome = id => { const f = faculdade(id); return html`<b>${siglaDe(f)}</b>${siglaDe(f) !== f.nome ? html`<br><span class="muted small">${f.nome}</span>` : ''}<br><span class="muted small">${[f.cidade, f.uf].filter(Boolean).join(', ')}</span>`; };
        setHTML(box, html`<div class="stack"><div class="card stack"><h3>Pedidos esperando (${fila.length})</h3>
            <p class="small muted">A pessoa foi avisada de que as questões aparecem em até um dia. Se o prazo passar, ela fica com o treino geral (ENEM e estilo do estado) e o app diz isso a ela. Procure no edital quem faz a prova: a mesma banca costuma ter o mesmo estilo.</p>
            ${fila.length ? html`<div class="table-wrap"><table class="t"><thead><tr><th>Faculdade</th><th>Pessoas</th><th>Prazo</th><th>Ações</th></tr></thead><tbody>${fila.map(g => html`<tr><td>${nome(g.id)}</td><td class="num">${g.n}</td><td>${fmtDateTime(g.prazo)}<br>${Date.parse(g.prazo) < Date.now() ? html`<span class="chip bad">Passou</span>` : ''}</td>
              <td><button class="btn sm" type="button" data-action="preparar" data-id="${g.id}">Preparar</button> <button class="btn ghost sm" type="button" data-action="sem" data-id="${g.id}">Não há prova pública</button></td></tr>`)}</tbody></table></div>` : html`<p class="muted">Nenhum pedido esperando.</p>`}</div>
          ${kits.length ? html`<div class="card stack"><h3>Já respondidas</h3><div class="table-wrap"><table class="t"><thead><tr><th>Faculdade</th><th>Situação</th><th>Questões de</th><th>Ações</th></tr></thead><tbody>${kits.map(k => html`<tr><td>${nome(k.faculdade)}</td><td><span class="chip ${SITUACAO[k.situacao][1]}">${SITUACAO[k.situacao][0]}</span></td><td class="small">${k.estilos.join(', ') || 'ENEM e estilo do estado'}</td><td><button class="btn ghost sm" type="button" data-action="preparar" data-id="${k.faculdade}">Mudar</button></td></tr>`)}</tbody></table></div></div>` : ''}</div>`);
        box._kits = prontos;
      };
      const gravar = async linha => { try { await q(sb.from('faculty_kits').upsert(linha, { onConflict: 'faculdade' })); toast('Salvo. Quem pediu já vê a mudança.'); } catch (e) { toast(friendlyError(e), 4000); } draw(); };
      box._h = {
        async preparar(b) {
          const k = box._kits?.get(b.dataset.id);
          const d = await formDialog(`Preparar ${siglaDe(faculdade(b.dataset.id))}`, html`<p class="small muted">Marque os estilos que mais se parecem com a prova dela (até 10). Para questões escritas só para ela, cadastre em Questões com uma banca chamada "Estilo" e o nome dela, e marque aqui.</p>
            <div class="stack" style="max-height:40vh;overflow:auto">${estilos.map((e, i) => html`<label class="check"><input type="checkbox" name="e${i}" ${k?.estilos.includes(e) ? 'checked' : ''}> ${e}</label>`)}</div>
            <label class="f">Recado para quem escolheu (opcional)<textarea class="input" name="recado" maxlength="400" rows="2">${k?.recado || ''}</textarea></label>`);
          if (!d) return;
          const escolhidos = estilos.filter((_, i) => d.has('e' + i));
          if (!escolhidos.length || escolhidos.length > 10) return toast('Marque de 1 a 10 estilos.');
          await gravar({ faculdade: b.dataset.id, situacao: 'pronta', estilos: escolhidos, recado: String(d.get('recado') || '').trim() || null });
        },
        sem: b => gravar({ faculdade: b.dataset.id, situacao: 'sem_material', estilos: [], recado: null })
      };
      await draw();
    }
  };
}
