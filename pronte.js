/* Avventure pronte: i PDF già preparati stanno in pronte/ cifrati (AES-GCM). La parola d'ordine non è scritta qui: la conosce solo il Master. */
export const elenco = async () => { const r = await fetch('pronte/indice.json', {cache: 'no-cache'}); if (!r.ok) throw new Error('indice'); return r.json(); };
const scarica = async (url, tot, passo) => {
  const r = await fetch(url); if (!r.ok) throw new Error('rete');
  if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const pz = []; let n = 0; for (const l = r.body.getReader(); ;) { const {done, value} = await l.read(); if (done) break; pz.push(value); n += value.length; passo(Math.min(1, n / tot)); }
  const u = new Uint8Array(n); let k = 0; for (const p of pz) { u.set(p, k); k += p.length; } return u;
};
const apri = async (u, giri, parola) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveKey']);
  const c = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: u.subarray(0, 16), iterations: giri}, k, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
  try { return await crypto.subtle.decrypt({name: 'AES-GCM', iv: u.subarray(16, 28)}, c, u.subarray(28)); } catch (_) { throw Object.assign(new Error('parola'), {parola: 1}); }
};
// un pacchetto piccolissimo per sapere subito se la parola d'ordine è giusta
export const verifica = async (giri, parola) => { const r = await fetch('pronte/prova.bin', {cache: 'no-cache'}); if (!r.ok) throw new Error('rete'); await apri(new Uint8Array(await r.arrayBuffer()), giri, parola); };
// torna un File PDF, oppure lancia un errore con .parola se la parola d'ordine non apre il pacco
export const prendi = async (f, giri, parola, passo) => {
  const u = await scarica(`pronte/${f.id}.bin?v=${f.v}`, f.peso, passo); return new File([await apri(u, giri, parola)], f.titolo.replace(/[·:/]/g, '-') + '.pdf', {type: 'application/pdf'});
};
