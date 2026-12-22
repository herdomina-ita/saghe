/* Ponte verso il Tavolo del Master: porta mappe e incontri nell'avventura con lo stesso nome (stesso Firebase).
   R = {F, db, pre}: pre è vuoto per il tavolo principale, ['spazi', uid] per chi ha un tavolo proprio.
   Aggiunge e basta: scene, muri, segnalini e appunti che ci sono già non vengono toccati. */
export const ED = {'35': '3.5', '5': '5', '55': '5.5'};
const ch = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hash = s => { let a = 2166136261, b = 5381; for (const c of s) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 16777619); b = Math.imul(b, 33) ^ n; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const meno = s => String(s || '').replace(/[−–—]/g, '-');
export const idMappa = (tit, k) => 'dm' + hash(ch(tit) + '|' + k), idScontro = (tit, nome) => 'di' + hash(ch(tit) + '|' + ch(nome));

/* ---- le avventure del Tavolo ---- */
const D = (R, ...p) => R.F.doc(R.db, ...R.pre, ...p);
export const avventure = async R => Object.fromEntries(await Promise.all(Object.keys(ED).map(async e => { const d = await R.F.getDoc(D(R, 'avventure', e)), l = d.exists() && Array.isArray(d.data().lista) ? d.data().lista.filter(x => x && x.id) : []; return [e, l.some(x => x.id === 'base') ? l : [{id: 'base', nome: 'Avventura principale'}, ...l]]; })));
// stesso nome; se c'è in più edizioni, quella dell'avventura
export const abbina = (A, titolo, edizione) => { const t = ch(titolo), pr = Object.keys(ED).find(e => ED[e] === edizione), E = [pr, ...Object.keys(ED).filter(e => e !== pr)].filter(Boolean); for (const f of [n => n === t, n => n.length > 5 && t.length > 5 && (n.includes(t) || t.includes(n))]) for (const e of E) { const x = A[e].find(y => f(ch(y.nome))); if (x) return {ed: e, id: x.id, nome: x.nome}; } return null; };
export const crea = async (R, ed, nome) => { const x = {id: 'a' + Date.now().toString(36), nome: nome.slice(0, 80)}; await R.F.setDoc(D(R, 'avventure', ed), {lista: R.F.arrayUnion(x)}, {merge: true}); return {ed, ...x}; };
const chiaveT = a => a.ed + '_' + a.id;
export const presenti = async (R, a) => { const d = await R.F.getDoc(D(R, 'vtt', chiaveT(a))), m = d.exists() ? d.data() : {}; return {scene: new Set((m.scenes || []).map(x => x.id)), cestino: new Set((m.cestino || []).map(x => x.id))}; };

/* ---- mappa → immagine leggera, come la salva il Tavolo ---- */
export const immagine = c => { let q = .84, k = 1, url = '', w = c.width, h = c.height; for (let i = 0; i < 10; i++) { let x = c; if (k < 1) { x = document.createElement('canvas'); x.width = w = Math.round(c.width * k); x.height = h = Math.round(c.height * k); x.getContext('2d').drawImage(c, 0, 0, w, h); } url = x.toDataURL('image/jpeg', q); if (url.length < 900000) break; if (q > .6) q -= .1; else k *= .82; } return {url, w, h}; };
/* se sulla mappa c'è una griglia disegnata, ne trova passo e inizio: un quadretto = 1,5 m */
export const griglia = c => {
  const k = Math.min(1, 1300 / Math.max(c.width, c.height)), w = Math.round(c.width * k), h = Math.round(c.height * k), t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  // quanto spesso, lungo una colonna (o riga), c'è una riga sottile più scura o più chiara dei vicini
  const prof = (n, m, at) => { const P = new Float32Array(n); for (let i = 2; i < n - 2; i++) { let s = 0; for (let j = 0; j < m; j++) { const v = at(i, j), a = at(i - 2, j), b = at(i + 2, j); if ((v < a - 5 && v < b - 5) || (v > a + 5 && v > b + 5)) s++; } P[i] = s / m; } const o = new Float32Array(n), r = 25; for (let i = 0; i < n; i++) { let s = 0, q = 0; for (let j = Math.max(0, i - r); j < Math.min(n, i + r); j++) { s += P[j]; q++; } o[i] = Math.max(0, P[i] - s / q); } return o; };
  const passo = P => { let v0 = 0; for (const x of P) v0 += x * x; if (!v0) return null; const n = P.length, C = []; for (let l = 12; l < Math.min(n / 6, 160); l++) { let s = 0; for (let i = 0; i + l < n; i++) s += P[i] * Math.max(P[i + l], P[i + l - 1] * .8, (P[i + l + 1] || 0) * .8); C[l] = s / v0 * n / (n - l); } let m = 0; for (const x of C) if (x > m) m = x; if (m < .35) return null; for (let l = 13; l < C.length - 1; l++) if (C[l] > m * .8 && C[l] >= C[l - 1] && C[l] >= C[l + 1]) { // affina il passo su tutta la larghezza
      let best = 0, bp = l, bo = 0; for (let p = l - .8; p <= l + .8; p += .02) for (let o = 0; o < p; o += .5) { let s = 0, q = 0; for (let x = o; x < n; x += p) { s += P[Math.round(x)] || 0; q++; } s /= q; if (s > best) { best = s; bp = p; bo = o; } } let med = 0; for (const x of P) med += x; med /= n; return best > med * 3.5 ? {p: bp, o: bo, f: best} : null; } return null; };
  const X = passo(prof(w, h, (i, j) => L[j * w + i])), Y = passo(prof(h, w, (i, j) => L[i * w + j])); if (!X || !Y || Math.abs(X.p - Y.p) > .5) return null; const p = (X.p + Y.p) / 2 / k; const o = q => { const v = (q.o / k) % p; return v > p - 3 ? 0 : +v.toFixed(1); }; return {s: +p.toFixed(2), ox: o(X), oy: o(Y)}; // 3 punti di tolleranza sul bordo
};

/* ---- creature → segnalini ({__a: …} è come il Tavolo salva una lista dentro una lista) ---- */
const TG = [[/minuscol|piccol|medi[oa]?\b|tiny|small|medium/i, 1], [/grand[ei]|large/i, 2], [/enorm|huge/i, 3], [/mastodont|colossal|gargantu/i, 4]];
const pulA = s => s.replace(/^(?:\s*(?:e|o|oppure|più|and|or|due|tre|quattro|\d+)\s+)+/i, '').replace(/\s+/g, ' ').trim();
export const leggiStat = righe => {
  const t = meno(righe.join(' ')).replace(/\s+/g, ' '), n = r => { const m = t.match(r); return m ? m[1] : ''; }, o = {att: []};
  o.hp = +(n(/\bDV\b[^.]{0,60}?\((?:in media )?(\d+)\s*(?:pf|hp)/i) || n(/(?:Punti Ferita|Hit Points|\bPF)\s*:?\s*(\d+)/i)) || null; o.ca = +(n(/\b(?:CA|AC)\s*:?\s*(\d+)/) || n(/(?:Classe Armatura|Armor Class)\s*:?\s*(\d+)/i)) || null;
  const des = +n(/\b(?:Des|DEX)\s*:?\s*(\d+)/); o.ini = (n(/\b(?:Iniz(?:iativa)?|Init(?:iative)?)\.?\s*:?\s*([+-]?\s*\d+)/i) || (des ? String(Math.floor((des - 10) / 2)) : '')).replace(/\s/g, ''); if (o.ini && !/^[+-]/.test(o.ini)) o.ini = '+' + o.ini;
  const v = t.match(/\b(?:Vel(?:ocità)?|Speed)\.?\s*:?\s*(?:volare )?(\d+(?:[.,]\d+)?)\s*(m|ft)/i); if (v) o.mov = v[2] === 'ft' ? Math.round(+v[1] * .3 * 2) / 2 : +v[1].replace(',', '.');
  const sp = n(/Spazio\s*\/\s*Portata:?\s*(\d+(?:[.,]\d+)?)/i), testa = righe.slice(0, 2).join(' ').slice(0, 160).replace(/^(?:Grande|Piccol[oa])\s+(?=[a-z])/, ''); o.size = sp ? Math.max(1, Math.min(4, Math.round(+sp.replace(',', '.') / 1.5))) : (TG.find(([r]) => (testa.match(/(?:^|\s)(?:Umanoid|Besti|Animal|Aberrazion|Costrutt|Drag|Esterno|Fatat|Folletto|Gigante|Immond|Celestial|Melma|Mostruosit|Non mort|Piant|Vegetal|Elemental|Parassit|Umanoide mostruoso)[a-zà-ù]*(?: [a-zà-ù]+)? (\S+)/i) || testa.match(/^((?:Medium|Large|Huge|Small|Tiny|Gargantuan))/) || ['', ''])[1].match(r)) || [0, 1])[1];
  const metti = (nome, bon, dan) => { nome = pulA(nome); if (!nome || nome.length > 46 || o.att.length > 5) return; nome = nome[0].toUpperCase() + nome.slice(1); if (!o.att.some(a => ch(a[0]).slice(0, 5) === ch(nome).slice(0, 5) && a[1] === bon)) o.att.push([nome, bon, dan.replace(/\s+/g, ' ').trim().slice(0, 60), dan.slice(0, 60)]); };
  for (const m of t.matchAll(/\bAttacco(?: completo)?:?\s+(?!con )((?:[^.(]|\.\d|\([^)]*\))*)/g)) for (const a of m[1].matchAll(/([^(),;]+?)\s+([+-]\d+)(?:\/[+\d\/-]+)?\s*(?=in mischia|a distanza|contatto|\()[^(]*\(([^)]*)\)/g)) metti(a[1], a[2], a[3]);
  for (const m of t.matchAll(/([A-ZÀ-Ù][^.:()]{1,40}?)(?:\s*\([^)]*\))?\.\s*(?:Attacco con|Melee|Ranged|Tiro per colpire)[^:]{0,60}:\s*([+]\d+)[^:]{0,160}?(?:Colpito|Hit):\s*[^(.]{0,20}\(([^)]*d[^)]*)\)/g)) metti(m[1].replace(/^(?:Azioni|Actions)\s+/, ''), m[2], m[3]);
  return o;
};
const numGs = g => { const m = String(g || '').match(/(\d+)(?:\/(\d+))?/); return m ? +m[1] / (+m[2] || 1) : 0; };
const PE = {0: 10, .125: 25, .25: 50, .5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 30: 155000};
/* chi = [{x: scheda, q: quanti}], B = bestiario del Tavolo [nome, base, taglia, pf, ca, iniz, immagine] */
export const creature = (chi, B, best) => chi.slice(0, 12).map(({x, q}) => {
  const nome = x.nome.replace(/\(.*?\)/g, '').split(',')[0].trim().slice(0, 50), b = B.find(y => ch(y[0]) === ch(nome)), s = x.righe ? leggiStat(x.righe) : null, n = Math.max(1, Math.min(12, q || 1));
  const tok = {n: nome, base: b ? b[1] : nome, size: (s && (s.size > 1 || !b) ? s.size : b ? b[2] : 1), hpMax: (s && s.hp) || (b && b[3]) || '', ca: (s && s.ca) || (b && b[4]) || '', ini: (s && s.ini) || (b && b[5]) || '', mimg: (b && b[6]) || '', col: '#e2604a', hid: true}; tok.hp = tok.hpMax; if (s && s.att.length) tok.att = s.att.map(a => ({__a: a})); if (s && s.mov) tok.mov = String(s.mov);
  const lv = x.righe ? (x.ruolo.match(/\d+/g) || []).reduce((a, v) => a + +v, 0) : 0, gs = numGs(x.gs) || (/^\d|\//.test(String(x.gs)) ? numGs(x.gs) : lv), id = best.findIndex(y => ch(y[0]) === ch(nome));
  return {tok, n, voce: {id: id >= 0 && !x.righe ? id : 'd' + hash(nome), nome, gs, n, pe: PE[gs] ?? 0}};
});
// i segnalini in un gruppo compatto, poco sopra il centro; tutti invisibili ai giocatori
export const schiera = (C, cols, rows) => { const T = {}, occ = new Set(), cx = Math.floor(cols / 2), cy = Math.floor(rows / 3); let k = 0; const libero = sz => { for (let r = 0; r < 60; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x + sz > cols || y + sz > rows) continue; let ok = true; for (let a = 0; a < sz && ok; a++) for (let b = 0; b < sz; b++) if (occ.has((x + a) + ',' + (y + b))) { ok = false; break; } if (ok) return {x, y}; } return {x: Math.min(k, Math.max(0, cols - sz)), y: 0}; };
  for (const {tok, n} of C) for (let i = 0; i < n && k < 40; i++) { const p = libero(tok.size); for (let a = -1; a <= tok.size; a++) for (let b = -1; b <= tok.size; b++) occ.add((p.x + a) + ',' + (p.y + b)); T['t' + hash(tok.n + i).slice(0, 8) + k++] = {...tok, n: n > 1 ? tok.n + ' ' + (i + 1) : tok.n, ...p, ts: Date.now()}; } return T; };

/* la mappa di uno scontro: quella che ne porta il nome, quella citata nel testo, o quella sulla stessa pagina */
export const mappaDi = (inc, M) => { const nudo = m => ch(m.nome).replace(/^(?:mapp[ae] )?(?:(?:di|del|della|dello|dell|dei|degli|delle|la|il|lo|l|i|gli|le) )*/, ''), N = ch(inc.nome), T = ch(inc.testo), L = M.map(m => ({m, k: nudo(m)})).filter(x => x.k.length > 3).sort((a, b) => b.k.length - a.k.length);
  return (L.find(x => (' ' + N + ' ').includes(' ' + x.k + ' ')) || L.find(x => new RegExp('mapp[ae] (?:(?:di|del|della|dello|dell|dei|degli|delle|al|alla|la|il|lo|l) )*' + x.k + '\\b').test(T)) || {m: M.find(m => !m.tua && m.v === inc.v && (m.p === inc.p || m.p === inc.p + 1))}).m || null; };

/* ---- scrittura ---- */
const scena = (nome, im, gr, tok) => ({nome, map: im ? {img: im.id, w: im.w, h: im.h} : {img: '', w: 0, h: 0}, grid: {s: gr ? gr.s : 70, ox: gr ? gr.ox : 0, oy: gr ? gr.oy : 0, show: true, col: '#000000', op: .4}, cols: 24, rows: 18, tok: tok || {}, fog: {on: false, r: ''}, t: Date.now()});
/* voci: [{sid, nome, mappa: {id, disegna()} | null, C: creature | null, nota, li}] */
export const porta = async (R, a, voci, passo) => {
  const {F} = R, K = chiaveT(a), fatte = [], im = new Map(), d = (...p) => D(R, ...p); let ko = null;
  try { for (const [i, v] of voci.entries()) { passo(i, voci.length, v.nome); let m = null;
      if (v.mappa) { m = im.get(v.mappa.id); if (!m) { const c = await v.mappa.disegna(), r = immagine(c), g = griglia(c), z = r.w / c.width; m = {id: v.mappa.id, w: r.w, h: r.h, g: g && {s: +(g.s * z).toFixed(2), ox: +(g.ox * z).toFixed(1), oy: +(g.oy * z).toFixed(1)}}; if (m.g && m.g.s < 10) m.g = null; await F.setDoc(d('vttimg', m.id), {d: r.url, t: Date.now()}); im.set(m.id, m); c.width = c.height = 0; } }
      const s = m && m.g ? m.g.s : 70, cols = m ? Math.max(4, Math.floor(m.w / s)) : 24, rows = m ? Math.max(4, Math.floor(m.h / s)) : 18; await F.setDoc(d('vttsc', K + '_' + v.sid), scena(v.nome, m, m && m.g, v.C ? schiera(v.C, cols, rows) : {}));
      if (v.nota) await F.setDoc(d('vttnote', K), {note: {[v.sid]: [{id: 'n' + v.sid, x: 20, y: 80, tit: 'Appunti', txt: v.nota.slice(0, 3000)}]}}, {merge: true});
      if (v.C && v.C.length) { const col = (a.ed === '35' ? '' : 'e' + a.ed) + 'incontri' + (a.id === 'base' ? '' : '_' + a.id); await F.setDoc(d(col, v.sid), {nome: v.nome, note: (v.nota || '').replace(/\s+/g, ' ').slice(0, 300), voci: v.C.map(c => a.ed === '35' ? (({pe, ...r}) => r)(c.voce) : c.voce), stato: 'Da giocare', creato: Date.now() - i * 1000}); }
      fatte.push({id: v.sid, nome: v.nome}); } } catch (e) { ko = e; }
  // l'elenco delle scene per ultimo: nel Tavolo compaiono solo quelle complete
  if (fatte.length) { const r = d('vtt', K), x = await F.getDoc(r); if (x.exists()) await F.updateDoc(r, {scenes: F.arrayUnion(...fatte)}); else await F.setDoc(r, {scenes: fatte, scene: fatte[0].id, velo: true, init: {list: [], cur: 0, round: 1}, dadi: [], t: Date.now()}); }
  if (ko) throw Object.assign(ko, {fatte: fatte.length}); return fatte.length;
};
