// Educa Mais · Função "sala-video": entrega a "chave de entrada" (token) da videochamada de uma sala.
// Só quem participa da sala recebe o token, e o nome mostrado na chamada é o nome da conta.
// Segredos (Supabase > Edge Functions > Secrets):
//   LIVEKIT_URL         ex.: wss://educa-mais-xxxx.livekit.cloud
//   LIVEKIT_API_KEY     "API Key" do projeto no LiveKit Cloud
//   LIVEKIT_API_SECRET  "API Secret" do projeto no LiveKit Cloud (nunca vai para o site)
// SUPABASE_URL e SUPABASE_ANON_KEY já existem em toda função do Supabase.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const b64url = (data: Uint8Array | string) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Assina o token de acesso do LiveKit (JWT HS256), sem bibliotecas externas. */
async function livekitToken(key: string, secret: string, claims: Record<string, unknown>) {
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(claims));
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${head}.${body}`)));
  return `${head}.${body}.${b64url(sig)}`;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const LK_URL = Deno.env.get('LIVEKIT_URL') || '';
  const LK_KEY = Deno.env.get('LIVEKIT_API_KEY') || '';
  const LK_SECRET = Deno.env.get('LIVEKIT_API_SECRET') || '';
  if (!LK_URL || !LK_KEY || !LK_SECRET) return json({ error: 'A videochamada ainda não foi configurada pela administração.', code: 'nao_configurado' }, 503);

  const auth = req.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return json({ error: 'Entre na sua conta.' }, 401);

  let room = '';
  try { room = String((await req.json())?.room || ''); } catch { /* corpo inválido */ }
  if (!/^[0-9a-f-]{36}$/i.test(room)) return json({ error: 'Sala inválida.' }, 400);

  // Pergunta ao banco, como o próprio aluno, se ele participa da sala (as regras de acesso valem aqui).
  const SB_URL = Deno.env.get('SUPABASE_URL')!;
  const SB_ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
  const headers = { Authorization: auth, apikey: SB_ANON, 'Content-Type': 'application/json' };
  const [uRes, dRes] = await Promise.all([
    fetch(`${SB_URL}/auth/v1/user`, { headers }),
    fetch(`${SB_URL}/rest/v1/rpc/room_detail`, { method: 'POST', headers, body: JSON.stringify({ p_room: room }) })
  ]);
  if (!uRes.ok) return json({ error: 'Sessão expirada. Entre de novo.' }, 401);
  const user = await uRes.json();
  if (!dRes.ok) {
    const e = await dRes.json().catch(() => ({}));
    return json({ error: e?.message || 'Você não participa desta sala.' }, 403);
  }
  const sala = await dRes.json();
  if (sala?.archived) return json({ error: 'Esta sala foi encerrada.' }, 403);
  const me = (sala?.members || []).find((m: { id: string }) => m.id === user.id);
  if (!me) return json({ error: 'Você não participa desta sala.' }, 403);

  const now = Math.floor(Date.now() / 1000);
  const token = await livekitToken(LK_KEY, LK_SECRET, {
    iss: LK_KEY,
    sub: user.id,
    name: String(me.display_name || 'Estudante').slice(0, 60),
    nbf: now - 10,
    exp: now + 3 * 3600,
    metadata: JSON.stringify({ handle: me.handle || null }),
    video: { room: `sala-${room}`, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true }
  });
  return json({ url: LK_URL, token, room: `sala-${room}` });
});
