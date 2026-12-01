// Administração da Formação de Condutores (CNH): questões, materiais (resumos, aulas e regras por estado),
// regras da prova e referência das placas. Reaproveita o editor de questões e as políticas do banco:
// só quem tem content.manage grava questões e materiais; só settings.manage muda as regras da prova.
import { html, setHTML, $, toast, formDialog, confirmDialog, friendlyError, fmtDateTime, norm } from '../core/util.js';
import { sb } from '../core/backend.js';
import * as auth from '../core/auth.js';
import { editQuestion, STATUS_Q } from '../lib/editor-questao.js';
import PLACAS from '../data/placas-cnh.js';
import { AREA_CNH, KINDS, UFS, validarMaterial } from '../lib/condutores.js';

export const BANCA_CNH = 90;
const FONTE_AUTORAL = 'Questão autoral da Educa Mais · Formação de Condutores. Fundamento: (informe o artigo do CTB ou a resolução). Não é questão oficial do DETRAN nem do Banco Nacional de Questões da SENATRAN.';

async function q(promise) { const { data, error } = await promise; if (error) throw error; return data; }

export function views(cat) {
  const subs = () => cat.subjects.filter(s => s.area_id === AREA_CNH);
  const subName = id => cat.sub(id)?.name || '';
  return {
    async condutores(box, params) {
      let aba = ['questoes', 'materiais', 'regras', 'placas'].includes(params[0]) ? params[0] : 'questoes';
      const sec = async () => {
        setHTML(box, html`<div class="stack">
          <div class="card cnh-admin-head"><div><span class="eyebrow">Educa Mais — Formação de Condutores</span><h3>Conteúdo da área de Habilitação (CNH)</h3>
            <p class="small muted">Tudo aqui é autoral da Educa Mais. Questão de prova anterior do DETRAN só pode ser marcada como tal com a origem comprovada (escolha a instituição e informe na referência onde a prova foi publicada). Sempre informe o fundamento legal (CTB, resoluções do CONTRAN).</p></div></div>
          <div class="tabs" role="tablist">${[['questoes', 'Questões'], ['materiais', 'Resumos, aulas e regras'], ['regras', 'Regras da prova'], ['placas', 'Placas (imagens)']].map(([k, n]) => html`<button type="button" role="tab" aria-selected="${aba === k}" data-action="cnhTab" data-t="${k}">${n}</button>`)}</div>
          <div id="cnh-sec"></div></div>`);
        const el = $('#cnh-sec', box);
        try { await secoes[aba](el); } catch (e) { console.error(e); setHTML(el, html`<p class="err">${friendlyError(e)}</p>`); }
      };
      const secoes = {
        async questoes(el) {
          if (!subs().length) { setHTML(el, html`<div class="card"><p>A área de Formação de Condutores ainda não está instalada no servidor.</p><p class="small muted">Rode a migração <span class="mono">20261202001500_formacao_condutores.sql</span> e depois <span class="mono">banco-de-questoes/condutores-01.sql</span> no SQL Editor do Supabase.</p></div>`); return; }
          const f = box._cnhF || (box._cnhF = { s: '', subject: '', status: '' });
          let query = sb.from('questions').select('id, code, statement, subject_id, topic_id, difficulty, status, board_id, source, updated_at').in('subject_id', subs().map(s => s.id)).order('code').limit(1000);
          if (f.subject) query = query.eq('subject_id', +f.subject);
          if (f.status) query = query.eq('status', f.status);
          if (f.s) query = query.textSearch('search', f.s.split(/\s+/).filter(Boolean).map(w => norm(w)).join(' & '), { config: 'portuguese' });
          const rows = await q(query);
          const total = {}; rows.forEach(r => total[r.subject_id] = (total[r.subject_id] || 0) + 1);
          const origem = r => r.board_id === BANCA_CNH || /autoral/i.test(r.source || '') ? ['Autoral', ''] : ['Prova anterior', 'warn'];
          setHTML(el, html`<div class="stack"><div class="row between"><form class="row" id="cnhqf">
              <input class="input" name="s" type="search" placeholder="Palavra-chave" value="${f.s}" style="max-width:200px">
              <select class="input" name="subject" style="max-width:220px" aria-label="Assunto"><option value="">Todos os assuntos</option>${subs().map(s => html`<option value="${s.id}" ${String(f.subject) === String(s.id) ? 'selected' : ''}>${s.name}</option>`)}</select>
              <select class="input" name="status" style="max-width:150px" aria-label="Situação"><option value="">Todas</option>${Object.entries(STATUS_Q).map(([k, v]) => html`<option value="${k}" ${f.status === k ? 'selected' : ''}>${v}</option>`)}</select>
              <button class="btn ghost" type="submit">Filtrar</button></form>
              <button class="btn" type="button" data-action="cnhNewQ">Nova questão de CNH</button></div>
            <div class="row small" style="flex-wrap:wrap;gap:6px">${subs().map(s => html`<span class="chip">${s.name}: ${total[s.id] || 0}</span>`)}</div>
            <div class="table-wrap card" style="padding:0"><table class="t"><thead><tr><th>Código</th><th>Enunciado</th><th>Assunto</th><th>Origem</th><th>Situação</th><th></th></tr></thead><tbody>
            ${rows.map(r => { const [o, c] = origem(r); return html`<tr><td class="mono small">${r.code || ''}</td><td>${r.statement.replace(/!\[[^\]]*\]\([^)]*\)/g, '[placa]').slice(0, 120)}${r.statement.length > 120 ? '…' : ''}</td>
              <td class="small">${subName(r.subject_id)}</td><td><span class="chip ${c}">${o}</span></td>
              <td><span class="chip ${r.status === 'published' ? 'good' : r.status === 'archived' ? '' : 'warn'}">${STATUS_Q[r.status]}</span></td>
              <td><button class="btn ghost sm" type="button" data-action="cnhEditQ" data-id="${r.id}">Editar</button></td></tr>`; })}
            </tbody></table></div>${rows.length >= 1000 ? html`<p class="muted small">Mostrando as primeiras 1000. Use os filtros.</p>` : ''}
            <p class="small muted">Para usar a imagem de uma placa no enunciado ou nas alternativas, veja a aba "Placas (imagens)". Para tirar uma questão do ar sem perder as respostas dos alunos, arquive-a no editor.</p></div>`);
          $('#cnhqf', el).onsubmit = e => { e.preventDefault(); const fm = e.target; box._cnhF = { s: fm.s.value.trim(), subject: fm.subject.value, status: fm.status.value }; sec(); };
        },

        async materiais(el) {
          const f = box._cnhM || (box._cnhM = { kind: '', subject: '' });
          let query = sb.from('driver_materials').select('*').order('kind').order('subject_id').order('position');
          if (f.kind) query = query.eq('kind', f.kind);
          if (f.subject) query = query.eq('subject_id', +f.subject);
          const rows = await q(query);
          box._cnhRows = rows;
          setHTML(el, html`<div class="stack"><div class="row between"><form class="row" id="cnhmf">
              <select class="input" name="kind" style="max-width:220px" aria-label="Tipo"><option value="">Todos os tipos</option>${Object.entries(KINDS).map(([k, v]) => html`<option value="${k}" ${f.kind === k ? 'selected' : ''}>${v}</option>`)}</select>
              <select class="input" name="subject" style="max-width:220px" aria-label="Assunto"><option value="">Todos os assuntos</option>${subs().map(s => html`<option value="${s.id}" ${String(f.subject) === String(s.id) ? 'selected' : ''}>${s.name}</option>`)}</select>
              <button class="btn ghost" type="submit">Filtrar</button></form>
              <button class="btn" type="button" data-action="cnhNewM">Novo material</button></div>
            <div class="table-wrap card" style="padding:0"><table class="t"><thead><tr><th>Ordem</th><th>Título</th><th>Tipo</th><th>Assunto / estado</th><th>Conferido em</th><th>Situação</th><th></th></tr></thead><tbody>
            ${rows.map((m, i) => html`<tr><td><div class="row" style="gap:2px;flex-wrap:nowrap"><span class="num">${m.position}</span><button class="btn ghost sm" type="button" data-action="cnhMove" data-id="${m.id}" data-d="-1" aria-label="Subir ${m.title}" ${i && rows[i - 1].kind === m.kind && rows[i - 1].subject_id === m.subject_id ? '' : 'disabled'}>↑</button><button class="btn ghost sm" type="button" data-action="cnhMove" data-id="${m.id}" data-d="1" aria-label="Descer ${m.title}" ${rows[i + 1] && rows[i + 1].kind === m.kind && rows[i + 1].subject_id === m.subject_id ? '' : 'disabled'}>↓</button></div></td>
              <td><b>${m.title}</b>${m.legal_basis ? html`<br><span class="muted small">${m.legal_basis}</span>` : ''}</td><td class="small">${KINDS[m.kind]}</td>
              <td class="small">${m.subject_id ? subName(m.subject_id) : 'Geral'}${m.uf ? ` · ${m.uf}` : m.kind === 'regra_estadual' ? ' · Nacional' : ''}</td>
              <td class="small">${m.reviewed_at || '–'}</td>
              <td><span class="chip ${m.status === 'published' ? 'good' : m.status === 'archived' ? '' : 'warn'}">${STATUS_Q[m.status]}</span></td>
              <td><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn ghost sm" type="button" data-action="cnhEditM" data-id="${m.id}">Editar</button><button class="btn ghost sm" type="button" data-action="cnhToggleM" data-id="${m.id}">${m.status === 'published' ? 'Arquivar' : 'Publicar'}</button><button class="btn ghost sm" type="button" data-action="cnhDelM" data-id="${m.id}" aria-label="Excluir ${m.title}">Excluir</button></div></td></tr>`)}
            </tbody></table></div>
            <p class="small muted">O texto aceita títulos (#), listas (-), negrito (**texto**), tabelas e imagens de placas. Alterações publicadas chegam aos alunos na próxima sincronização.</p></div>`);
          $('#cnhmf', el).onsubmit = e => { e.preventDefault(); const fm = e.target; box._cnhM = { kind: fm.kind.value, subject: fm.subject.value }; sec(); };
        },

        async regras(el) {
          const row = (await q(sb.from('app_settings').select('*').eq('key', 'cnh_regras')))[0];
          const r = row?.value || {};
          const pode = auth.can('settings.manage');
          setHTML(el, html`<form class="card stack" id="cnhrf" style="max-width:640px"><h3>Regras da prova teórica (nacional)</h3>
            <p class="small muted">Usadas no simulado completo e no resultado (aprovado ou não). Confira sempre a norma em vigor antes de mudar.${row?.updated_at ? ` Alterado em ${fmtDateTime(row.updated_at)}.` : ''}</p>
            ${row ? '' : html`<p class="err">A configuração cnh_regras não existe no servidor. Rode a migração da Formação de Condutores.</p>`}
            <div class="form-grid"><label class="f">Questões na prova<input class="input" type="number" name="questoes" min="5" max="100" required value="${r.questoes ?? 30}"></label>
            <label class="f">Acertos mínimos<input class="input" type="number" name="acertos" min="1" max="100" required value="${r.acertos ?? 20}"></label>
            <label class="f">Tempo mínimo (minutos)<input class="input" type="number" name="minutos" min="5" max="600" required value="${r.minutos ?? 60}"></label>
            <label class="f">Alternativas por questão<input class="input" type="number" name="alternativas" min="2" max="5" required value="${r.alternativas ?? 4}"></label></div>
            <label class="f">Fonte (norma)<input class="input" name="fonte" maxlength="300" required value="${r.fonte || ''}"></label>
            <label class="f">Conferido em<input class="input" type="date" name="conferido_em" required value="${r.conferido_em || ''}"></label>
            <p class="err" data-e hidden></p>
            ${pode ? html`<div><button class="btn" type="submit" ${row ? '' : 'disabled'}>Salvar regras</button></div>` : html`<p class="small muted">Só quem pode alterar as configurações globais muda estas regras.</p>`}</form>`);
          $('#cnhrf', el).onsubmit = async e => {
            e.preventDefault(); const fm = e.target, err = fm.querySelector('[data-e]');
            const v = { questoes: +fm.questoes.value, acertos: +fm.acertos.value, minutos: +fm.minutos.value, alternativas: +fm.alternativas.value, fonte: fm.fonte.value.trim(), conferido_em: fm.conferido_em.value };
            if (v.acertos > v.questoes) { err.textContent = 'Os acertos mínimos não podem passar do número de questões.'; err.hidden = false; return; }
            const { error } = await sb.from('app_settings').update({ value: v }).eq('key', 'cnh_regras');
            if (error) { err.textContent = friendlyError(error); err.hidden = false; return; }
            toast('Regras salvas'); sec();
          };
        },

        async placas(el) {
          setHTML(el, html`<div class="stack"><p class="small muted">Placas desenhadas pela Educa Mais (não são cópia de imagens oficiais). Para mostrar uma placa no enunciado ou numa alternativa, copie o código ao lado dela e cole no texto da questão ou do material.</p>
            <div class="placas-grid">${PLACAS.map(p => html`<div class="card placa-card"><img src="conteudo/placas/${p.file}.svg" alt="${p.name}" loading="lazy"><b class="small">${p.code} · ${p.name}</b><code class="mono small" style="word-break:break-all">![${p.code}](conteudo/placas/${p.file}.svg)</code></div>`)}</div></div>`);
        }
      };

      const formMaterial = async m => {
        const ufSel = m?.uf || '';
        const fd = await formDialog(m ? 'Editar material' : 'Novo material', html`<div class="stack">
          <div class="form-grid"><label class="f">Tipo<select class="input" name="kind">${Object.entries(KINDS).map(([k, v]) => html`<option value="${k}" ${(m?.kind || 'resumo') === k ? 'selected' : ''}>${v}</option>`)}</select></label>
          <label class="f">Assunto<select class="input" name="subject_id"><option value="">Geral (todos os assuntos)</option>${subs().map(s => html`<option value="${s.id}" ${m?.subject_id === s.id ? 'selected' : ''}>${s.name}</option>`)}</select></label>
          <label class="f">Estado (só para regra estadual)<select class="input" name="uf"><option value="">Nacional</option>${UFS.map(u => html`<option value="${u}" ${ufSel === u ? 'selected' : ''}>${u}</option>`)}</select></label>
          <label class="f">Situação<select class="input" name="status">${Object.entries(STATUS_Q).map(([k, v]) => html`<option value="${k}" ${(m?.status || 'draft') === k ? 'selected' : ''}>${v}</option>`)}</select></label></div>
          <label class="f">Título<input class="input" name="title" required maxlength="160" value="${m?.title || ''}"></label>
          <label class="f">Resumo curto (aparece na lista)<input class="input" name="summary" maxlength="600" value="${m?.summary || ''}"></label>
          <label class="f">Texto (resumo, aula ou regra)<textarea class="input" name="body" rows="12" maxlength="60000">${m?.body || ''}</textarea></label>
          <div class="form-grid"><label class="f">Fundamento legal<input class="input" name="legal_basis" maxlength="300" placeholder="ex.: CTB, arts. 26 a 67" value="${m?.legal_basis || ''}"></label>
          <label class="f">Link da fonte oficial (https://)<input class="input" name="source_url" maxlength="500" placeholder="https://www.gov.br/transportes/..." value="${m?.source_url || ''}"></label>
          <label class="f">Vídeo (https://, opcional)<input class="input" name="video_url" maxlength="500" value="${m?.video_url || ''}"></label>
          <label class="f">Duração (minutos)<input class="input" type="number" name="duration_min" min="1" max="600" value="${m?.duration_min ?? ''}"></label>
          <label class="f">Conferido com a lei em<input class="input" type="date" name="reviewed_at" value="${m?.reviewed_at || new Date().toISOString().slice(0, 10)}"></label>
          <label class="f">Ordem<input class="input" type="number" name="position" min="0" max="9999" value="${m?.position ?? 0}"></label></div></div>`,
        { ok: 'Salvar', validate: fd => validarMaterial(lerMaterial(fd)) });
        if (!fd) return;
        const data = lerMaterial(fd);
        const { error } = m ? await sb.from('driver_materials').update(data).eq('id', m.id) : await sb.from('driver_materials').insert(data);
        if (error) return toast(friendlyError(error));
        toast('Material salvo'); sec();
      };
      const achar = id => (box._cnhRows || []).find(r => r.id === id);

      box._h = {
        cnhTab: b => { aba = b.dataset.t; history.replaceState(null, '', `#admin/condutores/${aba}`); sec(); },
        cnhNewQ: async () => {
          const f = box._cnhF || {};
          if (await editQuestion({ cat, staff: true, base: { level: 'cnh', board_id: BANCA_CNH, year: new Date().getFullYear(), subject_id: +f.subject || subs()[0]?.id, source: FONTE_AUTORAL } })) sec();
        },
        cnhEditQ: async b => { if (await editQuestion({ id: b.dataset.id, cat, staff: true })) sec(); },
        cnhNewM: () => formMaterial(null),
        cnhEditM: b => formMaterial(achar(b.dataset.id)),
        async cnhToggleM(b) {
          const m = achar(b.dataset.id); if (!m) return;
          const { error } = await sb.from('driver_materials').update({ status: m.status === 'published' ? 'archived' : 'published' }).eq('id', m.id);
          if (error) return toast(friendlyError(error));
          toast(m.status === 'published' ? 'Material arquivado' : 'Material publicado'); sec();
        },
        async cnhDelM(b) {
          const m = achar(b.dataset.id); if (!m) return;
          if (!(await confirmDialog(`Excluir "${m.title}" definitivamente? Se quiser só tirar do ar, use Arquivar.`, { ok: 'Excluir', danger: true }))) return;
          const { error } = await sb.from('driver_materials').delete().eq('id', m.id);
          if (error) return toast(friendlyError(error));
          toast('Material excluído'); sec();
        },
        async cnhMove(b) {
          const rows = box._cnhRows || [], i = rows.findIndex(r => r.id === b.dataset.id), j = i + +b.dataset.d;
          const a = rows[i], c = rows[j]; if (!a || !c) return;
          // Troca as posições; se forem iguais, separa para a ordem ficar estável
          const pa = c.position === a.position ? a.position + +b.dataset.d : c.position, pc = a.position;
          const r1 = await sb.from('driver_materials').update({ position: pa }).eq('id', a.id);
          const r2 = await sb.from('driver_materials').update({ position: pc }).eq('id', c.id);
          if (r1.error || r2.error) return toast(friendlyError(r1.error || r2.error));
          sec();
        }
      };
      await sec();
    }
  };
}

/** Lê o formulário de material num objeto pronto para gravar. */
export function lerMaterial(fd) {
  const s = k => String(fd.get(k) ?? '').trim();
  const n = k => s(k) === '' ? null : Number(s(k));
  return { kind: s('kind'), subject_id: n('subject_id'), uf: s('uf') || null, status: s('status') || 'draft', title: s('title'), summary: s('summary') || null, body: String(fd.get('body') ?? ''),
    legal_basis: s('legal_basis') || null, source_url: s('source_url') || null, video_url: s('video_url') || null, duration_min: n('duration_min'), reviewed_at: s('reviewed_at') || null, position: n('position') ?? 0 };
}
