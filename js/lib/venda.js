// Venda dos planos pelo WhatsApp: o site mostra os valores e abre a conversa com o plano escolhido já escrito.
// Lógica pura, testada em tests/unidade.

/** Reais a partir de centavos, no formato brasileiro. */
export const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Número com país (55) para o wa.me, ou null se faltar o DDD ou o 9 do celular. Telefone fixo (WhatsApp Business) também vale. */
export function numeroWhats(valor) {
  let n = String(valor ?? '').replace(/\D/g, '');
  if (n.length >= 12 && n.startsWith('55')) n = n.slice(2);
  return /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(n) ? '55' + n : null;
}

/** Link que abre o WhatsApp de quem vende com a mensagem pronta (ou null, sem número válido). */
export function linkWhats(numero, texto) {
  const n = numeroWhats(numero);
  return n && `https://wa.me/${n}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
}

/** Mensagem do pedido. "conta" (nome e e-mail) só vai quando a pessoa já entrou. */
export function mensagemPlano({ plano, preco, tempo, conta }) {
  return `Olá! Quero assinar o plano ${plano} do Educa Mais${preco ? ` (${preco.replace(/\u00a0/g, ' ')}, ${tempo})` : ''}.` + (conta ? `\nMinha conta: ${conta}` : '');
}
