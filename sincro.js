/* Sincronizzazione fra dispositivi con l'account Google del proprietario (Firebase del Tavolo, sotto /diario/<uid>/…).
   Il diario resta prima di tutto sul dispositivo: qui si mandano le modifiche e si prendono quelle degli altri. Vince la più recente. */
const CONF = {apiKey: 'AIzaSyCvLT1urM5S8Q78ifllzFRJ37DST02wQOs', authDomain: 'tavolo-del-master.firebaseapp.com', projectId: 'tavolo-del-master', storageBucket: 'tavolo-del-master.firebasestorage.app', messagingSenderId: '969908519696', appId: '1:969908519696:web:04c771a8d4867bd84f9b95'};
export const PROPRIETARIO = 'herdomina@gmail.com';
const PEZZO = 700000, COLL = ['saghe', 'volumi', 'pos', 'note'], campiPos = ['pagina', 'frac', 'letto', 'segnalibri'];
let F, auth, db, A, utente = null, corsa = null, ancora = false;
const S = {stato: 'fuori', testo: '', quando: 0}; // fuori, pronto, lavoro, errore, offline
const dire = (stato, testo = '') => { S.stato = stato; S.testo = testo; A.cambia(S); };
export const stato = () => ({...S, email: utente && utente.email, prop: mio()});
const mio = () => !!utente && (utente.email || '').toLowerCase() === PROPRIETARIO;
// per mandare e ricevere avventure: vale per qualunque account Google, non solo per il proprietario
export const rete = () => utente && {F, db, io: utente.email.toLowerCase(), prop: mio()};
export const errore = e => spiega(e);

const gz = async (u, verso) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(verso ? new CompressionStream('gzip') : new DecompressionStream('gzip'))).arrayBuffer());
const rif = (c, id) => F.doc(db, 'diario', utente.uid, c, id);
const spiega = e => { const c = e && e.code || ''; return /permission-denied/.test(c) ? 'Firebase non mi lascia entrare: le regole aggiornate non sono ancora pubblicate.' : /resource-exhausted/.test(c) ? 'Lo spazio o le operazioni gratuite di Firebase sono finiti per oggi.' : /unauthenticated/.test(c) ? 'Accesso scaduto: esci e rientra con Google.' : e && e.name === 'QuotaExceededError' ? 'Su questo dispositivo non c\'è abbastanza spazio per tutte le avventure.' : 'Sincronizzazione non riuscita. Riprovo fra poco.'; };

/* A = {tutti, uno, scrivi, cambia(stato), occupato(), dopo()} dall'app */
export const avvia = async app => {
  A = app; F = await import('./lib/fb15.js');
  const a = F.initializeApp(CONF, 'diario'); fa = a; auth = F.getAuth(a); db = F.getFirestore(a);
  if (window.PROVA_FIREBASE && location.hostname === 'localhost') { F.connectAuthEmulator(auth, 'http://127.0.0.1:9199', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8180); window.PROVA_FIREBASE({F, auth}); }
  F.onAuthStateChanged(auth, async u => {
    utente = u && u.email ? u : null; if (utente) { S.quando = 0; dire('pronto'); sincronizza(); } else if (S.stato !== 'fuori' || !S.testo) dire('fuori');
  });
  addEventListener('online', () => sincronizza()); addEventListener('offline', () => utente && dire('offline'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizza(); });
  setInterval(() => { if (!document.hidden) sincronizza(); }, 90000);
};
// l'app Firebase, per l'assistente
let fa = null; export const app = () => fa;
/* ---- secondo accesso, separato da Google: il nome utente Master del Tavolo ----
   Il Tavolo dà a ogni nome utente un account Firebase suo. co-Master: scrive nelle avventure principali; tavolo proprio: sotto spazi/<uid>/… */
const DOM = '@ospiti.tavolo-del-master.it', slug = n => String(n || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9._-]+/g, '');
let auth2, db2, tav = null, prontoT = null;
const apriTavolo = () => prontoT ||= (async () => { const a = F.initializeApp(CONF, 'tavolo'); auth2 = F.getAuth(a); db2 = F.getFirestore(a); if (window.PROVA_FIREBASE && location.hostname === 'localhost') { F.connectAuthEmulator(auth2, 'http://127.0.0.1:9199', {disableWarnings: true}); F.connectFirestoreEmulator(db2, '127.0.0.1', 8180); }
  const u = await new Promise(r => { const via = F.onAuthStateChanged(auth2, x => { via(); r(x); }); }); if (u) await chiSei(u).catch(e => { console.error(e); prontoT = null; throw e; }); })();
const chiSei = async u => { const d = await F.getDoc(F.doc(db2, 'comaster', u.uid)); if (!d.exists()) { tav = null; await F.signOut(auth2); return null; } const x = d.data(); return tav = {nome: x.nome || (u.email || '').split('@')[0], sp: x.proprio ? u.uid : ''}; };
// il nome utente collegato ha la precedenza; senza, vale l'account Google del proprietario
export const tavolo = async () => { if (!F) return null; await apriTavolo(); return tav ? {F, db: db2, pre: tav.sp ? ['spazi', tav.sp] : [], nome: tav.nome, sp: tav.sp, utente: true} : mio() ? {F, db, pre: [], nome: utente.email, sp: '', utente: false} : null; };
export const tavoloEntra = async (nome, pw) => { const n = slug(nome); if (!n) throw Object.assign(new Error('nome'), {code: 'nome'}); await apriTavolo(); const c = await F.signInWithEmailAndPassword(auth2, n + DOM, pw), t = await chiSei(c.user); if (!t) throw Object.assign(new Error('non master'), {code: 'non-master'}); return t; };
export const tavoloEsci = async () => { await apriTavolo(); tav = null; await F.signOut(auth2); };
export const entra = async () => { const p = new F.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'}); S.testo = ''; await F.signInWithPopup(auth, p); };
export const esci = async () => { if (prontoT) await tavoloEsci().catch(console.error); else if (F) await apriTavolo().then(tavoloEsci).catch(console.error); await F.signOut(auth); };
let tM; export const modificato = (fra = 4000) => { clearTimeout(tM); tM = setTimeout(() => sincronizza(), fra); };

export const sincronizza = () => {
  if (!utente || !A) return Promise.resolve();
  if (navigator.onLine === false) { dire('offline'); return Promise.resolve(); }
  if (A.arrivi) A.arrivi();
  if (!mio()) { dire('pronto'); return Promise.resolve(); } // gli altri account ricevono e mandano, ma il loro diario resta sul dispositivo
  if (corsa) { ancora = true; return corsa; }
  return corsa = giro().then(() => { S.quando = Date.now(); dire('pronto'); }, e => { console.error(e); if (utente) dire(navigator.onLine === false ? 'offline' : 'errore', spiega(e)); else dire('fuori'); }).finally(() => { corsa = null; if (ancora) { ancora = false; modificato(1500); } });
};

const giro = async () => {
  const uid = utente.uid; let meta = await A.uno('sinc', '_meta') || {id: '_meta'};
  // account diverso o primo collegamento: si riparte da capo, confrontando tutto
  if (meta.uid !== uid) { meta = {id: '_meta', uid, ult: {}}; const R = (await A.tutti('sinc')).filter(r => r.id !== '_meta').map(r => ['sinc', {...r, su: 0, fv: 0}]); await A.scrivi([...R, ['sinc', meta]], [], {remoto: 1}); }
  await primeSchede();
  // mentre leggi o scrivi non tocco quello che hai davanti: mando solo le tue modifiche
  if (!A.occupato()) { let nuovo = 0; for (const c of COLL) nuovo += await prendi(c, meta); if (nuovo) await A.dopo(); }
  await manda();
};
// quello che c'era prima della sincronizzazione entra con una data vecchissima: se altrove esiste già, vince l'altro
const primeSchede = async () => {
  const R = new Set((await A.tutti('sinc')).map(r => r.id)), m = [];
  for (const [s, cs] of [['saghe', ['saghe']], ['volumi', ['volumi', 'pos']], ['note', ['note']]]) for (const x of await A.tutti(s)) for (const c of cs) if (!R.has(c + '/' + x.id)) m.push(['sinc', {id: c + '/' + x.id, t: c === 'pos' ? x.letto || 1 : 1, su: 0}]);
  if (m.length) await A.scrivi(m, [], {remoto: 1});
};

const prendi = async (c, meta) => {
  const u = meta.ult[c], base = F.collection(db, 'diario', utente.uid, c), q = await F.getDocs(u ? F.query(base, F.where('s', '>', new F.Timestamp(u[0], u[1])), F.orderBy('s')) : F.query(base, F.orderBy('s'))); let n = 0;
  for (const d of q.docs) {
    const x = d.data(), id = d.id, k = c + '/' + id, r = await A.uno('sinc', k);
    if (!r || x.t > r.t) { await applica(c, id, x); n++; } else if (x.t === r.t && r.su !== r.t) await A.scrivi([['sinc', {...r, su: r.t, fv: x.fv || 0}]], [], {remoto: 1});
    meta.ult[c] = [x.s.seconds, x.s.nanoseconds]; await A.scrivi([['sinc', meta]], [], {remoto: 1});
  }
  return n;
};
const applica = async (c, id, x) => {
  const segno = {id: c + '/' + id, t: x.t, su: x.t, fv: x.fv || 0, via: x.via ? 1 : 0}, opz = {remoto: 1};
  if (x.via) { await A.scrivi([['sinc', segno]], c === 'pos' ? [] : c === 'volumi' ? [['volumi', id], ['file', id], ['testi', id]] : [[c, id]], opz); return; }
  const m = JSON.parse(x.m);
  if (c === 'note') return A.scrivi([['note', m], ['sinc', segno]], [], opz);
  if (c === 'saghe') return A.scrivi([['saghe', {...m, cop: x.cop ? buf(x.cop.toUint8Array()) : null}], ['sinc', segno]], [], opz);
  const loc = await A.uno('volumi', id);
  if (c === 'pos') return A.scrivi([...(loc ? [['volumi', {...loc, ...m}]] : []), ['sinc', segno]], [], opz);
  const v = {pagina: 1, letto: 0, segnalibri: [], ...(loc ? Object.fromEntries(campiPos.map(k => [k, loc[k]])) : {}), ...m, cop: x.cop ? buf(x.cop.toUint8Array()) : null};
  if (loc && loc.ocrN && !m.tv) v.ocrN = loc.ocrN;
  // PDF e testo hanno ognuno la propria versione: se cambia solo il testo (scansione riconosciuta) non riscarico il PDF
  const fx = x.fx || x.fv, serveF = !(loc && loc.aggiunto === x.fv && await A.uno('file', id)), serveX = serveF || (loc.tv || loc.aggiunto) !== fx, metti = [['volumi', v], ['sinc', segno]];
  if (serveF) metti.push(['file', {id, buf: buf(await scarica(id, x.fv, 'f', x.nf, m.titolo))}]);
  if (serveX) metti.push(['testi', {id, ...JSON.parse(new TextDecoder().decode(await gz(await scarica(id, fx, 'x', x.nx, m.titolo), false)))}]);
  return A.scrivi(metti, [], opz);
};
const buf = u => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
const nomeP = (id, fv, t, i) => id + '_' + fv + '_' + t + i;
const scarica = async (id, fv, t, n, titolo) => { const P = []; for (let i = 0; i < n; i++) { if (t === 'f') dire('lavoro', `Scarico «${titolo}»: ${Math.round(i / n * 100)}%`); const d = await F.getDoc(rif('parti', nomeP(id, fv, t, i))); if (!d.exists()) throw new Error('manca un pezzo di ' + id); P.push(d.data().b.toUint8Array()); } const o = new Uint8Array(P.reduce((a, p) => a + p.length, 0)); let k = 0; for (const p of P) { o.set(p, k); k += p.length; } return o; };

const manda = async () => {
  const D = (await A.tutti('sinc')).filter(r => r.id !== '_meta' && r.su !== r.t).sort((a, b) => COLL.indexOf(a.id.split('/')[0]) - COLL.indexOf(b.id.split('/')[0]));
  for (const r of D) {
    const [c, id] = r.id.split('/'), s = F.serverTimestamp(); let fv = r.fv || 0;
    if (r.via) { if (c === 'volumi') { const d = await F.getDoc(rif(c, id)); await F.setDoc(rif(c, id), {t: r.t, via: 1, s}); if (d.exists()) await buttaParti(id, d.data(), true, true); } else await F.setDoc(rif(c, id), {t: r.t, via: 1, s}); }
    else {
      const x = await A.uno(c === 'pos' ? 'volumi' : c, id); if (!x) continue;
      if (c === 'note') await F.setDoc(rif(c, id), {t: r.t, s, m: JSON.stringify(x)});
      else if (c === 'pos') await F.setDoc(rif(c, id), {t: r.t, s, m: JSON.stringify(Object.fromEntries(campiPos.map(k => [k, x[k] ?? (k === 'segnalibri' ? [] : 0)])))});
      else {
        const {cop, ...m} = x, o = {t: r.t, s}; if (cop && cop.byteLength < 800000) o.cop = F.Bytes.fromUint8Array(new Uint8Array(cop));
        if (c === 'volumi') { for (const k of campiPos) delete m[k]; delete m.ocrN; const v0 = await F.getDoc(rif(c, id)), old = v0.exists() ? v0.data() : null; fv = x.aggiunto; const [nf, nx] = await carica(r, x, old); Object.assign(o, {fv, fx: x.tv || fv, nf, nx, m: JSON.stringify(m)}); await F.setDoc(rif(c, id), o); if (old && old.fv) await buttaParti(id, old, old.fv !== fv, (old.fx || old.fv) !== o.fx); }
        else await F.setDoc(rif(c, id), {...o, m: JSON.stringify(m)});
      }
    }
    const ora = await A.uno('sinc', r.id); await A.scrivi([['sinc', {...ora, su: r.t, fv, pez: null}]], [], {remoto: 1});
  }
};
// il PDF viaggia a pezzi; se la rete cade, al giro dopo riparte dal pezzo a cui era arrivato
const carica = async (r, x, old) => {
  const f = new Uint8Array((await A.uno('file', x.id)).buf), nf = Math.ceil(f.length / PEZZO), fx = x.tv || x.aggiunto, haF = old && !old.via && old.fv === x.aggiunto; if (haF && (old.fx || old.fv) === fx) return [old.nf, old.nx];
  const te = await A.uno('testi', x.id), t = await gz(new TextEncoder().encode(JSON.stringify({p: te.p, s: te.s, o: te.o})), true), nx = Math.ceil(t.length / PEZZO);
  let da = haF ? nf : r.pez && r.pez.fv === x.aggiunto ? r.pez.n : 0;
  for (let i = da; i < nf; i++) { dire('lavoro', `Carico «${x.titolo}»: ${Math.round(i / nf * 100)}%`); await F.setDoc(rif('parti', nomeP(x.id, x.aggiunto, 'f', i)), {b: F.Bytes.fromUint8Array(f.subarray(i * PEZZO, (i + 1) * PEZZO))}); const ora = await A.uno('sinc', r.id); await A.scrivi([['sinc', {...ora, pez: {fv: x.aggiunto, n: i + 1}}]], [], {remoto: 1}); }
  for (let i = 0; i < nx; i++) await F.setDoc(rif('parti', nomeP(x.id, fx, 'x', i)), {b: F.Bytes.fromUint8Array(t.subarray(i * PEZZO, (i + 1) * PEZZO))});
  return [nf, nx];
};
const buttaParti = async (id, d, f, x) => { for (const [t, n, v] of [['f', f ? d.nf || 0 : 0, d.fv], ['x', x ? d.nx || 0 : 0, d.fx || d.fv]]) for (let i = 0; i < n; i++) await F.deleteDoc(rif('parti', nomeP(id, v, t, i))); };
