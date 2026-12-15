// Pix "copia e cola" (BR Code estático, padrão EMV do Banco Central) para pagar as assinaturas.
// Lógica pura, testada em tests/unidade. O QR Code é desenhado em js/app/telas/planos.js.

const campo = (id, valor) => { const v = String(valor); return id + String(v.length).padStart(2, '0') + v; };

/** Tira acentos e símbolos que o BR Code não aceita e corta no tamanho máximo. */
export const limpar = (s, max) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^A-Za-z0-9 .,\-]/g, '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, max);

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(texto) {
  let crc = 0xffff;
  for (const ch of new TextEncoder().encode(texto)) {
    crc ^= ch << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Normaliza a chave: telefone ganha +55, CPF/CNPJ ficam só com números. */
export function normalizarChave(chave) {
  const c = String(chave ?? '').trim();
  if (/@/.test(c) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c;
  if (/^\+/.test(c)) return '+' + c.replace(/\D/g, '');
  return c.replace(/[.\-/\s()]/g, '');
}

/**
 * Monta o código Pix copia e cola.
 * @param {{chave:string, nome:string, cidade:string, valorCentavos?:number, txid?:string, descricao?:string}} p
 */
export function brCode({ chave, nome, cidade, valorCentavos, txid = '***', descricao = '' }) {
  const k = normalizarChave(chave);
  if (!k) throw new Error('Chave Pix vazia.');
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', k) + (descricao ? campo('02', limpar(descricao, 40)) : '');
  const id = /^[A-Za-z0-9]{1,25}$/.test(txid) ? txid : '***';
  let s = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986')
    + (valorCentavos ? campo('54', (valorCentavos / 100).toFixed(2)) : '')
    + campo('58', 'BR') + campo('59', limpar(nome, 25) || 'EDUCA MAIS') + campo('60', limpar(cidade, 15) || 'BRASIL')
    + campo('62', campo('05', id)) + '6304';
  return s + crc16(s);
}

/** Reais a partir de centavos, no formato brasileiro. */
export const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
