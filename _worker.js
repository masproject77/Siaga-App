// Perantara SIAGA: meneruskan permintaan ke Apps Script beserta IP asli pengguna
const TUJUAN = 'https://script.google.com/macros/s/AKfycbz5U9eNaG8ebcrGWBumj8xWMAwZBbyL3jYRLG-RMfCYMVkNwpnOO6IYHXKGbYmAjoNb/exec';
const json = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ok: false, msg: 'Metode tidak diizinkan'}, 405);
    const ip = req.headers.get('CF-Connecting-IP') || '';
    if (String(env.BLOKIR_IP || '').split(',').map(x => x.trim()).includes(ip)) return json({ok: false, busy: true, msg: 'Akses diblokir'});
    // Tanpa JSON.parse agar hemat CPU (paket gratis: 10 ms): data tambahan disisipkan di akhir
    const t = (await req.text()).trim();
    if (t.length > 8000000) return json({ok: false, msg: 'Data terlalu besar'});
    if (t[0] !== '{' || t[t.length - 1] !== '}' || t.length < 3) return json({ok: false, msg: 'Permintaan tidak valid'});
    // kunci kembar: yang terakhir menang, jadi _ip dan _kunci dari pengguna selalu tertimpa
    const body = t.slice(0, -1) + ',"_ip":' + JSON.stringify(ip) + ',"_kunci":' + JSON.stringify(env.KUNCI_PROXY || '') + '}';
    try {
      const r = await fetch(TUJUAN, {method: 'POST', body, redirect: 'follow'});
      if (!r.ok || !String(r.headers.get('content-type')).includes('json')) throw 0;
      return new Response(r.body, {headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});
    } catch (e) { return json({ok: false, busy: true, msg: 'Server tidak merespons'}); }
  }
};
