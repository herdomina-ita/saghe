/* Avventure pronte: i PDF già preparati stanno in pronte/ cifrati (AES-GCM). La parola d'ordine non è scritta qui: la conosce solo il Master. */
export const elenco = async () => { const r = await fetch('pronte/indice.json', {cache: 'no-cache'}); if (!r.ok) throw new Error('indice'); return r.json(); };
const scarica = async (url, tot, passo) => {
  const r = await fetch(url); if (!r.ok) throw new Error('rete');
  if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const pz = []; let n = 0; for (const l = r.body.getReader(); ;) { const {done, value} = await l.read(); if (done) break; pz.push(value); n += value.length; passo(Math.min(1, n / tot)); }
  const u = new Uint8Array(n); let k = 0; for (const p of pz) { u.set(p, k); k += p.length; } return u;
};
// torna un File PDF, oppure lancia un errore con .parola se la parola d'ordine non apre il pacco
export const prendi = async (a, giri, parola, passo) => {
  const u = await scarica(`pronte/${a.id}.bin?v=${a.v}`, a.peso, passo);
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveKey']);
  const c = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: u.subarray(0, 16), iterations: giri}, k, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
  let b; try { b = await crypto.subtle.decrypt({name: 'AES-GCM', iv: u.subarray(16, 28)}, c, u.subarray(28)); } catch (_) { throw Object.assign(new Error('parola'), {parola: 1}); }
  return new File([b], a.titolo + '.pdf', {type: 'application/pdf'});
};
