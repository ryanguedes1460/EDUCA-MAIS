// Link pessoal, de uso único, para a pessoa criar a própria senha (criar-senha.html#codigo).
import { derivarSenha } from './core/senha.js';

const $ = id => document.getElementById(id), form = $('form'), token = location.hash.slice(1);
const chamar = async corpo => {
  const r = await fetch('/auth/v1/convite', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, ...corpo }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || 'Não deu certo. Tente de novo.');
  return j;
};
const avisar = t => { $('aviso').textContent = t; $('aviso').hidden = !t; };

try {
  const { email, nome } = await chamar({});
  $('texto').textContent = `Olá, ${nome}! Escolha uma senha nova para a sua conta.`;
  form.email.value = email; form.hidden = false;
} catch (e) { $('texto').textContent = e instanceof TypeError ? 'Sem conexão. Confira a internet e abra o link de novo.' : e.message; }

form.ver.onchange = () => { form.senha.type = form.senha2.type = form.ver.checked ? 'text' : 'password'; };
form.onsubmit = async e => {
  e.preventDefault();
  const s = form.senha.value, botao = form.querySelector('button');
  if (s.length < 8 || !/[A-Za-z]/.test(s) || !/\d/.test(s)) return avisar('A senha precisa de pelo menos 8 caracteres, com letras e números.');
  if (s !== form.senha2.value) return avisar('As senhas não são iguais. Marque "Mostrar a senha" para conferir.');
  avisar(''); botao.disabled = true; botao.textContent = 'Salvando…';
  try {
    const password = await derivarSenha(form.email.value, s);
    await chamar({ password });
    // Entra com a senha nova; o app encontra esta mesma sessão ao abrir.
    const sb = window.supabase.createClient(location.origin, 'educa-mais', { auth: { storageKey: 'educa-mais-auth', detectSessionInUrl: false } });
    const { error } = await sb.auth.signInWithPassword({ email: form.email.value, password });
    location.replace(error ? '/#entrar' : '/#inicio');
  } catch (err) { avisar(err instanceof TypeError ? 'Sem conexão. Confira a internet e tente de novo.' : err.message); botao.disabled = false; botao.textContent = 'Salvar e entrar'; }
};
