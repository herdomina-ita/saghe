/* Avventure mandate da un diario all'altro: un pacco solo (copertine, PDF, testi) diviso in pezzi nella casella di chi riceve.
   I pezzi si cancellano appena l'avventura è entrata nell'altro diario. */
const PEZZO = 700000; export const MASSIMO = 150 * 1048576;
export const mailOk = m => /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(m);
// errori di battitura comuni: lettere accentate dalla tastiera, gmail scritto male
export const correggi = m => { const [u, d] = String(m).trim().toLowerCase().replace(/\s+/g, '').split('@'); if (!d) return null; const p = d.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.-]/g, '');
  const g = /^(g?m?a?i?l|gmai|gmial|gmali|gmaill|gnail|gmsil|gmal|igmail|gmail)\.(com|co|cm|con|it|om)$/.test(p) && p !== 'gmail.com' ? 'gmail.com' : p; const n = u.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '@' + g; return n !== m && mailOk(n) ? n : null; };
const gz = async (u, verso) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(verso ? new CompressionStream('gzip') : new DecompressionStream('gzip'))).arrayBuffer());
const nid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

/* pacco: [lunghezza dell'indice][indice json][dati uno dopo l'altro] */
export const fai = async (s, volumi, note, uno) => {
  const pezzi = []; let k = 0; const metti = b => { if (!b) return null; const u = b instanceof Uint8Array ? b : new Uint8Array(b); pezzi.push(u); const r = [k, u.length]; k += u.length; return r; };
  // parte solo l'avventura: non il punto a cui sei arrivato, le spunte e i segnalibri
  const sch = {}; for (const [t, o] of Object.entries(s.sch || {})) { sch[t] = {}; for (const [c, x] of Object.entries(o)) { const {fatto, ...y} = x; if (Object.keys(y).length) sch[t][c] = y; } }
  const I = {v: 1, saga: {titolo: s.titolo, edizione: s.edizione, livelli: s.livelli, descr: s.descr, pref: s.pref || '', sch}, cop: metti(s.cop), volumi: [], note: note.map(n => ({data: n.data, titolo: n.titolo, testo: n.testo, pag: n.pag, vol: volumi.findIndex(v => v.id === n.volId), creata: n.creata}))};
  for (const v of volumi) { const {id, sagaId, cop, pagina, frac, letto, segnalibri, ocrN, aggiunto, ...m} = v, t = await uno('testi', id) || {p: []}; I.volumi.push({m, cop: metti(cop), file: metti((await uno('file', id)).buf), testi: metti(await gz(new TextEncoder().encode(JSON.stringify({p: t.p, o: t.o})), true))}); }
  const h = new TextEncoder().encode(JSON.stringify(I)), o = new Uint8Array(4 + h.length + k); new DataView(o.buffer).setUint32(0, h.length); o.set(h, 4); let q = 4 + h.length; for (const u of pezzi) { o.set(u, q); q += u.length; } return o;
};
// quello che arriva da fuori non è fidato: solo i campi noti, numeri dove servono numeri, niente segni di codice nei testi
const NUM = new Set(['n', 'p', 'l', 'ordine', 'scan', 'tv', 'ocrV', 'peso', 'imp', 'via', 'si', 'pag', 'mappa']);
const netto = (x, k) => Array.isArray(x) ? x.slice(0, 5000).map(y => netto(y)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([c, y]) => [c.replace(/[<>"&]/g, ''), netto(y, c)])) : NUM.has(k) ? +x || 0 : typeof x === 'number' || x === null ? x : String(x ?? '').replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
const scegli = (o, K) => netto(Object.fromEntries(K.filter(k => o[k] !== undefined).map(k => [k, o[k]])));
/* dal pacco ai documenti del diario, tutti con un nome nuovo: non toccano le avventure che ci sono già */
export const apri = async (u, stato) => {
  const n = new DataView(u.buffer, u.byteOffset).getUint32(0), I = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), b0 = 4 + n, pr = r => r ? u.slice(b0 + r[0], b0 + r[0] + r[1]) : null, buf = r => r ? pr(r).buffer : null, ora = Date.now();
  const s = {id: nid(), stato, creata: ora, cop: buf(I.cop)}, S = (x, d = '') => typeof x === 'string' ? x : d; for (const k of ['titolo', 'edizione', 'livelli', 'descr', 'pref']) s[k] = S(I.saga[k]).slice(0, 20000); s.titolo ||= 'Avventura ricevuta'; if (I.saga.sch && typeof I.saga.sch === 'object') s.sch = Object.fromEntries(['personaggi', 'luoghi', 'missioni', 'oggetti', 'tesori', 'nomi', 'scontri', 'mappe'].filter(t => I.saga.sch[t] && typeof I.saga.sch[t] === 'object').map(t => [t, netto(I.saga.sch[t])]));
  for (const k of ['titolo', 'edizione', 'livelli', 'descr', 'pref']) s[k] = netto(s[k]);
  const M = [['saghe', s]], ids = []; let i = 0;
  for (const v of I.volumi) { const id = nid(), t = ora + i++; ids.push(id); const m = scegli(v.m, ['titolo', 'tipo', 'ordine', 'scan', 'ocrV', 'n', 'peso', 'misure', 'indice', 'tv', 'mappa']), te = JSON.parse(new TextDecoder().decode(await gz(pr(v.testi), false))); if (new TextDecoder('latin1').decode(pr(v.file).subarray(0, 1024)).indexOf('%PDF') < 0) throw new Error('non è un PDF');
    M.push(['volumi', {...m, ...(m.tv ? {tv: t} : {}), id, sagaId: s.id, aggiunto: t, pagina: 1, frac: 0, letto: 0, segnalibri: [], cop: buf(v.cop)}], ['file', {id, buf: buf(v.file)}], ['testi', {id, p: (te.p || []).map(String), ...(te.o ? {o: te.o} : {})}]); /* personaggi, luoghi e scontri li ricava questo diario dal testo */ }
  for (const x of I.note || []) M.push(['note', {id: nid(), sagaId: s.id, volId: ids[x.vol] || '', pag: +x.pag || 0, data: S(x.data), titolo: S(x.titolo), testo: S(x.testo), creata: +x.creata || ora}]);
  return {M, saga: s};
};

/* ---- rete: F = firebase, db, io = la mia email ---- */
const doc = (F, db, a, id, p) => p === undefined ? F.doc(db, 'condivisi', a, 'arrivi', id) : F.doc(db, 'condivisi', a, 'arrivi', id, 'parti', String(p));
const KL = 'saghe-inviati'; export const inviati = () => { try { return JSON.parse(localStorage.getItem(KL)) || []; } catch { return []; } };
const segna = L => { try { localStorage.setItem(KL, JSON.stringify(L.slice(-30))); } catch { /* senza memoria locale l'elenco resta vuoto */ } };
// più pezzi insieme, per fare prima
const insieme = async (n, f, q = 5) => { let i = 0, ko = null; await Promise.all(Array.from({length: Math.min(q, n)}, async () => { while (i < n && !ko) { const k = i++; try { await f(k); } catch (e) { ko = e; } } })); if (ko) throw ko; };
const butta = async (F, db, a, id, n) => { await insieme(n, i => F.deleteDoc(doc(F, db, a, id, i)), 8); await F.deleteDoc(doc(F, db, a, id)); };

export const manda = async (F, db, io, prop, a, pacco, info, passo) => {
  const id = nid(), n = Math.ceil(pacco.length / PEZZO), d = {da: io, titolo: info.titolo, pdf: info.pdf, peso: pacco.length, n, pronto: false, s: F.serverTimestamp()};
  if (prop) await F.setDoc(F.doc(db, 'condivisi', 'elenco', 'amici', a), {s: F.serverTimestamp()});
  const riga = {id, a, titolo: info.titolo, n, quando: Date.now(), ok: 0}; segna([...inviati(), riga]);
  try {
    await F.setDoc(doc(F, db, a, id), d);
    let fatti = 0; passo(0); await insieme(n, async i => { await F.setDoc(doc(F, db, a, id, i), {b: F.Bytes.fromUint8Array(pacco.subarray(i * PEZZO, (i + 1) * PEZZO))}); passo(++fatti / n); }, 3);
    await F.setDoc(doc(F, db, a, id), {...d, pronto: true}); passo(1); segna(inviati().map(x => x.id === id ? {...x, ok: 1} : x));
  } catch (e) { try { await butta(F, db, a, id, n); segna(inviati().filter(x => x.id !== id)); } catch { /* lo ripulisco al prossimo accesso */ } throw e; }
};
// invii interrotti a metà (pagina chiusa, rete caduta): tolgo i pezzi rimasti
export const pulisci = async (F, db, io) => { for (const x of inviati()) if (!x.ok && Date.now() - x.quando > 1800000) { try { await butta(F, db, x.a, x.id, x.n); } catch { continue; } segna(inviati().filter(y => y.id !== x.id)); } };
export const inAttesa = async (F, db, x) => (await F.getDoc(doc(F, db, x.a, x.id))).exists();
export const annulla = async (F, db, x) => { await butta(F, db, x.a, x.id, x.n); segna(inviati().filter(y => y.id !== x.id)); };
export const arrivi = async (F, db, io) => (await F.getDocs(F.collection(db, 'condivisi', io, 'arrivi'))).docs.map(d => ({id: d.id, ...d.data()})).filter(x => x.pronto && x.peso <= MASSIMO && x.n === Math.ceil(x.peso / PEZZO));
export const prendi = async (F, db, io, x, passo) => { const o = new Uint8Array(x.peso); let k = 0, fatti = 0; await insieme(x.n, async i => { const d = await F.getDoc(doc(F, db, io, x.id, i)); if (!d.exists()) throw new Error('manca un pezzo'); const u = d.data().b.toUint8Array(); o.set(u, i * PEZZO); k += u.length; passo(++fatti / x.n); }, 4); if (k !== x.peso) throw new Error('pacco incompleto'); return o; };
export const rifiuta = (F, db, io, x) => butta(F, db, io, x.id, x.n);
