/* Ricava dal PDF i personaggi e i luoghi, leggendo com'è impaginato: caratteri, titoli, tabelle.
   Riconosce: «Nome — ruolo.», le schede sotto i capitoli dei PNG, le tabelle «Luogo / Chi c'è», gli elenchi «Nome: …» sotto le città. */
import {schedeMostri} from './scontri.js';
import {prefazione} from './prefazione.js';
import {ricava} from './tavolo.js';
import {racconta} from './racconto.js';
export const VERS = 7;
const pl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
const pul = s => s.replace(/\\~/g, '~').replace(/\s+/g, ' ').replace(/\s+([,.;:!?»)])/g, '$1').replace(/([«(])\s+/g, '$1').trim();
const TIT = new Set('maestro mastro padre madre sorella fratello fra re regina principe principessa duca duchessa conte contessa barone baronessa lord lady ser sir dama capitano capitana comandante sergente generale gran vecchio vecchia vedova dottor dottore il lo la i gli le l un una don donna zio zia nonno nonna signore signora nonna archivista campanaro king queen prince princess duke duchess count countess baron sir captain father mother sister brother master mister madam madame mr mrs doctor burgomaster the old'.split(' '));
const LEGA = new Set('di da de del della dello dei degli delle d e ed a al alla in con sul sulla san santa of and von van'.split(' '));
const GENER = /^(soldato|soldati|guardia|guardie|sgherro|sgherri|bandito|banditi|iniziato|iniziati|paladino|paladini|cultista|cultisti|assassino|popolano|popolani|mercenario|mercenari|cacciatore|cacciatori|lama|mano|teppista|accolito|accoliti|ladro|ladri|chierico|mago|guerriero)\b/;
export const chiave = n => { const t = pl(n).replace(/\(.*?\)/g, ' ').split(/[^a-z0-9]+/).filter(Boolean), u = t.filter(x => !TIT.has(x) && !LEGA.has(x)); return (u.length ? u : t.filter(x => !LEGA.has(x))).join(' '); };

// ---- dalle parole sparse ai blocchi (paragrafi e celle) ----
const blocchi = pagine => {
  const R = [], peso = {}, alt = {};
  pagine.forEach((tc, i) => { for (const it of tc.items) { if (!it.str || !it.str.trim()) continue; const h = it.height || Math.abs(it.transform[3]) || 10, r = {t: it.str, f: it.fontName, h, x: it.transform[4], y: it.transform[5], w: it.width, p: i + 1}; R.push(r); const n = it.str.length; peso[r.f] = (peso[r.f] || 0) + n; const k = Math.round(h * 2) / 2; alt[k] = (alt[k] || 0) + n; } });
  // filigrane degli scanner, testate e piè di pagina: la stessa riga, sul bordo, in tante pagine
  { const ys = R.map(r => r.y).sort((a, b) => a - b), lo = ys[Math.floor(ys.length * .002)] || 0, hi = ys[Math.floor(ys.length * .998)] || 1, bordo = r => r.y < lo + (hi - lo) * .07 || r.y > hi - (hi - lo) * .07, k = r => pl(r.t).replace(/[^a-z]/g, ''), Q = new Map(); for (const r of R) if (bordo(r)) { const q = k(r); if (q.length > 3) { if (!Q.has(q)) Q.set(q, new Set()); Q.get(q).add(r.p); } }
    const righeT = new Set(R.filter(r => r.t.length < 40 && (NPERS.test(pl(r.t)) || NLUO.test(pl(r.t)) || /^(nome|missione)$/.test(pl(r.t)))).map(r => r.p + '|' + Math.round(r.y))), tabella = r => { for (let d = -9; d <= 9; d++) if (righeT.has(r.p + '|' + (Math.round(r.y) + d))) return true; return false; };
    const SC = /(scansionat|scannerizzat|scanned)\w*(\s+(con|by|with|da)(\s+\S+)?)?|cam\s?scanner\w*/i; for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; if (SC.test(r.t)) { r.t = r.t.replace(SC, ''); if (!/[a-zà-ù]{3}/i.test(r.t)) { R.splice(i, 1); continue; } } if (bordo(r) && !tabella(r) && (Q.get(k(r)) || new Set()).size >= Math.max(3, pagine.length * .04)) R.splice(i, 1); } }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  if (!R.length) return {B: [], corpo: 10};
  const tot = Object.values(alt).reduce((a, b) => a + b, 0), corpo = Math.max(...Object.keys(alt).filter(k => alt[k] > Math.max(tot * .06, top(alt)[1] * .2)).map(Number)); // il più grande fra i caratteri usati per il testo
  // righe: pezzi sulla stessa linea; uno stacco largo separa due celle
  const L = [];
  for (const [i, r] of R.entries()) { const l = L[L.length - 1], g = l ? r.x - l.x1 : 0, nx = R[i + 1]; if (l && l.p === r.p && Math.abs(l.y - r.y) < l.h * .4 && r.x >= l.x1 - 2 && (g < l.h * .95 || g < l.h * 2.2 && !/\s/.test(r.t.trim()) && [l.g, nx && nx.p === r.p && Math.abs(nx.y - r.y) < 1 ? nx.x - r.x - r.w : 0].some(k => k && Math.abs(k - g) < .4)) && /* parole allargate dalla giustificazione: stacchi tutti uguali */ Math.abs(r.h - l.h) < l.h * .35) { if (r.x - l.x1 > l.h * .12) r.sp = 1; l.r.push(r); l.x1 = r.x + r.w; if (g > 1) l.g = g; } else L.push({p: r.p, x: r.x, x1: r.x + r.w, y: r.y, h: r.h, r: [r]}); }
  const inter = {}; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], d = (a.y - b.y) / b.h; if (a.p === b.p && Math.abs(a.h - b.h) < .6 && Math.abs(a.x - b.x) < 3 && d > .9 && d < 2.2) { const k = Math.round(d * 20) / 20; inter[k] = (inter[k] || 0) + 1; } }
  const passo = Object.keys(inter).length ? +top(inter)[0] : 1.3;
  const B = []; let b = null;
  const txt = l => l.r.map((r, i) => (i && r.sp ? ' ' : '') + r.t).join('');
  for (const l of L) {
    const t = txt(l), v = b && b.L[b.L.length - 1]; let cont = false;
    if (v && Math.abs(v.h - l.h) < l.h * .09) {
      const giu = (v.y - l.y) / l.h;
      if (v.p === l.p && giu > .4 && l.x < b.x1 && l.x1 > b.x0 - 3) cont = giu <= passo * 1.2 && !(l.r.length > 1 && l.r[0].f !== v.r[v.r.length - 1].f && /^[•▪◦‣\s]*[A-ZÀ-Ù][^:.]{2,55}:\s*$/.test(l.r[0].t) && /[.;»)]\s*$/.test(v.t) && !ETI.test(pl(l.r[0].t)));
      else if (v.p !== l.p || giu < -1) cont = !b.riga && !/[.!?»:;)…—]\s*$/.test(v.t) && /^[a-zà-ù(«]/.test(t.trim());
    }
    l.t = t;
    if (cont) { b.L.push(l); b.x0 = Math.min(b.x0, l.x); b.x1 = Math.max(b.x1, l.x1); }
    else { const riga = v && v.p === l.p && Math.abs(v.y - l.y) < l.h * .8 && l.x > b.x0 + 4; b = {p: l.p, x0: l.x, x1: l.x1, y: l.y, h: l.h, L: [l], riga}; B.push(b); }
  }
  for (const k of B) {
    // testo continuo con i cambi di carattere: serve per riconoscere i nomi in evidenza
    k.run = []; let pr = '';
    k.L.forEach((l, li) => l.r.forEach((r, ri) => { let s = r.t; if (li && !ri) { if (/[a-zà-ù][-\u2010\u00ad]$/.test(pr) && /^[a-zà-ù]/.test(s)) { const u = k.run[k.run.length - 1]; u.t = u.t.replace(/[-\u2010\u00ad]$/, ''); } else s = ' ' + s; } else if (r.sp) s = ' ' + s; const u = k.run[k.run.length - 1]; if (u && u.f === r.f) u.t += s; else k.run.push({f: r.f, t: s}); pr = r.t; }));
    k.t = pul(k.run.map(r => r.t).join(''));
  }
  return {B: B.filter(k => k.t), corpo};
};

// il testo di una pagina, diviso in paragrafi
export const paragrafi = tc => blocchi([tc]).B.map(b => b.t);

const NPERS = /^(chi c'e|png|personaggi?o?|personaggio|alleat[oi]|membr[oi]|nobil[ei])\b/, NLUO = /^(luog(o|hi)|quartier[ei]|citta|villaggi?o?|borg(o|hi)|local[ei]|edifici?o?|zona|zone)\b/;
const CPERS = /\b(png|personaggi|non giocanti|alleati|chi si incontra)\b/, CLUO = /\b(citta|villaggi|luoghi|quartieri|atlante)\b/;
const VIA = /^(indice|bestiario|png|i personaggi|tesori|panoramica|tabelle|regole|prefazione|introduzione|consigli|come usare|missioni secondarie e|adattare)/;
const ETI = /^(da leggere|cosa |che cosa |nell'|nel |dopo |se |solo |durante |vuole|segreto|arco|come interpretar|desidera|tratto|legame|nota|tattica|statistic|attacco|iniziativa|punti ferita|pf|ca|ts|dv|velocita|talenti|abilita|equipaggiamento|tesoro|incontro|li|gs|prezzi?o?|taglia|allineamento|per il master|sviluppo|ricompensa|atto|parte|capitolo|scena|livello)\b/;
const nomeOk = n => n.length > 2 && n.length < 60 && /^["«'’]?[A-ZÀ-Ù]/.test(n) && n.split(' ').length < 9 && !/[.!?;:]/.test(n.replace(/\b[A-Z]\./g, '')) && !ETI.test(pl(n)) && !/\d{2,}/.test(n) && !/^[A-Z] [—–-] |, (che|con|si|non) /.test(n);
const frasi = (t, n) => { t = pul(t); if (t.length <= n) return t; const c = t.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('» '), c.lastIndexOf('.» ')); return i > n * .4 ? c.slice(0, i + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };

export const estrai = (pagine, opz = {}) => {
  const {B, corpo} = blocchi(pagine); maiuscole(B); const n = nomi(B, corpo, opz); let t = {missioni: [], oggetti: [], tesori: []};
  try { t = ricava(B, corpo, titoli(B, corpo), n.luoghi, n.personaggi); } catch (e) { console.error(e); }
  let m = {scontri: [], titoli: []}; try { m = schedeMostri(B, titoli(B, corpo)); } catch (e) { console.error(e); }
  let pref = null; try { pref = prefazione(B, titoli(B, corpo), corpo); } catch (e) { console.error(e); }
  return {...n, ...t, ...m, pref};
};
// titoli tutti in maiuscolo: li riscrivo normali; un nome vale solo se lo stesso nome compare anche nelle frasi
const maiuscole = B => {
  const su = {}, giu = {}; const tuttoMai = t => { const l = t.replace(/[^A-Za-zÀ-ù]/g, ''); return l.length > 4 && l.replace(/[^A-ZÀ-Ù]/g, '').length > l.length * .85; };
  for (const b of B) { b.mai = tuttoMai(b.t); if (b.mai) continue; for (const m of b.t.matchAll(/(^|[^A-Za-zÀ-ù])([A-Za-zÀ-ù]{3,})/g)) { const w = m[2], k = pl(w); if (/^[a-zà-ù]/.test(w)) giu[k] = (giu[k] || 0) + 1; else if (/^[A-ZÀ-Ù][a-zà-ù]/.test(w) && /[a-zà-ù,;)]\s?['’]?$/.test(b.t.slice(Math.max(0, m.index - 2), m.index + m[1].length).replace(/\s+$/, ' ').trimEnd())) su[k] = (su[k] || 0) + 1; } }
  const proprio = w => { const k = pl(w).replace(/[^a-z]/g, ''); return (su[k] || 0) > (giu[k] || 0) * 1.5; };
  for (const b of B) if (b.mai && b.t.length < 160) { const basso = b.t.toLowerCase(); let t = basso.replace(/[a-zà-ù]{3,}/g, w => proprio(w) ? w[0].toUpperCase() + w.slice(1) : w).replace(/(^[^a-zà-ùA-ZÀ-Ù]*|[:.]\s+)([a-zà-ù])/g, (x, a, c) => a + c.toUpperCase()).replace(/\b(i{2,3}|iv|vi{1,3}|ix|xi{0,3}|png|dm|pg)\b/gi, w => w.toUpperCase());
    const sig = pl(b.t).split(/[^a-z]+/).filter(w => w.length > 2 && !LEGA.has(w) && !TIT.has(w)); b.vero = sig.length > 0 && sig.length < 5 && proprio(sig[0]) && !/^[a-z]?\d/i.test(b.t); b.t = t; if (b.vero) b.nome = basso.replace(/[a-zà-ù]+/g, w => LEGA.has(w) ? w : w[0].toUpperCase() + w.slice(1)); b.run = [{f: b.run[0].f, t}]; b.L.forEach(l => l.t = l.t); }
};
const titoli = (B, corpo) => new Set(B.filter(b => b.h > corpo * 1.1 && b.t.length < 100 && b.L.length < 4 && /[a-zà-ù]{3}/i.test(b.t)));
const nomi = (B, corpo, opz) => {
  const P = [], U = [];
  // titoli
  const tit = B.filter(b => b.h > corpo * 1.1 && b.t.length < 100 && b.L.length < 4 && /[a-zà-ù]{3}/i.test(b.t)), cont = {}; tit.forEach(b => { const k = Math.round(b.h); cont[k] = (cont[k] || 0) + 1; });
  const sez = Object.entries(cont).sort((a, b) => b[1] - a[1])[0]; const hs = sez ? +sez[0] : 99; const T = new Set(tit);
  let cap = {t: '', p: 1}, par = {t: '', p: 1}, tab = null, luogo = null; const M = [], schede = [];
  const agP = (nome, ruolo, testo, o) => { nome = pul(nome).replace(/[,:.]+$/, ''); if (nomeOk(nome) && !/ e (la|le|il|lo|i|gli|l')\b/i.test(nome)) P.push({nome: nome.replace(/\s*\((aggiornat[oa]|[^)]*)\)$/, ''), ruolo: pul(ruolo || '').replace(/,?\s*\(?vedi [^)]*\)?$/i, '').replace(/^\((.*)\)$/, '$1').replace(/[.,;]$/, ''), testo: frasi(testo || '', 900), ...o}); };
  const agL = (nome, ruolo, testo, o) => { nome = pul(nome).replace(/[,:.]+$/, ''); if (nomeOk(nome) && !/^segreto/i.test(nome)) U.push({nome, ruolo: pul(ruolo || '').replace(/[.]$/, ''), testo: frasi(testo || '', 900), ...o}); };
  const evid = b => { const r = b.run[0], q = b.run[1]; return r && q && r.f !== q.f ? [pul(r.t), b.run.slice(1)] : null; };
  const chiudi = () => { if (!tab) return; const {col, righe, p} = tab; const cc = cap, pp = par; tab = null;
    const iP = col.findIndex(c => NPERS.test(c.k)), iL = col.findIndex(c => NLUO.test(c.k)), iN = col.findIndex(c => /^n\.?$/.test(c.k)), iD = col.findIndex(c => /^(dove|posizione)/.test(c.k)), iR = col.findIndex(c => /^(ruolo|classe)/.test(c.k)), iR2 = col.findIndex(c => /^ruolo/.test(c.k)), primo = iN === 0 ? 1 : 0;
    const nm = iP === primo ? iP : -1, ru = iR2 >= 0 ? iR2 : iR;
    if (nm < 0 && iL !== primo || nm < 0 && VIA.test(pl(cc.t))) return;
    for (const r of righe) { const c = r[nm >= 0 ? nm : iL]; if (!c || r.filter(Boolean).length < 2 && c.run.length < 2) continue; const altre = col.map((x, i) => i === (nm >= 0 ? nm : iL) || i === iN || i === iD || !r[i] || (nm >= 0 && (i === ru || /^(gs|li|parte|parti)$/.test(x.k))) ? '' : (/^(che )?cosa (c'e|racconta|offre|puo fare)|^(la scena|note)$/.test(x.k) ? '' : x.t + ': ') + r[i].t).filter(Boolean).map(x => x.replace(/[.]$/, '')).join('. ').replace(/([»!?])\. /g, '$1 ');
      const n = iN >= 0 && r[iN] ? r[iN].t : '';
      if (nm < 0) { agL((evid(c) || [c.t])[0], '', altre, {p: c.p, citta: cc.t, sez: pp.t, dove: iD >= 0 && r[iD] ? r[iD].t : '', n, capo: iD >= 0}); continue; }
      // una cella può presentare più persone: ogni nome in evidenza ne apre una
      const f0 = c.run[0].f; let k = 0; while (k < c.run.length) { if (c.run[k].f !== f0 || (k && !nomeOk(pul(c.run[k].t)))) { k++; continue; } let j = k + 1; while (j < c.run.length && !(c.run[j].f === f0 && nomeOk(pul(c.run[j].t)))) j++; const coda = pul(c.run.slice(k + 1, j).map(x => x.t).join('')).replace(/^[,;:\s]+/, '').replace(/[,\s]+e$/, '');
        if (c.run.length > 1 || k === 0) { const m = coda.match(/^([^.«]*?\))|^([^.«]*)/), rt = (m && (m[1] || m[2]) || '').trim(); agP(c.run[k].t, ru >= 0 && r[ru] ? r[ru].t : rt.length < 110 ? rt : '', coda.slice(rt.length).replace(/^[\s,.;]+/, '') + (altre ? (k || coda ? ' ' : '') + altre : ''), {p: c.p, citta: cc.t, n, min: 1}); } k = j; }
    } };
  B.forEach((b, i) => {
    M.push({t: b.t, k: pl(b.t), p: b.p, cap, par, tit: T.has(b)});
    if (T.has(b)) { chiudi(); if (b.h > hs * 1.12) { cap = {t: b.t, p: b.p}; par = {t: '', p: b.p}; luogo = null; } else { par = {t: b.t, p: b.p}; luogo = null;
        const cp = pl(cap.t);
        if (CPERS.test(cp) && !CPERS.test(pl(b.t)) && (!b.mai || b.vero)) schede.push({b, i, cap}); 
        else if (CLUO.test(cp) && (!b.mai || b.vero) && !/^(come|quartieri|villaggi e|luoghi|citta e)/.test(pl(b.t)) && !/^(locande|templi|gilde|potere|come|voci|missioni|prezzi|chi )/.test(pl(b.t))) { const [n, s] = (b.nome || b.t).split(/,\s+/), d = []; for (let j = i + 1; j < B.length && !T.has(B[j]) && d.length < 3; j++) if (B[j].h > corpo * .85) d.push(B[j].t); const ab = d[0] && d[0].length < 160 ? d.shift() : ''; agL(n, [s, ab].filter(Boolean).join('. '), d.filter(x => !/^da leggere/i.test(x)).join(' '), {p: b.p, capo: 1}); luogo = n; } }
      return; }
    // tabelle: la riga di intestazione dice che cosa contengono
    const k = pl(b.t);
    if (!b.riga && B[i + 1] && B[i + 1].riga && b.t.length < 40) { const H = [b]; for (let j = i + 1; B[j] && B[j].riga && B[j].t.length < 40; j++) H.push(B[j]); const ks = H.map(h => pl(h.t));
      if (H.length > 1 && H.every(h => h.run.length === 1 && h.run[0].f === b.run[0].f) && (ks.some(x => NPERS.test(x) || NLUO.test(x)))) { const uguale = tab && tab.col.length === ks.length && tab.col.every((c, j) => c.k === ks[j]); if (uguale) H.forEach((h, j) => tab.col[j].x = h.x0); else { chiudi(); tab = {col: H.map(h => ({k: pl(h.t), t: h.t, x: h.x0})), righe: [], u: 99, p: b.p}; } tab.salta = H.length; } }
    if (tab) { if (tab.salta) { tab.salta--; return; }
      let c = tab.col.findIndex(x => Math.abs(x.x - b.x0) < 5); if (c < 0 && Math.abs(b.x0 - tab.col[0].x) > 60) { const s = b.x0 - tab.col[0].x; if (!tab.col.some(x => x.x > b.x0 - 5) || b.p > (tab.pg || b.p)) { tab.col.forEach(x => x.x += s); c = 0; } }
      if (c >= 0 && tab.righe.length && b.p > (tab.pg || b.p)) { const q = tab.righe[tab.righe.length - 1][c]; if (q && q.p < b.p && !/[.!?»)]\s*$/.test(q.t) && (/^[a-zà-ù(«\d]/.test(b.t) || /\s(di|de|del|della|dei|degli|delle|il|la|le|i|e|con|da|a|in|per|un|una)$/.test(q.t))) { b.run[0].t = ' ' + b.run[0].t; const z = q.run[q.run.length - 1]; if (z.f === b.run[0].f) { z.t = z.t.replace(/[-\u2010\u00ad]$/, '') + (/[-\u2010\u00ad]$/.test(z.t) ? b.run[0].t.trim() : b.run[0].t); q.run.push(...b.run.slice(1)); } else q.run.push(...b.run); q.t = pul(q.run.map(x => x.t).join('')); return; } }
      if (c >= 0 && b.h < corpo * 1.08) { tab.pg = b.p; if (c <= tab.u) tab.righe.push([]); const r = tab.righe[tab.righe.length - 1]; r[c] = b; tab.u = c; return; }
      chiudi(); }
    // «Nome — ruolo. Descrizione»: nome, trattino e ruolo hanno caratteri diversi
    const e = evid(b);
    if (e && /^\s*[—–-]\s*$/.test(e[1][0].t) && e[1][1] && e[1].length > 1) { const r = e[1][1]; if (pul(r.t).length < 120 && (CPERS.test(pl(cap.t + ' ' + par.t)) || /vuole:|segreto:/i.test(b.t))) { agP(e[0], r.t, e[1].slice(2).map(x => x.t).join(''), {p: b.p, imp: 1}); return; } }
    // elenchi «Nome: descrizione» sotto una città
    if (luogo) { const m = b.t.replace(/^[•▪◦‣·–-]\s*/, '').match(/^([^:]{3,55}):\s+(.{10,})/); if (m && nomeOk(m[1]) && b.run.length > 1 && b.run.some(r => pul(r.t).replace(/^[•▪◦‣·–-]\s*/, '').startsWith(m[1].slice(0, 8)) && pul(r.t).length < 60)) agL(m[1], '', m[2], {p: b.p, citta: luogo}); }
  });
  chiudi();
  // schede dei PNG: il titolo è il nome, sotto ci sono ruolo e testo
  for (const {b, i, cap} of schede) { const d = []; for (let j = i + 1; j < B.length && !T.has(B[j]) && d.length < 4; j++) if (B[j].h > corpo * .8) d.push(B[j].t); const u = d[0] && d[0].length < 170 ? d.shift() : ''; agP(b.nome || b.t, u, d.filter(x => /[a-zà-ù]{3,} [a-zà-ù]{2,} /.test(x) && !/\bDV \d|\bCA \d|^(iniziativa|attacco|ts |abilità|talenti|equipaggiamento|incantesimi|capacità|qualità speciali|attacchi)/i.test(x)).slice(0, 2).join(' '), {p: b.p, imp: GENER.test(pl(b.t)) ? 0 : 1, min: GENER.test(pl(b.t)) ? 1 : 0, sch: 1}); }
  // pochi nomi dalle schede: il PDF è scritto in un altro modo, li cerco nelle frasi
  const est = unisci(P, U, M), fp = est.personaggi.length < 6, fl = est.luoghi.length < 5; if (!fp && !fl && !opz.tutto) return est;
  const R = racconta(B, corpo, T, chiave), capi = (l, q) => { const s = l.map(x => x.forza).sort((a, b) => b - a), m = Math.max(q, s[Math.min(19, s.length - 1)] || 0); return l.length <= 12 ? () => 1 : x => x.forza >= m; };
  const ip = capi(R.P, 4), il = capi(R.U, 5); if (opz.tutto) { P.length = U.length = 0; }
  if (fp || opz.tutto) for (const x of R.P) P.push({...x, testo: frasi(x.testo, 700), imp: ip(x) ? 1 : 0, citta: x.dove, libero: 1});
  if (fl || opz.tutto) for (const x of R.U) U.push({...x, testo: frasi(x.testo, 700), capo: il(x) ? 1 : 0, citta: ''});
  const capi2 = l => new Set(l.map(m => m.cap.t).filter(Boolean)).size, pk = new Set(P.filter(p => p.imp).map(p => chiave(p.nome))); for (let i = U.length - 1; i >= 0; i--) if (pk.has(chiave(U[i].nome))) U.splice(i, 1);
  return unisci(P, U, !opz.tutto && T.size > 2 && capi2(M) >= Math.max(2, capi2(R.M) * .25) ? M : R.M);
};

// stessa persona con titoli diversi («Padre Aldo», «Padre Aldo Campanella») = una scheda sola
const unisci = (P, U, M) => {
  const fondi = (l, sub) => { const out = []; for (const x of l) { x.k = chiave(x.nome); if (!x.k) continue; const a = x.k.split(' ');
      let g = out.find(o => o.k === x.k && (sub || pl(o.citta || '') === pl(x.citta || '') || (o.capo && x.capo)));
      if (!g && sub) { const c = out.filter(o => { const z = o.k.split(' '); return (a.length === 1 && z.includes(a[0]) || z.length === 1 && a.includes(z[0])) && (o.imp || x.imp || o.citta === x.citta); }); if (c.length === 1) g = c[0]; }
      if (!g) { out.push({...x, pag: [x.p], k0: x.k}); continue; }
      if (x.k.length > g.k.length || (x.imp && !g.imp)) { if (x.k.length >= g.k.length) { g.k = x.k; g.nome = x.nome; } }
      if ((!g.ruolo || (x.imp && !x.sch && !(g.imp && !g.sch))) && x.ruolo) g.ruolo = x.ruolo; if ((!g.testo || (g.vago && !x.vago) || (x.imp && !x.sch && g.sch)) && x.testo) g.testo = x.testo; g.vago = g.vago && x.vago; g.imp = g.imp || x.imp; g.sch = g.sch && x.sch; if (!g.citta && x.citta) { g.citta = x.citta; g.n = x.n; } if (!g.dove && x.dove) g.dove = x.dove; g.capo = g.capo || x.capo; g.pag.push(x.p); } return out; };
  const capi = new Map(U.filter(l => l.capo).map(l => [chiave(l.nome), l.nome])), sede = (...c) => { for (const x of c) { const z = (x || '').split(/,\s|\s\(/)[0]; for (const q of [z, z.split(' e ')[0]]) { const k = chiave(q); if (k && capi.has(k)) return capi.get(k); } } return ''; };
  for (const u of U) if (!u.capo) { const c = sede(u.sez, u.citta); if (c) u.citta = c; else if (CLUO.test(pl(u.citta))) u.citta = ''; else if (u.sez && U.some(v => v !== u && v.sez === u.sez)) u.citta = u.citta; }
  for (const p of P) { if (p.libero) continue; const c = sede(p.citta); if (!c) { p.n = ''; p.vago = !p.imp; } p.citta = c; }
  const LU = fondi(U), PE = fondi([...P.filter(p => p.imp), ...P.filter(p => !p.imp)], true);
  const citta = new Map(LU.filter(l => l.capo).map(l => [chiave(l.nome), l.nome]));
  const nomeCitta = c => { const k = chiave(c || ''); if (citta.has(k)) return citta.get(k); for (const [q, n] of citta) if (k && (q.startsWith(k + ' ') || k.startsWith(q + ' '))) return n; return ''; };
  // i capitoli dell'atlante portano il nome della città: lì «n.» rimanda al luogo
  for (const l of LU) l.in = l.capo ? '' : nomeCitta(l.citta) || l.citta || '';
  for (const p of PE) if (p.citta && !p.libero) { const c = nomeCitta(p.citta), l = p.n && LU.find(l => !l.capo && l.n === p.n && c && l.in === c); p.in = c; p.dove = l ? l.nome : p.dove || ''; }
  // dove compaiono nella storia
  const freq = {}; for (const x of [...PE, ...LU.filter(l => l.capo)]) for (const t of new Set(x.k.split(' '))) freq[t] = (freq[t] || 0) + 1;
  const dov = x => { const a = x.k.split(' '), cand = a.filter(t => t.length > 3 && freq[t] === 1), q = a.length > 1 && cand.length && !x.capo ? cand[0] : x.k, re = new RegExp('(^|[^a-z])' + pl(x.capo ? x.nome : q).replace(/[^a-z0-9]+/g, '[^a-z0-9]+') + '([^a-z]|$)'), G = new Map();
    for (const m of M) { const c = m.cap; if (!c.t || m.tit && !m.par.t || VIA.test(pl(c.t)) || CPERS.test(pl(c.t)) || chiave(c.t) === x.k || !re.test(m.k)) continue; const g = G.get(c) || {t: c.t, s: m.par.t, p: m.p, n: 0}; g.n++; G.set(c, g); }
    return [...G.values()]; };
  const corto = x => { const m = x.sch && (x.ruolo || '').match(/^(.{6,90}?[.])\s+(.+)$/); if (m) { x.ruolo = m[1].slice(0, -1); x.testo = [m[2], x.testo].filter(Boolean).join(' '); } return x; };
  PE.forEach(corto);
  const fuori = x => ({nome: x.nome, ruolo: x.ruolo || '', testo: x.testo || '', dove: [x.dove, x.in].filter((s, i, a) => s && a.indexOf(s) === i).join(', '), citta: x.in || '', imp: x.imp ? 1 : 0, p: x.pag[0]});
  return {v: VERS, personaggi: PE.map(p => ({...fuori(p), comp: p.imp ? dov(p) : []})), luoghi: LU.map(l => ({...fuori(l), imp: l.capo ? 1 : 0, comp: l.capo ? dov(l) : []}))};
};
