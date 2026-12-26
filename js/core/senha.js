// A senha digitada nunca sai do aparelho: o que vai para o servidor é um código calculado a partir dela.
// O cálculo é lento de propósito (600 mil voltas), para que ninguém consiga testar senhas em massa.
// O servidor guarda só um resumo desse código (servidor/contas.js).
// Atenção: mudar qualquer coisa aqui invalida todas as senhas. Se precisar, crie uma versão "v2".
const VOLTAS = 600000;
export async function derivarSenha(email, senha) {
  const txt = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', txt.encode(String(senha).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: VOLTAS, salt: txt.encode('educa-mais:' + String(email).trim().toLowerCase()) }, chave, 256);
  return 'v1.' + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
/** Senha provisória fácil de ditar: sem letras e números que se confundem. */
export function senhaProvisoria() {
  const letras = 'abcdefghjkmnpqrstuvwxyz', numeros = '23456789';
  const um = s => { const n = new Uint32Array(1); do crypto.getRandomValues(n); while (n[0] >= 4294967296 - 4294967296 % s.length); return s[n[0] % s.length]; };
  const bloco = (s, n) => Array.from({ length: n }, () => um(s)).join('');
  return `${bloco(letras, 4)}-${bloco(numeros, 4)}-${bloco(letras, 4)}`;
}
