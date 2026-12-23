/* Il Diario delle Avventure: archivio dei PDF delle saghe. Tutto resta sul dispositivo (IndexedDB). */
import {estrai, paragrafi, chiave as chiaveNome, VERS} from './schede.js';
import * as Sinc from './sincro.js';
import * as Ocr from './ocr.js';
import {nomiRiserva, GENTI} from './nomi.js';
import {anima} from './anima.js';
import * as Cond from './condividi.js';
import * as Ass from './assistente.js';
import * as Map2 from './mappe.js';
import * as Porta from './porta.js';
import * as Pronte from './pronte.js';
import {trovaMostri, schedaHtml, chiCe} from './scontri.js';
import {spunti, domanda} from './spunti.js';
const REV = 33;
const TIPI = ['Avventura', 'Libro del Master', 'Atlante', 'PNG e mostri', 'Mappe', 'Materiale per i giocatori', 'Altro'];
const EDIZ = ['3.5', '5', '5.5', 'Altro'];
const STATI = ['Da iniziare', 'In corso', 'Conclusa'];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// minuscole e senza accenti, ma lunga quanto l'originale: così le posizioni trovate valgono per entrambi
const piatto = s => { let o = ''; for (let i = 0; i < s.length; i++) { const c = s[i].normalize('NFD')[0].toLowerCase(); o += c === '’' ? "'" : c.length === 1 ? c : s[i]; } return o; };
const chiave = s => piatto(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim();
const num = (n, u, p) => n.toLocaleString('it-IT') + ' ' + (n === 1 ? u : p);
const peso = b => b > 1048576 ? (b / 1048576).toLocaleString('it-IT', {maximumFractionDigits: 1}) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const oggi = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dataIt = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('it-IT', {day: 'numeric', month: 'long', year: 'numeric'}); };
const ic = {
  spade: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l11.500 11.500M4 3v3l10 10M4 3h3l10 10M13 17l4-4M16 16l4.500 4.500M20 3L8.500 14.500M20 3v3L10 16M20 3h-3L7 13M11 17l-4-4M8 16l-4.500 4.500"/></svg>',
  libro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6C9.5 4 6 3.600 3 4.300v15c3-.7 6.500-.3 9 1.700 2.500-2 6-2.400 9-1.700v-15C18 3.600 14.500 4 12 6zM12 6v15"/></svg>',
  piu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', meno: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  stella: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900zM19 15l.800 2.200L22 18l-2.200.800L19 21l-.800-2.200L16 18l2.200-.800z"/></svg>',
  cerca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/></svg>',
  segna: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500h12V21l-6-4.500L6 21z"/></svg>',
  lista: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.500 6h.01M3.500 12h.01M3.500 18h.01"/></svg>',
  penna: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/></svg>',
  ind: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  personaggi: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.600"/><path d="M2.500 20c.4-4 3-6 6.500-6s6.100 2 6.500 6M15.500 4.700a3.600 3.600 0 010 6.600M18 14.600c2 .8 3.300 2.600 3.500 5.400"/></svg>',
  mappe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20"/></svg>',
  gira: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.500 12a7.500 7.500 0 11-2.300-5.400M19.500 3v4.500H15"/></svg>',
  salva: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15"/></svg>',
  luoghi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500c4.500-5 7-8.600 7-12a7 7 0 10-14 0c0 3.400 2.500 7 7 12z"/><circle cx="12" cy="9.500" r="2.600"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  tavolo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l8.200 4.750v9.500L12 21.500l-8.200-4.750v-9.500zM12 7.500l4.800 8H7.200zM12 2.500v5M20.200 7.250l-3.400 8.250M3.800 7.250l3.400 8.250M7.200 15.500L12 21.500l4.800-6"/></svg>',
  punti: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500h.01M12 12h.01M12 18.500h.01" stroke-width="3"/></svg>'
};
let tT; const toast = t => { const e = $('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 2800); };

/* ---------- archivio sul dispositivo ---------- */
const STORE = ['saghe', 'volumi', 'file', 'testi', 'note', 'sinc'];
let _db; const apri = () => _db ||= new Promise((ok, ko) => {
  const r = indexedDB.open('diario-saghe', 2);
  r.onupgradeneeded = () => STORE.forEach(s => r.result.objectStoreNames.contains(s) || r.result.createObjectStore(s, {keyPath: 'id'}));
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => ko(r.error);
});
const rq = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const tutti = async s => rq((await apri()).transaction(s).objectStore(s).getAll());
const uno = async (s, id) => rq((await apri()).transaction(s).objectStore(s).get(id));
// scrive più cose insieme: o tutte o nessuna
// e segna che cosa è cambiato e quando, per la sincronizzazione (opz.remoto: arriva già da lì; opz.pos: solo punto di lettura e segnalibri)
const scrivi = async (metti, togli = [], opz = {}) => {
  const d = await apri(), t = d.transaction(STORE, 'readwrite');
  for (const [s, v] of metti) t.objectStore(s).put(v);
  for (const [s, id] of togli) t.objectStore(s).delete(id);
  if (!opz.remoto) {
    const K = new Map(), z = t.objectStore('sinc'), ora = Date.now();
    for (const [s, v] of metti) { if (s === 'saghe' || s === 'note') K.set(s + '/' + v.id, 0); if (s === 'volumi') { if (!opz.pos) K.set('volumi/' + v.id, 0); K.set('pos/' + v.id, 0); } }
    for (const [s, id] of togli) { if (s === 'saghe' || s === 'note' || s === 'volumi') K.set(s + '/' + id, 1); if (s === 'volumi') K.set('pos/' + id, 1); }
    for (const [k, via] of K) { const g = z.get(k); g.onsuccess = () => z.put({su: 0, ...g.result, id: k, t: Math.max(ora, ((g.result || {}).t || 0) + 1), via}); }
    if (K.size) Sinc.modificato(opz.pos ? 12000 : 3000);
  }
  return new Promise((ok, ko) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => ko(t.error); });
};
const erroreSpazio = e => e && e.name === 'QuotaExceededError' ? 'Non c\'è più spazio sul dispositivo per salvare questo PDF.' : 'Non riesco a salvare: ' + (e && e.message || e);

const D = {saghe: [], volumi: [], note: []};
const carica = async () => { [D.saghe, D.volumi, D.note] = await Promise.all(['saghe', 'volumi', 'note'].map(tutti)); };
const volDi = id => D.volumi.filter(v => v.sagaId === id && !v.mappa).sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0) || a.aggiunto - b.aggiunto);
// mappe aggiunte a mano: PDF di una pagina, fuori dall'elenco dei libri
const mappeDi = id => D.volumi.filter(v => v.sagaId === id && v.mappa).sort((a, b) => a.aggiunto - b.aggiunto);
const saga = id => D.saghe.find(s => s.id === id), vol = id => D.volumi.find(v => v.id === id);
const urls = new Map();
const url = (k, b) => { if (!b) return ''; const p = urls.get(k); if (p && p.b === b) return p.u; if (p) URL.revokeObjectURL(p.u); const u = URL.createObjectURL(new Blob([b], {type: 'image/jpeg'})); urls.set(k, {b, u}); return u; };

/* ---------- PDF ---------- */
let _pdf; const pdfjs = () => _pdf ||= import('./lib/pdf.min.js').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.js', document.baseURI).href; return m; });
const apriPdf = async buf => (await pdfjs()).getDocument({data: new Uint8Array(buf.slice(0)), isEvalSupported: false, standardFontDataUrl: new URL('lib/standard_fonts/', document.baseURI).href}).promise;
// testo della pagina + a quale pezzo appartiene ogni lettera (serve per evidenziare)
const testoPagina = tc => {
  let s = ''; const m = [];
  tc.items.forEach((it, i) => {
    if (it.str === undefined) return;
    for (let k = 0; k < it.str.length; k++) { const c = it.str[k]; if (/\s/.test(c) && (!s || s.endsWith(' '))) continue; s += /\s/.test(c) ? ' ' : c; m.push([i, k]); }
    if (it.hasEOL) { if (/[a-zà-ù][-\u2010\u00ad]$/.test(s)) { s = s.slice(0, -1); m.pop(); } else if (s && !s.endsWith(' ')) { s += ' '; m.push([i, it.str.length]); } }
  });
  return {s, m};
};
const indicePdf = async doc => {
  const out = [], vai = async (l, liv) => { for (const o of l || []) {
    let p = 0; try { const d = typeof o.dest === 'string' ? await doc.getDestination(o.dest) : o.dest; if (d) p = typeof d[0] === 'number' ? d[0] + 1 : await doc.getPageIndex(d[0]) + 1; } catch (_) {}
    if (p) out.push({t: o.title.trim(), p, l: liv}); if (liv < 3) await vai(o.items, liv + 1); } };
  try { await vai(await doc.getOutline(), 0); } catch (_) {} return out;
};
// i PDF preparati per il diario portano scritto dentro a quale saga appartengono: "saga=…; tipo=…; edizione=…; livelli=…; volume=…"
const etichette = k => Object.fromEntries(String(k || '').split(';').map(x => x.split('=')).filter(x => x.length > 1).map(([a, ...b]) => [a.trim().toLowerCase(), b.join('=').trim()]));
// personaggi e luoghi: se il PDF porta con sé una scheda pronta (allegato schede.json) uso quella, altrimenti li ricavo dal testo
const schedePdf = async (doc, grezzo) => {
  try { const a = Object.values(await doc.getAttachments() || {}).find(x => /schede\.json$/i.test(x.filename)); if (a) { const j = JSON.parse(new TextDecoder().decode(a.content)); if (j.vuoto) return {v: 999, personaggi: [], luoghi: []}; const f = l => (Array.isArray(l) ? l : []).filter(x => x && x.nome).map(x => ({nome: String(x.nome), ruolo: String(x.ruolo || ''), testo: String(x.testo || ''), dove: String(x.dove || ''), citta: String(x.citta || ''), imp: x.imp === false || x.imp === 0 ? 0 : 1, p: +x.p || 0, comp: []})); if (f(j.personaggi).length + f(j.luoghi).length) { const L = k => Array.isArray(j[k]) ? j[k] : null, base = L('missioni') ? {} : estrai(grezzo); // un allegato vecchio ha solo nomi e luoghi: il resto lo leggo dal testo
      return {...base, v: 999, personaggi: f(j.personaggi), luoghi: f(j.luoghi), ...(L('missioni') ? {missioni: f(j.missioni), oggetti: f(j.oggetti), tesori: f(j.tesori), scontri: (L('scontri') || []).filter(x => x && x.nome && Array.isArray(x.righe)).map(x => ({ruolo: '', testo: '', gs: '', dove: '', citta: '', ...x, comp: []})), incontri: (L('incontri') || []).filter(x => x && x.nome).map(x => ({li: '', dove: '', testo: '', ...x})), titoli: L('titoli') || [], pref: j.pref || null} : {})}; } } } catch (e) { console.error(e); }
  try { return estrai(grezzo); } catch (e) { console.error(e); return {v: VERS, personaggi: [], luoghi: []}; }
};
const analizza = async (file, passo) => {
  const buf = await file.arrayBuffer(), doc = await apriPdf(buf);
  try {
    const {info} = await doc.getMetadata().catch(() => ({info: {}})), et = etichette(info.Keywords), pagine = [], misure = [], grezzo = [];
    let cop;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i), v = p.getViewport({scale: 1}); misure.push([Math.round(v.width), Math.round(v.height)]);
      const tc = await p.getTextContent(); grezzo.push(tc); pagine.push(testoPagina(tc).s);
      if (i === 1) { const w = p.getViewport({scale: 640 / v.width}), c = document.createElement('canvas'); c.width = w.width; c.height = w.height; await p.render({canvasContext: c.getContext('2d'), viewport: w}).promise; cop = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)).then(b => b.arrayBuffer()); }
      p.cleanup(); passo(i, doc.numPages);
    }
    const nome = file.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim();
    const ti = String(info.Title || '').trim(), titolo = ti && !/^\(?(untitled|anonymous|senza titolo|microsoft word)/i.test(ti) ? ti : nome;
    const dove = chiave(titolo + ' ' + nome + ' ' + (pagine[0] || '').slice(0, 600));
    const nota = et.avventura || et.saga || (D.saghe.find(s => chiave(s.titolo) && dove.includes(chiave(s.titolo))) || {}).titolo || '';
    const tipo = TIPI.find(t => chiave(t) === chiave(et.tipo)) || (/atlante/.test(dove) ? 'Atlante' : /mapp[ae]/.test(chiave(titolo)) ? 'Mappe' : /libro del master|guida del master/.test(dove) ? 'Libro del Master' : 'Avventura');
    const edizione = EDIZ.includes(et.edizione) ? et.edizione : /\b3 5\b/.test(dove) ? '3.5' : /\b5 5\b/.test(dove) ? '5.5' : /\b5e\b/.test(dove) ? '5' : '';
    return {buf, schede: await schedePdf(doc, grezzo), pagine, misure, cop, titolo, saga: nota, tipo, edizione, livelli: et.livelli || '', ordine: parseFloat(et.volume) || 0, indice: await indicePdf(doc), n: doc.numPages};
  } finally { doc.destroy(); }
};

/* ---------- finestre ---------- */
const finestra = html => { const d = document.createElement('dialog'); d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target.closest('[data-chiudi]')) d.close(); }); d.showModal(); return d; };
const conferma = (t, p, si) => new Promise(ok => { const d = finestra(`<h2>${esc(t)}</h2><p class="soft">${esc(p)}</p><div class="row fine"><button class="del" data-si>${esc(si)}</button><button data-chiudi>Annulla</button></div>`); let r = false; $('[data-si]', d).onclick = () => { r = true; d.close(); }; d.addEventListener('close', () => ok(r)); });
const opz = (l, v) => l.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');

const importa = async files => {
  files = [...files].filter(f => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
  if (!files.length) { toast('Scegli un file PDF.'); return; }
  const d = finestra(`<h2>Leggo ${files.length > 1 ? 'i PDF' : 'il PDF'}</h2><p class="soft" data-p>Un momento…</p><div class="barra" style="margin-top:14px"><i style="width:0"></i></div>`);
  let via = false; d.addEventListener('close', () => via = true);
  const A = [], ko = [];
  for (const [k, f] of files.entries()) {
    try { A.push(await analizza(f, (i, n) => { $('[data-p]', d).textContent = `${f.name}: pagina ${i} di ${n}`; $('.barra i', d).style.width = (k + i / n) / files.length * 100 + '%'; })); }
    catch (e) { console.error(e); ko.push(f.name + (e.name === 'PasswordException' ? ' è protetto da password' : ' non si apre come PDF')); }
    if (via) return;
  }
  if (!A.length) { $('h2', d).textContent = 'PDF non importato'; $('[data-p]', d).textContent = ko.join('. ') + '.'; $('.barra', d).outerHTML = '<div class="row fine"><button data-chiudi>Chiudi</button></div>'; return; }
  const nomi = D.saghe.map(s => s.titolo);
  const qui = location.hash.match(/^#\/(?:avventura|saga)\/(\w+)/), inSaga = qui && saga(qui[1]);
  d.innerHTML = `<form method="dialog"><h2>${A.length > 1 ? 'Metti i PDF nel diario' : 'Metti il PDF nel diario'}</h2>${ko.length ? `<p class="err">${esc(ko.join('. '))}.</p>` : ''}
   ${A.map((a, i) => { const s0 = inSaga ? inSaga.titolo : a.saga; const es = nomi.find(n => chiave(n) === chiave(s0)); const nuova = !es; return `<div class="file" data-i="${i}">
    <p class="soft">${num(a.n, 'pagina', 'pagine')} · ${peso(a.buf.byteLength)}${a.indice.length ? ' · con indice' : ''}${Ocr.scansione(a.pagine) ? ' · scansione: ne leggo il testo appena lo aggiungi' : ''}</p>
    <label for="t${i}">Titolo</label><input id="t${i}" name="t" required value="${esc(a.titolo)}">
    <label for="s${i}">Avventura</label><select id="s${i}" name="s">${opz(nomi, es)}<option value=""${nuova ? ' selected' : ''}>+ Nuova avventura…</option></select>
    <div data-nuova${nuova ? '' : ' hidden'}><label for="n${i}">Nome della nuova avventura</label><input id="n${i}" name="n" value="${esc(nuova ? s0 || a.titolo : '')}"></div>
    <div class="due"><div><label for="k${i}">Che cos'è</label><select id="k${i}" name="k">${opz(TIPI, a.tipo)}</select></div><div><label for="e${i}">Edizione di D&amp;D</label><select id="e${i}" name="e"><option value="">Non indicata</option>${opz(EDIZ, a.edizione || (inSaga && inSaga.edizione))}</select></div></div>
    <label class="chk" data-sost hidden><input type="checkbox" name="r" checked><span>C'è già un PDF con questo titolo: sostituiscilo e tieni segnalibri e pagina</span></label></div>`; }).join('')}
   <p class="err" data-e></p><div class="row fine"><button class="pri" value="ok" data-ok>Aggiungi al diario</button><button type="button" data-chiudi>Annulla</button></div></form>`;
  const vecchio = x => { const s = D.saghe.find(s => chiave(s.titolo) === chiave($('[name=s]', x).value || $('[name=n]', x).value)); return s && volDi(s.id).find(v => chiave(v.titolo) === chiave($('[name=t]', x).value)); };
  const agg = () => $$('.file', d).forEach(x => { $('[data-nuova]', x).hidden = !!$('[name=s]', x).value; $('[data-sost]', x).hidden = !vecchio(x); });
  agg(); d.addEventListener('input', agg);
  $('form', d).onsubmit = async e => {
    e.preventDefault(); const b = $('[data-ok]', d); const X = $$('.file', d);
    if (X.some(x => !$('[name=s]', x).value && !$('[name=n]', x).value.trim())) { $('[data-e]', d).textContent = 'Scrivi il nome della nuova avventura.'; return; }
    b.disabled = true; b.textContent = 'Salvo…'; let ult; const scans = [];
    try {
      for (const x of X) {
        if (x.dataset.fatto) continue;
        const a = A[x.dataset.i], nomeS = ($('[name=s]', x).value || $('[name=n]', x).value).trim(), ed = $('[name=e]', x).value, old = $('[name=r]', x).checked && vecchio(x), metti = [];
        let s = D.saghe.find(s => chiave(s.titolo) === chiave(nomeS) && (chiave(nomeS) || s.titolo === nomeS));
        if (!s) { s = {id: nid(), titolo: nomeS, edizione: ed, livelli: a.livelli, stato: STATI[0], descr: '', cop: null, creata: Date.now()}; metti.push(['saghe', s]); }
        else if ((!s.edizione && ed) || (!s.livelli && a.livelli)) { s = {...s, edizione: s.edizione || ed, livelli: s.livelli || a.livelli}; metti.push(['saghe', s]); }
        const v = {...(old || {id: nid(), pagina: 1, letto: 0, segnalibri: [], ordine: a.ordine || volDi(s.id).length + 1}), tv: 0, ocrN: 0, ocrV: 0, scan: Ocr.scansione(a.pagine) ? 1 : 0, sagaId: s.id, titolo: $('[name=t]', x).value.trim(), tipo: $('[name=k]', x).value, n: a.n, peso: a.buf.byteLength, misure: a.misure, indice: a.indice, cop: a.cop, aggiunto: Date.now()};
        v.pagina = Math.min(v.pagina, a.n); v.segnalibri = v.segnalibri.filter(p => p <= a.n);
        metti.push(['volumi', v], ['file', {id: v.id, buf: a.buf}], ['testi', {id: v.id, p: a.pagine, s: a.schede}]);
        await scrivi(metti); testiC = null; await carica(); x.dataset.fatto = 1; ult = s.id; if (v.scan || !(a.schede.personaggi.length + a.schede.luoghi.length) && Ocr.illeggibile(a.pagine)) scans.push(v.id);
      }
      d.close(); toast(X.length > 1 ? num(X.length, 'PDF aggiunto', 'PDF aggiunti') : 'PDF aggiunto al diario');
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}
      if (location.hash === '#/avventura/' + ult) await mostra(); else location.hash = '#/avventura/' + ult;
      codaOcr(scans);
    } catch (err) { console.error(err); b.disabled = false; b.textContent = 'Riprova'; $('[data-e]', d).textContent = erroreSpazio(err); }
  };
};

const modSaga = s => {
  const n = !s; s = s || {id: nid(), titolo: '', edizione: '', livelli: '', stato: STATI[0], descr: '', cop: null, creata: Date.now()};
  const d = finestra(`<form method="dialog"><h2>${n ? 'Nuova avventura' : 'Modifica l\'avventura'}</h2><label for="mt">Titolo</label><input id="mt" required value="${esc(s.titolo)}">
   <div class="due"><div><label for="me">Edizione di D&amp;D</label><select id="me"><option value="">Non indicata</option>${opz(EDIZ, s.edizione)}</select></div><div><label for="ml">Livelli</label><input id="ml" placeholder="1-20" value="${esc(s.livelli)}"></div></div>
   <label for="ms">A che punto è</label><select id="ms">${opz(STATI, s.stato)}</select>
   <label for="md">Di cosa parla</label><textarea id="md">${esc(s.descr)}</textarea>
   <label for="mc">Immagine di copertina</label>${copDi(s) ? `<div class="copora"><img alt="Copertina di adesso" src="${s.cop ? url('s' + s.id, s.cop) : url('v' + volDi(s.id)[0].id, copDi(s))}"><button type="button" data-scop>${ic.salva}Scarica la copertina</button></div>` : ''}<input id="mc" type="file" accept="image/*"><p class="soft">${s.cop ? 'Ne hai già scelta una.' : 'Se non la scegli, uso la prima pagina del primo PDF.'}</p>
   ${s.cop ? '<label class="chk"><input type="checkbox" id="mx"><span>Togli l\'immagine e torna alla prima pagina del PDF</span></label>' : ''}
   <p class="err" data-e></p><div class="row fine"><button class="pri">Salva</button><button type="button" data-chiudi>Annulla</button>${n ? '' : '<button type="button" class="del" data-elim>Elimina l\'avventura</button>'}</div></form>`);
  if ($('[data-scop]', d)) $('[data-scop]', d).onclick = () => scaricaCop(s.id);
  $('form', d).onsubmit = async e => { e.preventDefault(); const tt = $('#mt', d).value.trim(); if (!tt) return;
    if (D.saghe.some(x => x.id !== s.id && chiave(x.titolo) === chiave(tt))) { $('[data-e]', d).textContent = 'Hai già un\'avventura con questo titolo.'; return; }
    let cop = $('#mx', d) && $('#mx', d).checked ? null : s.cop; const f = $('#mc', d).files[0];
    try { if (f) { const b = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); cop = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)).then(b => b.arrayBuffer()); }
    } catch (_) { $('[data-e]', d).textContent = 'Non riesco a leggere questa immagine. Provane un\'altra.'; return; }
    try { await scrivi([['saghe', {...s, titolo: tt, edizione: $('#me', d).value, livelli: $('#ml', d).value.trim(), stato: $('#ms', d).value, descr: $('#md', d).value.trim(), cop}]]); } catch (x) { $('[data-e]', d).textContent = erroreSpazio(x); return; }
    await carica(); d.close(); if (n) location.hash = '#/avventura/' + s.id; else mostra(); };
  if (!n) $('[data-elim]', d).onclick = async () => { const V = D.volumi.filter(v => v.sagaId === s.id), N = D.note.filter(x => x.sagaId === s.id);
    if (!await conferma('Eliminare «' + s.titolo + '»?', `Spariscono anche ${num(volDi(s.id).length, 'PDF', 'PDF')}, le mappe aggiunte e ${num(N.length, 'nota', 'note')}. ${Sinc.stato().email ? 'Vale per tutti i tuoi dispositivi. ' : ''}Non si può annullare.`, 'Elimina l\'avventura')) return;
    await scrivi([], [['saghe', s.id], ...V.flatMap(v => [['volumi', v.id], ['file', v.id], ['testi', v.id]]), ...N.map(x => ['note', x.id])]); testiC = null; await carica(); d.close(); location.hash = '#/avventure'; };
};

const modVol = v => {
  const d = finestra(`<form method="dialog"><h2>Modifica il PDF</h2><label for="vt">Titolo</label><input id="vt" required value="${esc(v.titolo)}"><label for="vk">Che cos'è</label><select id="vk">${opz(TIPI, v.tipo)}</select>
   <label for="vs">Avventura</label><select id="vs">${D.saghe.map(s => `<option value="${s.id}"${s.id === v.sagaId ? ' selected' : ''}>${esc(s.titolo)}</option>`).join('')}</select>
   <label for="vo">Posizione nell'avventura</label><input id="vo" type="number" step="any" value="${v.ordine ?? 1}">
   <div class="row fine"><button class="pri">Salva</button><button type="button" data-sc>Scarica il PDF</button><button type="button" data-ocr>Riconosci il testo</button><button type="button" class="del" data-elim>Elimina</button><button type="button" data-chiudi>Annulla</button></div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); const t = $('#vt', d).value.trim(); if (!t) return; await scrivi([['volumi', {...v, titolo: t, tipo: $('#vk', d).value, sagaId: $('#vs', d).value, ordine: parseFloat($('#vo', d).value) || 0}]]); await carica(); d.close(); mostra(); };
  $('[data-ocr]', d).onclick = () => { d.close(); chiediOcr(v.id); };
  $('[data-sc]', d).onclick = async () => scarica(new Blob([(await uno('file', v.id)).buf], {type: 'application/pdf'}), v.titolo.replace(/[\\/:*?"<>|]+/g, ' ') + '.pdf');
  $('[data-elim]', d).onclick = async () => { if (!await conferma('Eliminare «' + v.titolo + '»?', 'Il PDF, i suoi segnalibri e il punto di lettura spariscono. Non si può annullare.', 'Elimina il PDF')) return; await scrivi([], [['volumi', v.id], ['file', v.id], ['testi', v.id]]); testiC = null; await carica(); d.close(); mostra(); };
};

const modNota = (sid, x, rif, fatto = mostra) => {
  const n = !x; x = x || {id: nid(), sagaId: sid, data: oggi(), titolo: '', testo: '', creata: Date.now(), ...(rif || {})};
  const d = finestra(`<form method="dialog"><h2>${n ? 'Nuova nota' : 'Modifica la nota'}</h2>${x.pag ? `<p class="soft">Collegata a pagina ${x.pag} di «${esc((vol(x.volId) || {}).titolo || 'PDF eliminato')}»</p>` : ''}<label for="nt">Titolo</label><input id="nt" required value="${esc(x.titolo)}"><label for="nd">Data</label><input id="nd" type="date" required value="${esc(x.data)}"><label for="nx">Nota</label><textarea id="nx">${esc(x.testo)}</textarea>
   <div class="row fine"><button class="pri">Salva</button><button type="button" data-chiudi>Annulla</button>${n ? '' : '<button type="button" class="del" data-elim>Elimina</button>'}</div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); const t = $('#nt', d).value.trim(); if (!t) return; await scrivi([['note', {...x, titolo: t, data: $('#nd', d).value, testo: $('#nx', d).value.trim()}]]); await carica(); d.close(); toast('Nota salvata'); fatto(); };
  if (!n) $('[data-elim]', d).onclick = async () => { if (!await conferma('Eliminare la nota?', '«' + x.titolo + '» sparisce dal diario. Non si può annullare.', 'Elimina la nota')) return; await scrivi([], [['note', x.id]]); await carica(); d.close(); fatto(); };
};

/* ---------- copia di sicurezza: un solo file con PDF, note e segnalibri ---------- */
const scarica = (b, nome) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000); };
// ---- riscaricare le immagini caricate ----
const nomeFile = t => (t || '').replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 100) || 'immagine';
const copDi = s => s && (s.cop || (volDi(s.id)[0] || {}).cop) || null;
const scaricaCop = sid => { const s = saga(sid), b = copDi(s); if (!b) return; scarica(new Blob([b], {type: 'image/jpeg'}), nomeFile('Copertina ' + s.titolo) + '.jpg'); toast('Copertina scaricata'); };
// la mappa caricata esce com'è salvata, senza ricomprimerla
const jpgMappa = async v => { const {buf} = await uno('file', v.id), j = Map2.daPdf(buf); return j || new Uint8Array(await (await Map2.jpg(await Map2.rendi(await docDi(v.id), {p: 1, r: [0, 0, 1, 1]}, 4096), .92)).arrayBuffer()); };
const scaricaMappa = async vid => { try { scarica(new Blob([await jpgMappa(vol(vid))], {type: 'image/jpeg'}), nomeFile(vol(vid).titolo) + '.jpg'); toast('Immagine scaricata'); } catch (e) { console.error(e); toast('Non riesco a scaricare questa immagine'); } };
const scaricaMappe = async sid => { toast('Preparo le immagini…'); try { const visti = new Set(), F = []; for (const v of mappeDi(sid)) { const b = nomeFile(v.titolo); let n = b, i = 2; while (visti.has(n.toLowerCase())) n = `${b} ${i++}`; visti.add(n.toLowerCase()); F.push([n + '.jpg', await jpgMappa(v)]); } scarica(Map2.zip(F), nomeFile('Mappe ' + saga(sid).titolo) + '.zip'); toast(num(F.length, 'immagine scaricata', 'immagini scaricate')); } catch (e) { console.error(e); toast('Non riesco a scaricare le immagini'); } };
const MAGIA = 'SAGHE1\n';
const copia = async () => {
  const bin = [], metti = b => { if (!b) return null; bin.push(b); return {b: bin.length - 1, n: b.byteLength}; };
  const J = {quando: new Date().toISOString(), saghe: D.saghe.map(s => ({...s, cop: metti(s.cop)})), volumi: D.volumi.map(v => ({...v, cop: metti(v.cop)})), note: D.note, testi: (await tutti('testi')).map(({m, ...t}) => t), file: []};
  for (const v of D.volumi) J.file.push({id: v.id, buf: metti((await uno('file', v.id)).buf)});
  J.bin = bin.map(b => b.byteLength);
  const t = new TextEncoder().encode(JSON.stringify(J)), l = new DataView(new ArrayBuffer(4)); l.setUint32(0, t.length);
  scarica(new Blob([MAGIA, l, t, ...bin]), 'diario-avventure-' + oggi() + '.diario'); toast('Copia di sicurezza creata');
};
const ripristina = async f => {
  try {
    if (await f.slice(0, 7).text() !== MAGIA) throw 0;
    const n = new DataView(await f.slice(7, 11).arrayBuffer()).getUint32(0), J = JSON.parse(await f.slice(11, 11 + n).text());
    const off = []; let o = 11 + n; for (const b of J.bin) { off.push(o); o += b; } if (o !== f.size) throw 0;
    if (!await conferma('Ripristinare questa copia?', `Contiene ${num(J.saghe.length, 'avventura', 'avventure')} e ${num(J.volumi.length, 'PDF', 'PDF')}, salvati il ${new Date(J.quando).toLocaleDateString('it-IT')}. Quello che è già nel diario resta; le stesse avventure tornano com'erano nella copia.`, 'Ripristina la copia')) return;
    const leggi = x => x ? f.slice(off[x.b], off[x.b] + x.n).arrayBuffer() : null;
    for (const s of J.saghe) await scrivi([['saghe', {...s, cop: await leggi(s.cop)}]]);
    for (const v of J.volumi) await scrivi([['volumi', {...v, cop: await leggi(v.cop)}], ['file', {id: v.id, buf: await leggi(J.file.find(x => x.id === v.id).buf)}], ['testi', J.testi.find(x => x.id === v.id)]]);
    await scrivi(J.note.map(x => ['note', x])); testiC = null; await carica(); mostra(); toast('Copia ripristinata');
  } catch (e) { console.error(e); finestra(`<h2>Copia non ripristinata</h2><p class="soft">${e === 0 || e instanceof SyntaxError ? 'Questo file non è una copia del Diario delle Avventure, oppure è incompleto.' : esc(erroreSpazio(e))}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`); }
};
const impostazioni = async () => {
  let sp = ''; try { const e = await navigator.storage.estimate(); sp = `Il diario occupa circa ${peso(D.volumi.reduce((a, v) => a + v.peso, 0))}; il browser gli lascia fino a ${peso(e.quota)}.`; } catch (_) {}
  const d = finestra(`<h2>Copia di sicurezza</h2><p class="soft">La copia mette PDF, note, segnalibri e schede in un unico file da conservare. Lo riprendi quando vuoi, anche su un altro dispositivo, con «Ripristina copia». ${sp}</p><div class="row fine"><button class="pri" data-c ${D.saghe.length ? '' : 'disabled'}>Crea la copia</button><button data-chiudi>Chiudi</button></div>`);
  $('[data-c]', d).onclick = async e => { e.target.disabled = true; try { await copia(); d.close(); } catch (x) { console.error(x); toast('Non riesco a creare la copia.'); e.target.disabled = false; } };
};

/* ---------- pagine ---------- */
const coper = (s, v, ed) => { const b = s && s.cop ? `<img class="piena" alt="" src="${url('s' + s.id, s.cop)}">` : v ? (u => `<div class="sf" style="background-image:url('${u}')"></div><img class="lib" alt="" src="${u}">`)(url('v' + v.id, v.cop)) : ic.libro; return `<div class="cover">${b}${ed ? `<span class="ed">${esc(ed)}</span>` : ''}</div>`; };
const edTxt = s => !s.edizione ? '' : s.edizione === 'Altro' ? 'Altro gioco' : 'D&D ' + s.edizione;
const ultimo = vs => vs.filter(v => v.letto).sort((a, b) => b.letto - a.letto)[0];
const perc = v => v.n < 2 ? (v.letto ? 100 : 0) : Math.round((v.pagina - 1) / (v.n - 1) * 100);
const formCerca = (q, t) => `<form class="cerca" data-cerca><input type="search" name="q" aria-label="${t}" placeholder="${t}" value="${esc(q)}"><button class="oro" aria-label="Cerca">${ic.cerca}</button></form>`;

const sincBot = () => Sinc.stato().email ? 'Account' : 'Accedi con Google';
const sincTxt = () => { const s = Sinc.stato(); return esc(s.testo || (!s.email ? '' : s.stato === 'offline' ? 'Senza rete: le modifiche partono appena torni in linea.' : s.quando ? 'Sincronizzato con ' + s.email : 'Collegato come ' + s.email)); };
const aggSinc = () => { $$('[data-sinc=bot]').forEach(e => e.textContent = sincBot()); $$('[data-sinc=txt]').forEach(e => e.innerHTML = sincTxt()); };
// ---- nome utente Master del Tavolo ----
const errUt = e => { const c = e && e.code || ''; return c === 'nome' ? 'Scrivi il nome utente.' : c === 'non-master' ? 'Questo nome utente non ha più i poteri da Master sul Tavolo. Chiedi al proprietario del Tavolo.' : /invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/i.test(c) ? 'Nome utente o password sbagliati. Sono gli stessi che usi sul Tavolo.' : /too-many/.test(c) ? 'Troppi tentativi: aspetta qualche minuto.' : /network/.test(c) || navigator.onLine === false ? 'Manca la rete. Riprova quando sei in linea.' : 'Accesso non riuscito. Riprova fra poco.'; };
const collegaTavolo = poi => { const g = !Sinc.stato().email, d = finestra(`<form method="dialog"><h2>Collega il Tavolo</h2><p class="soft">Usa il nome utente e la password con cui entri come Master sul Tavolo. ${g ? '' : `Resti collegato anche come ${esc(Sinc.stato().email)}. `}Si fa una volta per dispositivo.</p><label for="tn">Nome utente</label><input id="tn" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required><label for="tp">Password</label><input id="tp" type="password" autocomplete="current-password" required><p class="err" data-e role="alert"></p><div class="row fine"><button class="pri">Collega</button>${Sinc.stato().prop || !g ? '' : '<button type="button" data-goo>Entro con Google</button>'}<button type="button" data-chiudi>Annulla</button></div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); const b = $('.pri', d); b.disabled = true; b.textContent = 'Collego…'; $('[data-e]', d).textContent = ''; try { const t = await Sinc.tavoloEntra($('#tn', d).value, $('#tp', d).value); d.close(); toast(t.sp ? `Collegato al tavolo di ${t.nome}` : `Collegato al Tavolo come ${t.nome}`); if (poi) poi(); } catch (x) { console.warn(x && x.code); if (!d.isConnected) return; b.disabled = false; b.textContent = 'Collega'; $('[data-e]', d).textContent = errUt(x); } };
  const q = $('[data-goo]', d); if (q) q.onclick = async () => { d.close(); await account(); for (let i = 0; i < 20 && !Sinc.stato().email; i++) await new Promise(r => setTimeout(r, 100)); if (Sinc.stato().prop) { if (poi) poi(); } else if (Sinc.stato().email) collegaTavolo(poi); }; };
// riquadro nella finestra Account
const rigaTavolo = async d => { const b = $('[data-tav]', d); if (!b) return; let t = null; try { t = await Sinc.tavolo(); } catch (e) { console.error(e); b.innerHTML = ''; return; } if (!d.isConnected) return;
  b.innerHTML = `<h4>Il Tavolo</h4><p class="soft">${t && t.utente ? `Collegato con il nome utente ${esc(t.nome)}${t.sp ? ', nel suo tavolo.' : ', nel Tavolo principale.'}` : t ? 'Usi il tuo account Google, che è il proprietario del Tavolo.' : 'Se hai un nome utente da Master sul Tavolo, collegalo: potrai portarci mappe e incontri.'}</p><div class="row"><button data-tc>${t && t.utente ? 'Cambia nome utente' : 'Collega un nome utente'}</button>${t && t.utente ? '<button data-ts>Scollega</button>' : ''}</div>`;
  $('[data-tc]', b).onclick = () => { d.close(); collegaTavolo(); }; const s = $('[data-ts]', b); if (s) s.onclick = async () => { await Sinc.tavoloEsci(); rigaTavolo(d); toast('Tavolo scollegato'); }; };
const account = async () => {
  if (!Sinc.stato().email) { try { await Sinc.entra(); } catch (e) { console.error(e); const c = e && e.code || ''; if (/popup-closed|cancelled-popup/.test(c)) return; finestra(`<h2>Accesso non riuscito</h2><p class="soft">${/popup-blocked/.test(c) ? 'Il browser ha bloccato la finestra di Google. Consenti i popup per questo sito e riprova.' : /network/.test(c) ? 'Manca la rete. Riprova quando sei in linea.' : /unauthorized-domain/.test(c) ? 'Firebase non riconosce ancora questo indirizzo fra i domini autorizzati.' : 'Google non ha completato l\'accesso. Riprova fra poco.'}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`); } return; }
  if (!Sinc.stato().prop) { const d = finestra(`<h2>Il tuo account</h2><p class="soft">Sei collegato come ${esc(Sinc.stato().email)}. Qui ricevi le avventure che ti mandano; il diario resta salvato su questo dispositivo.</p><div data-tav></div><div class="row fine"><button class="pri" data-chiudi>Chiudi</button><button data-esci>Esci dall'account</button></div>`); rigaTavolo(d); $('[data-esci]', d).onclick = async () => { d.close(); await Sinc.esci(); toast('Sei uscito. Le avventure restano su questo dispositivo.'); }; return; }
  const d = finestra(`<h2>Sincronizzazione</h2><p class="soft">Sei collegato come ${esc(Sinc.stato().email)}. Avventure, PDF, note, segnalibri e schede sono uguali su tutti i dispositivi dove entri con questo account.</p><p data-sinc="txt" style="margin-top:12px">${sincTxt()}</p><div data-tav></div><div class="row fine"><button class="pri" data-ora>Sincronizza ora</button><button data-esci>Esci dall'account</button><button data-chiudi>Chiudi</button></div>`);
  rigaTavolo(d); $('[data-ora]', d).onclick = () => { d.close(); Sinc.sincronizza(); }; $('[data-esci]', d).onclick = async () => { d.close(); await Sinc.esci(); toast('Sei uscito. Le avventure restano su questo dispositivo.'); };
};
// ---- avventure da un diario all'altro ----
const LINK = 'https://herdomina-ita.github.io/saghe/';
const erroreCond = e => /permission-denied/.test(e && e.code || '') ? (Sinc.stato().prop ? 'Firebase non accetta ancora la condivisione: vanno pubblicate le regole nuove.' : 'Puoi mandare avventure solo a chi usa già il diario con te, dopo averne ricevuta una.') : navigator.onLine === false ? 'Manca la rete. Riprova quando sei in linea.' : e && e.name === 'QuotaExceededError' ? 'Su questo dispositivo non c\'è abbastanza spazio.' : /resource-exhausted|unauthenticated/.test(e && e.code || '') ? Sinc.errore(e) : 'Non è andata a buon fine. Riprova fra poco.';
const condividi = async sid => {
  if (!Sinc.stato().email) { await account(); for (let i = 0; i < 20 && !Sinc.stato().email; i++) await new Promise(r => setTimeout(r, 100)); if (!Sinc.stato().email) return; }
  const S = D.saghe.filter(s => volDi(s.id).length); if (!S.length) { finestra('<h2>Condividi avventura</h2><p class="soft">Non hai ancora avventure con un PDF da mandare.</p><div class="row fine"><button data-chiudi>Chiudi</button></div>'); return; }
  const d = finestra(`<form method="dialog"><h2>Condividi avventura</h2><label for="cs">Avventura</label><select id="cs">${S.map(s => `<option value="${s.id}"${s.id === sid ? ' selected' : ''}>${esc(s.titolo)}</option>`).join('')}</select><label for="ca">Email Google di chi la riceve</label><input id="ca" type="text" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" required autocomplete="email" placeholder="nome@gmail.com"><label class="chk"><input type="checkbox" id="cn"><span>Manda anche le note del Master</span></label><p class="soft" data-info style="margin-top:12px"></p><p class="err" data-e role="alert"></p><div class="barra" data-b hidden style="margin-top:12px"><i style="width:0"></i></div><div class="row fine"><button class="pri" data-manda>Manda</button><button type="button" data-chiudi>Annulla</button></div><div data-inviati></div></form>`);
  const info = () => { const V = volDi($('#cs', d).value), nm = mappeDi($('#cs', d).value), p = [...V, ...nm].reduce((a, v) => a + (v.peso || 0), 0), n = D.note.filter(x => x.sagaId === $('#cs', d).value).length; $('[data-info]', d).textContent = `Mandi ${num(V.length, 'PDF', 'PDF')}${nm.length ? ', ' + num(nm.length, 'mappa', 'mappe') : ''} (${peso(p)}) e le schede che hai modificato. Restano a te il punto a cui sei arrivato e i segnalibri.`; $('#cn', d).closest('label').hidden = !n; }; info(); $('#cs', d).onchange = info;
  const elenco = async () => { const R = Sinc.rete(), I = Cond.inviati().filter(x => x.ok).reverse().slice(0, 6), b = $('[data-inviati]', d); if (!R || !I.length) { b.innerHTML = ''; return; } const st = await Promise.all(I.map(x => Cond.inAttesa(R.F, R.db, x).catch(() => null))); b.innerHTML = `<h4>Già mandate</h4><ul class="comp inv">${I.map((x, i) => `<li><span>${esc(x.titolo)}<small>${esc(x.a)} · ${st[i] === null ? 'stato non disponibile' : st[i] ? 'in attesa' : 'ricevuta o rifiutata'}</small></span>${st[i] ? `<button type="button" data-ann="${i}">Annulla l'invio</button>` : ''}</li>`).join('')}</ul>`; $$('[data-ann]', b).forEach(q => q.onclick = async () => { q.disabled = true; q.textContent = 'Annullo…'; try { await Cond.annulla(R.F, R.db, I[+q.dataset.ann]); } catch (e) { $('[data-e]', d).textContent = erroreCond(e); } elenco(); }); }; elenco().catch(console.error);
  let va = false; d.addEventListener('cancel', e => { if (va) e.preventDefault(); });
  $('form', d).onsubmit = async e => { e.preventDefault(); if (va) return; const a = $('#ca', d).value.trim().toLowerCase(), err = t => { $('[data-e]', d).textContent = t; }, R = Sinc.rete(), s = saga($('#cs', d).value), V = volDi(s.id); err('');
    if (!Cond.mailOk(a)) { const c = Cond.correggi(a); if (c) { $('#ca', d).value = c; return err(`L'indirizzo aveva un carattere strano: intendevi ${c}? Se è giusto premi di nuovo Manda.`); } return err('Controlla l\'indirizzo email: niente spazi né lettere accentate.'); } if (a === R.io) return err('Questo è il tuo indirizzo: serve quello dell\'altra persona.');
    va = true; $$('button,input,select', d).forEach(x => x.disabled = true); const b = $('[data-b]', d); b.hidden = false; $('[data-info]', d).textContent = 'Preparo l\'avventura…';
    try { const P = await Cond.fai(s, [...V, ...mappeDi(s.id)], $('#cn', d).checked ? D.note.filter(x => x.sagaId === s.id) : [], uno); if (P.length > Cond.MASSIMO) throw Object.assign(new Error('peso'), {grande: P.length});
      await Cond.manda(R.F, R.db, R.io, R.prop, a, P, {titolo: s.titolo, pdf: V.length}, f => { $('i', b).style.width = f * 100 + '%'; $('[data-info]', d).textContent = `Mando «${s.titolo}»: ${Math.round(f * 100)}%. Lascia aperta questa pagina.`; });
      const t = `Ti ho mandato l'avventura «${s.titolo}». Apri ${LINK} e accedi con Google usando ${a}: la trovi nella pagina iniziale.`;
      d.innerHTML = `<h2>Avventura mandata</h2><p>«${esc(s.titolo)}» aspetta ${esc(a)} nella pagina iniziale del suo diario.</p><p class="soft" style="margin-top:10px">Il diario non manda email: avvisa tu chi la riceve. Deve aprire l'app e accedere con Google usando questo indirizzo.</p><div class="row fine">${navigator.share ? '<button class="pri" data-avv>Avvisa</button>' : ''}<a class="btn${navigator.share ? '' : ' pri'}" href="mailto:${encodeURIComponent(a)}?subject=${encodeURIComponent('Un\'avventura per te: ' + s.titolo)}&body=${encodeURIComponent(t)}">Scrivi un'email</a><button data-cop>Copia il messaggio</button><button data-chiudi>Chiudi</button></div>`;
      if ($('[data-avv]', d)) $('[data-avv]', d).onclick = () => navigator.share({text: t}).catch(() => {}); $('[data-cop]', d).onclick = async () => { try { await navigator.clipboard.writeText(t); toast('Messaggio copiato'); } catch { toast('Non riesco a copiare'); } };
    } catch (x) { console.error(x); $$('button,input,select', d).forEach(y => y.disabled = false); b.hidden = true; info(); err(x.grande ? `Questa avventura pesa ${peso(x.grande)}: il massimo è ${peso(Cond.MASSIMO)}.` : erroreCond(x)); } va = false; };
};
let ARR = [], prendo = '';
const aggArrivi = () => { for (const b of $$('[data-arrivi]')) { b.hidden = !ARR.length; b.innerHTML = ARR.map(x => `<article class="arrivo" data-arr="${esc(x.id)}"><div><h2>${esc(x.titolo)}</h2><p>Te la manda ${esc(x.da)} · ${num(+x.pdf || 0, 'PDF', 'PDF')}, ${peso(+x.peso || 0)}</p><p class="err" data-e role="alert"></p></div><div class="row"><button class="pri" data-az="accetta" data-id="${esc(x.id)}"${prendo ? ' disabled' : ''}>${prendo === x.id ? 'La prendo…' : 'Aggiungi al diario'}</button><button data-az="rifiuta" data-id="${esc(x.id)}"${prendo ? ' disabled' : ''}>Rifiuta</button></div></article>`).join(''); } };
let tArr = 0; const cercaArrivi = async () => { const R = Sinc.rete(); if (!R) { ARR = []; aggArrivi(); return; } if (prendo || Date.now() - tArr < 5000) return; tArr = Date.now(); try { ARR = await Cond.arrivi(R.F, R.db, R.io); aggArrivi(); await Cond.pulisci(R.F, R.db, R.io); for (const x of [...ARR]) if (!prendo) await accetta(x.id, true); } catch (e) { if (!/permission-denied/.test(e && e.code || '')) console.warn(e); } };
const accetta = async (id, auto) => { const R = Sinc.rete(), x = ARR.find(y => y.id === id); if (!R || !x || prendo) return; prendo = id; aggArrivi(); const art = () => $(`[data-arr="${CSS.escape(id)}"]`), dico = t => { const b = art() && $('[data-az=accetta]', art()); if (b) b.textContent = t; };
  try { const u = await Cond.prendi(R.F, R.db, R.io, x, f => dico(`La prendo: ${Math.round(f * 100)}%`)); dico('La metto nel diario…'); const {M, saga: s} = await Cond.apri(u, STATI[0]); await scrivi(M); testiC = null; ARR = ARR.filter(y => y.id !== id); prendo = ''; await carica(); toast(`${auto ? `${x.da} ti ha mandato «${s.titolo}»: ` : '«' + s.titolo + '» '}è nel tuo diario`); if (!auto || /^#\/(avventure)?$/.test(location.hash || '#/')) location.hash = '#/avventura/' + s.id; else mostra(); Cond.rifiuta(R.F, R.db, R.io, x).catch(console.error); }
  catch (e) { console.error(e); prendo = ''; aggArrivi(); const p = art() && $('[data-e]', art()); if (p) p.textContent = erroreCond(e); } };
const rifiutaArr = async id => { const R = Sinc.rete(), x = ARR.find(y => y.id === id); if (!R || !x || !await conferma('Rifiutare «' + x.titolo + '»?', 'Viene cancellata e chi te l\'ha mandata dovrà rimandarla.', 'Rifiuta')) return; ARR = ARR.filter(y => y.id !== id); tArr = Date.now() + 15000; aggArrivi(); try { await Cond.rifiuta(R.F, R.db, R.io, x); } catch (e) { toast(erroreCond(e)); ARR.push(x); aggArrivi(); } };
// controlla di nuovo quando torni nell'app e ogni pochi minuti
document.addEventListener('visibilitychange', () => { if (!document.hidden) cercaArrivi(); }); setInterval(() => { if (!document.hidden) cercaArrivi(); }, 180000);
const home = () => `<main class="band"><header class="testa"><p class="rev">Revisione ${REV}</p><div class="top"><h1>Il Diario delle Avventure</h1><div class="row"><button data-az="copia">Copia di sicurezza</button><button data-az="ripristina">Ripristina copia</button><button class="oro" data-az="account" data-sinc="bot">${sincBot()}</button><button class="oro" data-az="condividi">Condividi avventura</button></div></div><p class="sinc" data-sinc="txt" role="status">${sincTxt()}</p></header>
  <section data-arrivi hidden></section><section class="eroe"><div class="fig"></div><div class="txt"><h2>Tutte le tue avventure in un posto solo</h2><p>Ogni avventura con i suoi PDF e le tue note: il diario cerca una parola in tutti insieme e ricorda dove eri arrivato. Funziona anche senza rete.</p><a class="btn pri" href="#/avventure">Apri avventura</a></div></section>
  ${D.volumi.length ? `<h2 class="sez">Cerca in tutte le avventure</h2>${formCerca('', 'Un nome, un luogo, un mostro…')}` : ''}</main>`;
const pagSaghe = () => {
  const f = s => Math.max(s.creata, ...volDi(s.id).map(v => Math.max(v.letto, v.aggiunto))), S = [...D.saghe].sort((a, b) => f(b) - f(a));
  return `<main class="band"><header class="testa"><div class="top"><a class="btn" href="#/">${ic.ind}Inizio</a><div class="row"><button class="oro" data-az="pronte">${ic.libro}Avventure pronte</button>${S.length ? `<button class="pri" data-az="nuovaSaga">${ic.piu}Nuova avventura</button>` : ''}</div></div><p class="sinc" data-sinc="txt" role="status">${sincTxt()}</p></header><section data-arrivi hidden></section><h1 style="margin-bottom:20px">Le avventure</h1>
  ${S.length ? `<div class="shelf">${S.map(s => { const V = volDi(s.id); return `<a class="tome" href="#/avventura/${s.id}">${coper(s, V[0], edTxt(s))}<div class="body"><h3>${esc(s.titolo)}</h3>${s.descr ? `<p class="soft">${esc(s.descr)}</p>` : ''}<ul class="facts"><li>${esc(s.stato)}</li><li>${num(V.length, 'PDF', 'PDF')}</li>${V.length ? `<li>${num(V.reduce((a, v) => a + v.n, 0), 'pagina', 'pagine')}</li>` : ''}${s.livelli ? `<li>Livelli ${esc(s.livelli)}</li>` : ''}</ul><div class="go"><span>Apri avventura</span></div></div></a>`; }).join('')}</div>`
    : `<div class="vuoto"><p>Ancora nessuna avventura. Creane una, poi mettici dentro i suoi PDF.</p><button class="pri" data-az="nuovaSaga">${ic.piu}Crea la prima avventura</button>${Sinc.stato().email ? '' : `<p style="margin-top:18px">Ne hai già su un altro dispositivo?</p><button class="oro" data-az="account">Accedi con Google</button>`}</div>`}</main>`;
};

const pagSaga = id => {
  const s = saga(id); if (!s) return nulla('Questa avventura non c\'è più.');
  const V = volDi(id), u = ultimo(V) || V[0], N = D.note.filter(n => n.sagaId === id).sort((a, b) => b.data.localeCompare(a.data) || b.creata - a.creata);
  return `<main class="band"><header class="testa"><div class="top"><a class="btn" href="#/avventure">${ic.ind}Tutte le avventure</a><div class="row">${V.length ? `<button class="oro" data-az="condividi" data-id="${id}">Condividi</button>` : ''}<button data-az="modSaga" data-id="${id}">${ic.penna}Modifica</button></div></div></header>
  <section class="tsaga">${coper(s, V[0], edTxt(s)).replace(/<\/div>$/, copDi(s) ? `<button class="quad scop" data-az="scaricaCop" data-id="${id}" aria-label="Scarica la copertina" title="Scarica la copertina">${ic.salva}</button></div>` : '</div>')}<div class="inf"><h1>${esc(s.titolo)}</h1><ul class="facts"><li>${esc(s.stato)}</li>${s.livelli ? `<li>Livelli ${esc(s.livelli)}</li>` : ''}<li>${num(V.length, 'PDF', 'PDF')}</li></ul>${s.descr ? `<p class="descr">${esc(s.descr)}</p>` : ''}${u ? `<div><a class="btn pri" href="#/leggi/${u.id}">${u.letto ? 'Continua da pagina ' + u.pagina : 'Comincia a leggere'}</a></div>` : ''}</div>${V.length || s.sch ? `<nav class="due-sch">${Object.entries(SCH).map(([k, t]) => `<a href="#/avventura/${id}/${k}">${ic[k]}<span><b>${t.tit}</b><small data-n="${k}">…</small></span></a>`).join('')}<a class="lot" href="#/avventura/${id}/scontri">${ic.spade}<span><b>Scontri dell'avventura</b><small>Chi si combatte, con le statistiche</small></span></a><a href="#/avventura/${id}/mappe">${ic.mappe}<span><b>Mappe</b><small>${mappeDi(id).length ? num(mappeDi(id).length, 'aggiunta da te', 'aggiunte da te') + ', più quelle del PDF' : 'Quelle del PDF e le tue'}</small></span></a><a class="tav" href="#/avventura/${id}/missioni">${ic.tavolo}<span><b>Al tavolo</b><small>Missioni, tesori, nomi, spunti</small></span></a></nav>` : ''}</section>
  ${V.length ? `<div class="sultav"><b>${ic.tavolo}Prepara il Tavolo</b><div class="row">${botTav('mappe', id)}${botTav('incontri', id)}</div></div><section data-pref hidden></section>` : ''}${V.length ? `<h2 class="sez">Chiedi all'avventura</h2><form class="cerca chiedi" data-chiedi="${id}"><input type="search" name="q" enterkeyhint="send" autocomplete="off" aria-label="Fai una domanda sull'avventura, o cerca una parola" placeholder="Chiedi: chi sono i Muti?"><button class="pri" value="chiedi">${ic.stella}<span>Chiedi</span></button><button class="oro" value="cerca" aria-label="Cerca la parola nel PDF" title="Cerca la parola nel PDF">${ic.cerca}</button></form><div class="chat" data-chat="${id}"></div>` : ''}
  <h2 class="sez">I libri</h2>${V.length ? `<div class="voll">${V.map(v => `<article class="vol"><a href="#/leggi/${v.id}" tabindex="-1" aria-hidden="true"><img class="mini" alt="" src="${url('v' + v.id, v.cop)}"></a><div><h3><a href="#/leggi/${v.id}">${esc(v.titolo)}</a></h3><p class="soft">${esc(v.tipo)} · ${num(v.n, 'pagina', 'pagine')}${v.segnalibri.length ? ' · ' + num(v.segnalibri.length, 'segnalibro', 'segnalibri') : ''}</p>${v.letto ? `<div class="barra" role="img" aria-label="Sei a pagina ${v.pagina} di ${v.n}"><i style="width:${perc(v)}%"></i></div>` : ''}${v.scan && v.tv && (v.ocrV || 1) < Ocr.VOCR ? `<div class="scan"><p>Ora leggo meglio le pagine a due colonne: prima potevo mescolare le righe e inventare nomi. Rileggi questo PDF una volta per avere schede corrette.</p><button class="oro" data-az="rileggi" data-id="${v.id}"${(Ocr.stato() || {}).id === v.id ? ' hidden' : ''}>${v.ocrN ? `Riprendi da pagina ${v.ocrN + 1}` : 'Rileggi'}</button></div>` : ''}${v.scan && !v.tv ? `<div class="scan"><p>È una scansione: finché non ne leggo il testo, ricerca, personaggi e luoghi restano vuoti.</p><button class="oro" data-az="ocr" data-id="${v.id}"${(Ocr.stato() || {}).id === v.id ? ' hidden' : ''}>${v.ocrN ? `Riprendi da pagina ${v.ocrN + 1}` : 'Riconosci il testo'}</button></div>` : ''}</div><button class="quad" data-az="modVol" data-id="${v.id}" aria-label="Modifica ${esc(v.titolo)}">${ic.punti}</button></article>`).join('')}</div><div class="row" style="margin-top:14px"><button class="oro" data-az="importa">${ic.piu}Aggiungi PDF</button></div>` : `<div class="vuoto"><p>Questa avventura non ha ancora PDF.</p><button class="pri" data-az="importa">${ic.piu}Aggiungi PDF</button></div>`}
  <h2 class="sez">Note del Master</h2>${N.length ? `<div class="voci">${N.map(n => `<article class="voce"><p class="soft">${esc(dataIt(n.data))}</p><h3>${esc(n.titolo)}</h3><p class="t">${esc(n.testo)}</p><div class="row">${n.pag && vol(n.volId) ? `<a class="btn oro" href="#/leggi/${n.volId}/${Math.min(n.pag, vol(n.volId).n)}">Vai a pagina ${n.pag}</a>` : ''}<button data-az="modNota" data-id="${n.id}">${ic.penna}Modifica</button></div></article>`).join('')}</div><div class="row" style="margin-top:14px"><button class="oro" data-az="nuovaNota" data-id="${id}">${ic.piu}Nuova nota</button></div>` : `<div class="vuoto"><p>Cosa è successo al tavolo, cosa ricordare per la prossima volta.</p><button class="oro" data-az="nuovaNota" data-id="${id}">${ic.piu}Scrivi la prima nota</button></div>`}</main>`;
};
const nulla = t => `<main class="band"><div class="vuoto"><p>${t}</p><p style="margin-top:12px"><a class="btn" href="#/avventure">Torna alle avventure</a></p></div></main>`;

let testiC; const testi = async () => testiC ||= new Map((await tutti('testi')).map(t => [t.id, t.p.map(s => [s, piatto(s)])]));
const trova = (pp, q) => { const k = piatto(q.trim().replace(/\s+/g, ' ')), out = []; if (k.length < 2) return out; pp.forEach(([s, f], i) => { let j = f.indexOf(k), n = 0; const primo = j; while (j >= 0) { n++; j = f.indexOf(k, j + k.length); } if (n) { const a = Math.max(0, primo - 50), b = primo + k.length; out.push({p: i + 1, n, h: (a ? '…' : '') + esc(s.slice(a, primo)) + '<mark>' + esc(s.slice(primo, b)) + '</mark>' + esc(s.slice(b, b + 90)) + (b + 90 < s.length ? '…' : '')}); } }); return out; };
const pagCerca = async (q, sid) => {
  const s = sid && saga(sid), T = await testi(), V = (s ? volDi(sid) : D.volumi); let tot = 0;
  const G = V.map(v => { const r = trova(T.get(v.id) || [], q); tot += r.reduce((a, x) => a + x.n, 0); return {v, r}; }).filter(g => g.r.length).sort((a, b) => b.r.length - a.r.length);
  const k = piatto(q.trim()), N = k.length < 2 ? [] : D.note.filter(n => (!sid || n.sagaId === sid) && piatto(n.titolo + ' ' + n.testo).includes(k));
  return `<main class="band"><header class="testa"><div class="top"><a class="btn" href="${s ? '#/avventura/' + sid : '#/'}">${ic.ind}${s ? esc(s.titolo) : 'Inizio'}</a></div></header>${formCerca(q, s ? 'Cerca in ' + esc(s.titolo) : 'Cerca in tutte le avventure').replace('data-cerca', `data-cerca="${sid || ''}"`)}
  <p class="soft" style="margin-top:14px" role="status">${k.length < 2 ? 'Scrivi almeno due lettere.' : tot || N.length ? `«${esc(q)}»: ${num(tot, 'volta', 'volte')} in ${num(G.length, 'PDF', 'PDF')}${N.length ? ' e in ' + num(N.length, 'nota', 'note') : ''}` : `Nessun risultato per «${esc(q)}». Prova con una parola sola o più corta.`}${daLeggere(sid).length ? ` Non ho cercato in ${daLeggere(sid).map(v => '«' + esc(v.titolo) + '»').join(', ')}: ${daLeggere(sid).length > 1 ? 'sono scansioni' : 'è una scansione'} senza testo.` : ''}</p>
  ${N.length ? `<h2 class="sez">Nelle note</h2>${N.map(n => `<a class="ris" href="#/avventura/${n.sagaId}"><b>${esc(n.titolo)}</b><br>${esc(n.testo.slice(0, 140))}</a>`).join('')}` : ''}
  ${G.map(g => `<h2 class="sez">${esc(g.v.titolo)}</h2>${s ? '' : `<p class="soft" style="margin:-8px 0 10px">${esc(saga(g.v.sagaId).titolo)}</p>`}${g.r.slice(0, 40).map(x => `<a class="ris" href="#/leggi/${g.v.id}/${x.p}?q=${encodeURIComponent(q)}"><b>Pagina ${x.p}</b>${x.n > 1 ? ` <span class="soft">· ${x.n} volte</span>` : ''}<br>${x.h}</a>`).join('')}${g.r.length > 40 ? `<p class="soft">Altre ${g.r.length - 40} pagine: aprilo e cerca lì dentro per vederle tutte.</p>` : ''}`).join('')}</main>`;
};

/* ---------- scansioni: riconoscimento del testo ---------- */
const testoOcr = (t, i, p) => { const o = t && t.o && t.o[i - 1]; if (!o) return null; const [x0, , , y1] = p.view; return Ocr.pezzi(o.map(r => [r[0], r[1] + x0, r[2], r[3], r[4]]), y1); };
const barraOcr = testo => { let b = $('#lav'); if (!testo) { b && b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'lav'; b.setAttribute('role', 'status'); b.innerHTML = '<div><p></p><div class="barra"><i></i></div></div><button>Interrompi</button>'; $('button', b).onclick = () => { Ocr.ferma(); $('button', b).disabled = true; $('p', b).textContent = 'Finisco la pagina e mi fermo…'; }; document.body.append(b); } if (!$('button', b).disabled) $('p', b).textContent = testo; const s = Ocr.stato(); if (s) $('.barra i', b).style.width = s.i / s.n * 100 + '%'; };
// un PDF senza testo leggibile parte da solo appena aggiunto; più PDF insieme si mettono in fila
const fila = []; const codaOcr = async ids => { fila.push(...ids); if (Ocr.stato() || codaOcr.va) return; codaOcr.va = 1; try { while (fila.length) { const id = fila.shift(); if (vol(id) && !await faiOcr(id, 'auto')) fila.length = 0; } } finally { codaOcr.va = 0; } };
const chiediOcr = id => {
  const v = vol(id); if (!v) return; if (Ocr.stato() || codaOcr.va) { toast('Sto già leggendo un altro PDF: aspetta che finisca.'); return; }
  const tel = matchMedia('(pointer:coarse)').matches;
  const d = finestra(`<form method="dialog"><h2>Riconosci il testo</h2><p class="soft">${v.scan ? `«${esc(v.titolo)}» è una scansione: le pagine sono fotografie. Posso leggerle e ricavarne il testo, così funzionano la ricerca, i personaggi e i luoghi.` : `«${esc(v.titolo)}» contiene già del testo. Rileggilo dalle immagini solo se la ricerca dà parole sbagliate.`} Il PDF resta com'è.</p>
   <label for="ol">In che lingua è scritto?</label><select id="ol"><option value="auto">Scoprilo da solo</option><option value="ita">Italiano</option><option value="eng">Inglese</option><option value="ita+eng">Italiano e inglese</option></select>
   <p class="soft" style="margin-top:14px">Di solito servono da 2 a 10 secondi a pagina: per ${num(v.n, 'pagina', 'pagine')} metti in conto ${v.n > 60 ? 'da qualche minuto a mezz\'ora o più' : 'qualche minuto'}. Nel frattempo puoi usare il diario, ma tienilo aperto. Se lo chiudi, riprende da dove era.${tel && v.n > 40 ? ' <b>Dal PC è molto più veloce</b>, e con l\'account Google il risultato arriva anche qui.' : ''}</p><div class="row fine"><button class="pri">${v.ocrN ? 'Riprendi' : 'Comincia'}</button><button type="button" data-chiudi>Non ora</button></div></form>`);
  $('form', d).onsubmit = e => { e.preventDefault(); const l = $('#ol', d).value; d.close(); faiOcr(id, l); };
};
const faiOcr = async (id, lingua) => {
  let doc, fatto = false, i0 = null, t00 = 0; const v0 = vol(id), forza = !v0.scan || !!v0.tv;
  try {
    const t0 = await uno('testi', id), O = v0.ocrN && t0.o ? t0.o : Array(v0.n).fill(null), P = [...t0.p]; let dopo = 0;
    const metti = (extra, opz) => { const v = D.volumi.find(x => x.id === id); if (!v) { Ocr.ferma(); return; } Object.assign(v, extra); return scrivi([['volumi', v], ['testi', {...t0, o: O, p: P, s: extra.s || t0.s}]].map(([s, x]) => [s, s === 'volumi' ? (({s, ...r}) => r)(x) : x]), [], opz); };
    Ocr.pronto(); barraOcr('Preparo la lettura…'); doc = await apriPdf((await uno('file', id)).buf);
    setTimeout(() => $$(`.scan [data-id="${id}"]`).forEach(b => b.hidden = true), 0);
    const finito = await Ocr.riconosci({id, doc, lingua, gia: O, salta: i => !forza && !Ocr.pochi(t0.p[i - 1]),
      avanti: (i, n) => { if (i0 === null) { i0 = i; t00 = Date.now(); } const f = i - i0, m = f >= 8 ? Math.ceil((Date.now() - t00) / f * (n - i) / 60000) : 0; barraOcr(`Leggo «${v0.titolo}»: pagina ${i} di ${n}${m ? `, ancora circa ${num(m, 'minuto', 'minuti')}` : ''}`); },
      pagina: async (i, R) => { if (!vol(id)) { Ocr.ferma(); return; } O[i - 1] = R; P[i - 1] = testoPagina(Ocr.pezzi(R, v0.misure[i - 1][1])).s; if (++dopo % 5 === 0) await metti({ocrN: O.filter(Boolean).length}, {remoto: 1}); }});
    if (!vol(id)) return true;
    if (!finito) { await metti({ocrN: O.filter(Boolean).length}, {remoto: 1}); toast('Lettura interrotta: puoi riprenderla quando vuoi.'); }
    else {
      barraOcr('Cerco personaggi e luoghi…'); const g = []; for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); g.push(testoOcr({o: O}, i, p) || await p.getTextContent()); }
      await metti({tv: Date.now(), ocrN: 0, ocrV: Ocr.VOCR, s: await schedePdf(doc, g)}); const v = vol(id); if (v) delete v.s; fatto = true;
      toast('Testo riconosciuto: ora puoi cercare in «' + v0.titolo + '»');
    }
  } catch (e) { console.error(e); finestra(`<h2>Lettura non riuscita</h2><p class="soft">${e && e.name === 'QuotaExceededError' ? esc(erroreSpazio(e)) : 'Non riesco ad avviare il riconoscimento del testo. La prima volta serve la rete per scaricarlo: controlla la connessione e riprova.'}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`); }
  finally { doc && doc.destroy(); barraOcr(''); testiC = null; await carica(); if (!L && !$('dialog')) mostra(); }
  return fatto;
};
// i PDF già nel diario: controllo una volta se sono scansioni
const segnaScansioni = async sid => { let n = 0; for (const v of volDi(sid)) if (v.scan === undefined) { const t = await uno('testi', v.id); if (!t) continue; v.scan = Ocr.scansione(t.p) ? 1 : 0; n += v.scan; await scrivi([['volumi', v]], [], {remoto: 1}); } return n; };
const daLeggere = sid => D.volumi.filter(v => (!sid || v.sagaId === sid) && v.scan && !v.tv);

/* ---------- personaggi e luoghi ---------- */
const SCH = {personaggi: {tit: 'Personaggi importanti', uno: 'personaggio', piu: 'personaggi', altri: 'Altri personaggi', dove: 'Dove si incontra', nuovo: 'Nuovo personaggio'}, luoghi: {tit: 'Luoghi di interesse', uno: 'luogo', piu: 'luoghi', altri: 'Luoghi da visitare', dove: 'Dove si trova', nuovo: 'Nuovo luogo'}};
// la schermata «Al tavolo»: le stesse schede, con la spunta
const TAV = {missioni: {tit: 'Missioni', uno: 'missione', piu: 'missioni', imp: 'Trama principale', altri: 'Missioni secondarie', dove: 'Dove', cosa: 'Chi la affida', nuovo: 'Nuova missione', fatto: 'Completata', fatti: 'completate'}, oggetti: {tit: 'Oggetti magici', uno: 'oggetto', piu: 'oggetti', imp: 'Oggetti importanti', altri: 'Tutti gli altri', dove: 'Dove si trova', cosa: 'Valore', nuovo: 'Nuovo oggetto', fatto: 'Preso', fatti: 'presi'}, tesori: {tit: 'Tesori', uno: 'tesoro', piu: 'tesori', imp: 'Tesori importanti', altri: 'Dove sono', dove: 'Dove si trova', cosa: 'Valore', nuovo: 'Nuovo tesoro', fatto: 'Preso', fatti: 'presi'}};
const tipoSch = k => SCH[k] || TAV[k];
const inCorso = new Map(), aperti = new Set();
// i PDF aggiunti prima di questa funzione vengono letti una volta sola, la prima volta che servono
const leggiSchede = (v, passo) => { if (!inCorso.has(v.id)) inCorso.set(v.id, (async () => {
  const t = await uno('testi', v.id); if (t && t.s && t.s.v >= VERS) return t.s;
  const doc = await apriPdf((await uno('file', v.id)).buf); try { const g = []; for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); g.push(testoOcr(t, i, p) || await p.getTextContent()); p.cleanup(); passo(i, doc.numPages); } const s = await schedePdf(doc, g); if (vol(v.id)) await scrivi([['testi', {...t, s}]]); return s; } finally { doc.destroy(); }
})().finally(() => inCorso.delete(v.id))); return inCorso.get(v.id); };
const schede = async (sid, tipo, passo = () => {}) => {
  const M = new Map(), s = saga(sid), ed = (s.sch || {})[tipo] || {};
  for (const v of volDi(sid)) for (const x of (await leggiSchede(v, passo))[tipo] || []) { const k = chiaveNome(x.nome) + (x.imp ? '' : '|' + chiave(x.citta)), c = x.comp.filter(c => /livell|atto |parte |capitolo|scena/i.test(c.t)), comp = (c.length ? c : x.comp).map(c => ({...c, v: v.id})), g = M.get(k); if (g) { g.comp.push(...comp); if (!g.testo) g.testo = x.testo; if (!g.ruolo) g.ruolo = x.ruolo; } else M.set(k, {...x, k, v: v.id, comp}); }
  for (const [k, m] of Object.entries(ed)) if (m.via) M.delete(k); else M.set(k, {k, comp: [], ...M.get(k), ...m});
  return [...M.values()];
};
const cambiaScheda = async (sid, tipo, k, m) => { const s = saga(sid), sch = s.sch || {}; await scrivi([['saghe', {...s, sch: {...sch, [tipo]: {...sch[tipo], [k]: {...(sch[tipo] || {})[k], ...m}}}}]]); await carica(); };
const modScheda = async (sid, tipo, k) => {
  const T = tipoSch(tipo), x = k && (await schede(sid, tipo)).find(y => y.k === k) || {nome: '', ruolo: '', dove: '', testo: '', imp: 1};
  const d = finestra(`<form method="dialog"><h2>${k ? 'Modifica la scheda' : T.nuovo}</h2><label for="xn">Nome</label><input id="xn" required value="${esc(x.nome)}"><label for="xr">${T.cosa || (tipo === 'luoghi' ? 'Che cos\'è' : 'Ruolo')}</label><input id="xr" value="${esc(x.ruolo)}"><label for="xd">${T.dove}</label><input id="xd" value="${esc(x.dove)}"><label for="xt">Descrizione</label><textarea id="xt">${esc(x.testo)}</textarea>
   <label class="chk"><input type="checkbox" id="xi"${x.imp ? ' checked' : ''}><span>Mostralo fra i più importanti</span></label><div class="row fine"><button class="pri">Salva</button><button type="button" data-chiudi>Annulla</button>${k ? '<button type="button" class="del" data-elim>Togli dall\'elenco</button>' : ''}</div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); const nome = $('#xn', d).value.trim(); if (!nome) return; await cambiaScheda(sid, tipo, k || 'mio|' + nid(), {nome, ruolo: $('#xr', d).value.trim(), dove: $('#xd', d).value.trim(), testo: $('#xt', d).value.trim(), imp: $('#xi', d).checked ? 1 : 0}); d.close(); toast('Scheda salvata'); mostra(); };
  if (k) $('[data-elim]', d).onclick = async () => { if (!await conferma('Togliere «' + x.nome + '»?', 'La scheda sparisce dall\'elenco. Il PDF non cambia.', 'Togli la scheda')) return; await cambiaScheda(sid, tipo, k, {via: 1}); d.close(); mostra(); };
};
const testoSch = t => esc(t).replace(/(^|\s)((?:Vuole|Segreto|Arco|Come interpretar\w*|Cosa mostra|Cosa nasconde|Abitanti|Classe e livello|Ricompensa):)/g, '$1<br><b>$2</b>').replace(/^\s*<br>/, '');
const cardSch = (x, tipo, sid) => { const pd = (x.comp[0] || {}), dove = x.dove || (tipo === 'personaggi' && pd.t ? 'Compare in ' + pd.t + (pd.s ? ', ' + pd.s : '') : ''), C = x.comp.slice(0, 12);
  return `<details class="sch" data-k="${esc(x.k)}"${aperti.has(x.k) ? ' open' : ''}${x.fatto ? ' data-fatto' : ''} data-cerca-in="${esc(piatto([x.nome, x.ruolo, x.dove, x.citta, x.testo].join(' ')))}"><summary>${TAV[tipo] ? `<button class="spunta" role="checkbox" aria-checked="${!!x.fatto}" aria-label="${TAV[tipo].fatto}: ${esc(x.nome)}" data-az="spunta" data-id="${sid}" data-tipo="${tipo}" data-k="${esc(x.k)}">${ic.ok}</button>` : ''}<h3>${esc(x.nome)}</h3>${x.ruolo ? `<p class="ru">${esc(x.ruolo[0].toUpperCase() + x.ruolo.slice(1))}</p>` : ''}${tipo === 'tesori' && x.testo ? `<p class="tes">${esc(x.testo)}</p>` : ''}${dove && !(TAV[tipo] && dove === x.citta) ? `<p class="do">${ic.luoghi}<span>${esc(dove)}</span></p>` : ''}</summary><div class="den">${x.testo ? `<p>${testoSch(x.testo)}</p>` : ''}
   ${C.length ? `<p class="soft">${tipo === 'luoghi' ? 'Se ne parla in' : 'Si incontra o se ne parla in'}</p><ul class="comp">${C.map(c => `<li><a href="#/leggi/${c.v}/${c.p}"><span>${esc(c.t)}${c.s ? `<small>${esc(c.s)}</small>` : ''}</span><i>p. ${c.p}</i></a></li>`).join('')}</ul>${x.comp.length > 12 ? `<p class="soft">e in altri ${x.comp.length - 12} capitoli</p>` : ''}` : ''}
   <div class="row">${x.p && vol(x.v) ? `<a class="btn oro" href="#/leggi/${x.v}/${Math.min(x.p, vol(x.v).n)}">Apri a pagina ${x.p}</a>` : ''}<button data-az="modScheda" data-id="${sid}" data-tipo="${tipo}" data-k="${esc(x.k)}">${ic.penna}Modifica</button></div></div></details>`; };
const schedine = (sid, qui) => `<h1>Al tavolo</h1><nav class="schedine" aria-label="Al tavolo">${[...Object.entries(TAV).map(([k, t]) => [k, t.tit]), ['nomi', 'Nomi di riserva'], ['spunti', 'Spunti']].map(([k, t]) => `<a class="btn${k === qui ? ' oro' : ''}" href="#/avventura/${sid}/${k}"${k === qui ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const contaFatti = (X, T) => { const n = X.filter(x => x.fatto).length; return n ? `${n} su ${X.length} ${T.fatti}` : `${num(X.length, T.uno, T.piu)}: tocca il cerchio quando ${T.fatto === 'Completata' ? 'è completata' : 'lo prendono'}`; };
let nascondi = false;
const pagSchede = async (sid, tipo) => {
  const s = saga(sid), T = tipoSch(tipo); if (!s) return nulla('Questa avventura non c\'è più.');
  const testa = `<header class="testa"><div class="top"><a class="btn" href="#/avventura/${sid}">${ic.ind}${esc(s.titolo)}</a><button class="oro" data-az="nuovaScheda" data-id="${sid}" data-tipo="${tipo}">${ic.piu}${T.nuovo}</button></div></header>${TAV[tipo] ? schedine(sid, tipo) : `<h1>${T.tit}</h1>`}`;
  const g = giro; let mostrato = 0, X;
  try { X = await schede(sid, tipo, (i, n) => { if (g !== giro) return; if (!mostrato++) $('#app').innerHTML = `<main class="band">${testa}<div class="vuoto"><p data-pr></p><div class="barra" style="margin-top:14px"><i></i></div></div></main>`; const p = $('[data-pr]'); if (p) { p.textContent = `Leggo il PDF: pagina ${i} di ${n}. Succede solo la prima volta.`; $('.vuoto .barra i').style.width = i / n * 100 + '%'; } }); }
  catch (e) { console.error(e); return `<main class="band">${testa}<div class="vuoto"><p>Non riesco a leggere uno dei PDF di questa avventura. Prova ad aggiungerlo di nuovo.</p></div></main>`; }
  const I = X.filter(x => x.imp), G = new Map(); for (const x of X.filter(x => !x.imp)) { const c = x.citta || ''; G.set(c, [...(G.get(c) || []), x]); }
  const gr = [...G].sort((a, b) => !a[0] - !b[0]);
  return `<main class="band${nascondi && TAV[tipo] ? ' solo' : ''}">${testa}${X.length ? `<p class="soft" style="margin:6px 0 16px">Ricavati in automatico dal PDF: se qualcosa non torna, apri la scheda e modificala o toglila.</p>${TAV[tipo] ? `<div class="conta"><p data-conta role="status">${contaFatti(X, T)}</p><button data-az="nascondi" aria-pressed="${nascondi}">${nascondi ? 'Mostra tutto' : 'Solo da fare'}</button></div>` : ''}${inglese(X.slice(0, 60).map(x => x.testo).join(' ')) ? `<p style="margin:-6px 0 16px"><button class="oro" data-az="traduci" data-id="${sid}" data-tipo="${tipo}">Traduci le schede in italiano</button></p>` : ''}<input type="search" data-filtra aria-label="Filtra per nome, ruolo o luogo" placeholder="${TAV[tipo] ? 'Filtra per nome o luogo…' : 'Filtra per nome, ruolo o luogo…'}"><p class="soft" data-vuoto hidden style="margin-top:16px">Nessuna scheda con questa parola.</p>
   ${I.length ? `<section class="gsch"><h2 class="sez">${T.imp || (tipo === 'luoghi' ? 'Città e luoghi principali' : 'I protagonisti della storia')}</h2><div class="gri">${I.map(x => cardSch(x, tipo, sid)).join('')}</div></section>` : ''}
   ${gr.length ? `<section class="gsch"><h2 class="sez">${T.altri}</h2>${gr.map(([c, l]) => `<details class="grup" data-k="g|${esc(c)}"${aperti.has('g|' + c) || gr.length === 1 ? ' open' : ''}><summary><h3>${esc(c || 'Nel resto dell\'avventura')}</h3><span>${num(l.length, T.uno, T.piu)}</span></summary><div class="gri">${l.map(x => cardSch(x, tipo, sid)).join('')}</div></details>`).join('')}</section>` : ''}`
    : `<div class="vuoto" style="margin-top:18px">${daLeggere(sid).length ? `<p>«${esc(daLeggere(sid)[0].titolo)}» è una scansione: le pagine sono fotografie e non c'è testo in cui cercare. Lo leggo io?</p><button class="pri" data-az="ocr" data-id="${daLeggere(sid)[0].id}">Riconosci il testo</button> ` : `<p>In questi PDF non ho riconosciuto ${T.piu}. Puoi aggiungerli a mano.</p>`}<button class="oro" data-az="nuovaScheda" data-id="${sid}" data-tipo="${tipo}">${ic.piu}${T.nuovo}</button></div>`}</main>`;
};
// ---- scontri: le creature con la scheda nel PDF, più quelle nominate nel testo prese dal bestiario ----
const bestiario = {}; const BES = {'3.5': '35', '5': '5', '5.5': '55'};
const bestie = ed => bestiario[ed] ||= fetch('bestie/' + BES[ed] + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete bestiario[ed]; throw e; });
const trovati = new Map(); // ricerca nel testo già fatta in questa visita
const scontri = async (sid, passo) => {
  const s = saga(sid), V = volDi(sid), ed = (s.sch || {}).scontri || {}, M = [], I = []; let E = s.edizione;
  const S = []; for (const v of V) S.push([v, await leggiSchede(v, passo), ((await uno('testi', v.id)) || {}).p || []]);
  if (!BES[E]) { const t = S.map(x => x[2].join(' ')).join(' '); E = /\b(DV|BAB|TS Tempra|Fort [+-]|Ref [+-]|Base Attack)\b/.test(t) ? '3.5' : '5'; }
  let B = null; try { B = await bestie(E); } catch (e) { console.error(e); }
  for (const [v, x, p] of S) { const A = (x.scontri || []).map(y => ({...y, v: v.id, k: chiaveNome(y.nome) + '|' + y.p})); M.push(...A); for (const i of x.incontri || []) I.push({...i, v: v.id});
    if (B) { const c = v.id + E + (v.tv || '') + p.length; if (!trovati.has(c)) { await new Promise(r => setTimeout(r)); trovati.set(c, trovaMostri(p, x.titoli || [], B, A.map(y => y.nome))); } for (const y of trovati.get(c)) { const k = 'b|' + chiave(y.nome), g = M.find(z => z.k === k); if (g) g.comp.push(...y.comp.map(c => ({...c, v: v.id}))); else M.push({...y, k, v: v.id, comp: y.comp.map(c => ({...c, v: v.id}))}); } } }
  const T = M.filter(x => !(ed[x.k] || {}).via);
  for (const i of I) { i.chi = chiCe(i, T.filter(x => x.v === i.v)); for (const c of i.chi) (c.x.inc ||= []).push(i); }
  return {M: T, I, E, B};
};
let lotta = null;
const pagScontri = async sid => {
  const s = saga(sid); if (!s) return nulla('Questa avventura non c\'è più.'); const g = giro, testa = `<header class="testa"><div class="top"><a class="btn" href="#/avventura/${sid}">${ic.ind}${esc(s.titolo)}</a></div></header><h1>Scontri dell'avventura</h1>`; $('#app').innerHTML = `<main class="band">${testa}<p class="soft" style="margin-top:14px" data-pr role="status">Cerco i mostri nell'avventura…</p></main>`;
  let R; try { R = lotta = await scontri(sid, (i, n) => { const p = $('[data-pr]'); if (g === giro && p) p.textContent = `Leggo il PDF: pagina ${i} di ${n}. Succede solo la prima volta.`; }); } catch (e) { console.error(e); return `<main class="band">${testa}<div class="vuoto"><p>Non riesco a leggere uno dei PDF di questa avventura. Prova ad aggiungerlo di nuovo.</p></div></main>`; }
  const {M, I, E, B} = R, P = M.filter(x => x.righe), N = M.filter(x => x.stat), grup = (L, f) => { const G = new Map(); for (const x of L) { const k = f(x) || ''; G.set(k, [...(G.get(k) || []), x]); } return [...G]; }, dl = daLeggere(sid);
  const voce = x => `<button class="sch mos" data-az="mostro" data-k="${esc(x.k)}" data-cerca-in="${esc(piatto([x.nome, x.ruolo, x.dove, ...x.comp.map(c => c.t)].join(' ')))}"><b>${esc(x.nome)}</b><span>${esc(x.ruolo)}</span></button>`;
  const inc = i => `<article class="sch inc" data-cerca-in="${esc(piatto([i.nome, i.dove, ...i.chi.map(c => c.x.nome)].join(' ')))}"><div class="cap"><h3>${esc(i.nome)}</h3>${i.li ? `<span class="li">${/^\d/.test(i.li) ? 'LI ' : ''}${esc(i.li)}</span>` : ''}</div><div class="chi">${i.chi.map(c => `<button data-az="mostro" data-k="${esc(c.x.k)}">${c.q > 1 ? `<i>${c.q} ×</i> ` : ''}${esc(c.x.nome)}</button>`).join('') || '<p class="soft">Nessuna creatura con statistiche.</p>'}</div><a href="#/leggi/${i.v}/${i.p}">Leggi lo scontro a pagina ${i.p}</a></article>`;
  const sez = (tit, G, f) => G.length ? `<section class="gsch"><h2 class="sez">${tit}</h2>${G.map(([c, l]) => `<details class="grup" data-k="s|${esc(tit + c)}"${aperti.has('s|' + tit + c) || G.length === 1 ? ' open' : ''}><summary><h3>${esc(c || 'Nel resto dell\'avventura')}</h3><span>${l.length}</span></summary><div class="gri">${l.map(f).join('')}</div></details>`).join('')}</section>` : '';
  return `<main class="band">${testa}${I.length ? `<div class="row" style="margin-top:14px">${botTav('incontri', sid)}</div>` : ''}<div class="edz"><label for="edz">Statistiche del bestiario</label><select id="edz" data-edz data-id="${sid}">${Object.keys(BES).map(e => `<option value="${e}"${e === E ? ' selected' : ''}>D&amp;D ${e}</option>`).join('')}</select></div>${!B ? '<p class="err">Il bestiario non si è caricato: controlla la connessione e riapri questa pagina.</p>' : ''}
   ${M.length ? `<input type="search" data-filtra aria-label="Filtra per mostro o incontro" placeholder="Filtra per mostro o incontro…"><p class="soft" data-vuoto hidden style="margin-top:16px">Niente con questa parola.</p>${sez('Incontri', grup(I, x => x.dove), inc)}${sez('Con la scheda nel tuo PDF', grup(P, x => x.dove), voce)}${N.length ? `<section class="gsch"><h2 class="sez">Nominati nel testo</h2><p class="soft" style="margin:-8px 0 12px">Il PDF li cita senza statistiche: la scheda viene dal bestiario di D&amp;D ${E}.</p><div class="gri">${N.map(voce).join('')}</div></section>` : ''}${E === '3.5' ? '' : `<p class="soft" style="margin-top:20px">Il bestiario viene dal <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">System Reference Document ${E === '5' ? '5.1' : '5.2'}</a> di Wizards of the Coast LLC, con licenza <a href="https://creativecommons.org/licenses/by/4.0/deed.it" target="_blank" rel="noopener">CC BY 4.0</a>, adattato per quest'app.</p>`}`
    : `<div class="vuoto" style="margin-top:18px">${dl.length ? `<p>«${esc(dl[0].titolo)}» è una scansione: prima devo leggerne il testo.</p><button class="pri" data-az="ocr" data-id="${dl[0].id}">Riconosci il testo</button>` : '<p>In questi PDF non ho riconosciuto mostri.</p>'}</div>`}</main>`;
};
const apriMostro = k => { const x = lotta && lotta.M.find(y => y.k === k); if (!x) return; const sid = vol(x.v).sagaId, C = x.inc && x.inc.length ? x.inc.map(i => ({t: i.nome, s: i.dove, p: i.p, v: i.v})) : x.stat ? x.comp : [];
  const d = finestra(`<h2>${esc(x.nome)}</h2><p class="ru">${esc(x.ruolo)}</p>${schedaHtml(x)}${C.length ? `<h4>${x.inc && x.inc.length ? 'Negli incontri' : 'Dove compare'}</h4><ul class="comp">${C.slice(0, 14).map(c => `<li><a href="#/leggi/${c.v}/${c.p}" data-chiudi><span>${esc(c.t)}${c.s ? `<small>${esc(c.s)}</small>` : ''}</span><i>p. ${c.p}</i></a></li>`).join('')}</ul>` : ''}<div class="row fine">${x.righe ? `<a class="btn oro" href="#/leggi/${x.v}/${x.p}" data-chiudi>Apri a pagina ${x.p}</a>` : ''}<button class="pri" data-chiudi>Chiudi</button><button class="del" data-elim>Togli dall'elenco</button></div>`); d.classList.add('mostro'); d.scrollTop = 0;
  $('[data-elim]', d).onclick = async () => { if (!await conferma('Togliere «' + x.nome + '»?', 'Sparisce dagli scontri. Il PDF non cambia.', 'Togli')) return; await cambiaScheda(sid, 'scontri', k, {via: 1}); d.close(); mostra(); }; };
// ---- mappe: trovate nel PDF, più quelle aggiunte a mano ----
let carte = null; const docM = new Map(), minis = new Map(), cercoM = new Map(); let ossM = null, codaM = Promise.resolve();
const chiudiMappe = () => { if (ossM) { ossM.disconnect(); ossM = null; } for (const p of docM.values()) p.then(d => d.destroy()).catch(() => {}); docM.clear(); };
const docDi = id => { if (!docM.has(id)) docM.set(id, uno('file', id).then(f => apriPdf(f.buf))); return docM.get(id); };
const verM = v => Map2.VMAP + ':' + (v.tv || v.aggiunto) + ':' + (v.tipo === 'Mappe' ? 1 : 0);
// il PDF si guarda una volta sola: il risultato resta su questo dispositivo
const leggiMappe = (v, passo) => { const k = v.id + verM(v); if (!cercoM.has(k)) cercoM.set(k, (async () => {
  const t = await uno('testi', v.id) || {id: v.id, p: []}; if (t.m && t.m.v === verM(v)) return t.m.l;
  if (v.scan && !v.tv && v.tipo !== 'Mappe') return []; // senza testo non distinguo una mappa da una pagina scritta
  const doc = await apriPdf((await uno('file', v.id)).buf); try { const l = await Map2.cerca(doc, (await pdfjs()).OPS, {scan: v.scan, tutte: v.tipo === 'Mappe', ocr: (i, p) => testoOcr(t, i, p)}, (i, n) => passo(i, n)); const ora = await uno('testi', v.id); if (ora && vol(v.id)) await scrivi([['testi', {...ora, m: {v: verM(v), l}}]], [], {remoto: 1}); return l; } finally { doc.destroy(); }
})().finally(() => cercoM.delete(k))); return cercoM.get(k); };
const cambiaMappa = async (sid, k, m) => { await cambiaScheda(sid, 'mappe', k, m); await mostra(); };
// tutte le mappe di un'avventura: T aggiunte a mano, S del PDF, A altre immagini. comincia/passo: avanzamento della prima lettura
const raccogliMappe = async (sid, comincia, passo, valido = () => true) => {
  const s = saga(sid), V = volDi(sid), ed = (s.sch || {}).mappe || {}, X = []; let ko = '';
  for (const v of V) { let l = []; const c = chiave(v.titolo), visto = await uno('testi', v.id); if (!(visto && visto.m && visto.m.v === verM(v))) comincia(v);
    try { l = await leggiMappe(v, (i, n) => passo(v, i, n)); } catch (e) { console.error(e); ko = v.titolo; }
    if (!valido()) return null; const tt = ((await leggiSchede(v, () => {}).catch(() => null)) || {}).titoli || [], n = new Map(); if (!valido()) return null;
    for (const m of l) { const i = n.get(m.p) || 0; n.set(m.p, i + 1); const k = m.p + '.' + i + '|' + c, e = ed[k] || {}; if (e.via) continue; let cap = ''; for (const x of tt) { if (x[0] > m.p) break; cap = x[1]; } X.push({...m, k, v: v.id, si: e.si || m.si, nome: e.nome || m.nome || cap || 'Pagina ' + m.p, sid}); }
    for (const [k, e] of Object.entries(ed)) if (k.startsWith('m') && k.endsWith('|' + c) && !e.via && +e.pag <= v.n) X.push({p: +e.pag, r: [0, 0, 1, 1], k, v: v.id, si: 1, nome: e.nome || 'Pagina ' + e.pag, sid, man: 1}); }
  const T = mappeDi(sid).map(v => ({p: 1, r: [0, 0, 1, 1], k: 'v' + v.id, v: v.id, si: 1, nome: v.titolo, sid, tua: 1})), S = X.filter(x => x.si).sort((a, b) => V.findIndex(v => v.id === a.v) - V.findIndex(v => v.id === b.v) || a.p - b.p); return {T, S, A: X.filter(x => !x.si), ko};
};
const pagMappe = async sid => {
  const s = saga(sid); if (!s) return nulla('Questa avventura non c\'è più.'); const g = giro, V = volDi(sid), testa = `<header class="testa"><div class="top"><a class="btn" href="#/avventura/${sid}">${ic.ind}${esc(s.titolo)}</a><div class="row"><button class="pri" data-az="nuovaMappa" data-id="${sid}">${ic.piu}Aggiungi immagine</button>${V.length ? `<button data-az="paginaMappa" data-id="${sid}">Da una pagina del PDF</button>` : ''}</div></div></header><h1>Mappe</h1>${V.length || mappeDi(sid).length ? `<div class="row" style="margin-top:14px">${botTav('mappe', sid)}</div>` : ''}`;
  const R = await raccogliMappe(sid, v => { if (g === giro) $('#app').innerHTML = `<main class="band">${testa}<p class="soft" style="margin-top:14px" data-pr role="status">Cerco le mappe in «${esc(v.titolo)}»…</p><div class="barra" style="margin-top:12px"><i style="width:0"></i></div></main>`; }, (v, i, n) => { const p = $('[data-pr]'); if (g === giro && p) { p.textContent = `Cerco le mappe in «${v.titolo}»: pagina ${i} di ${n}. Succede solo la prima volta.`; $('.band .barra i').style.width = i / n * 100 + '%'; } }, () => g === giro); if (!R) return ''; const {T, S, A, ko} = R; carte = [...T, ...S, ...A];
  const dove = x => x.tua ? 'Aggiunta da te' : (V.length > 1 ? vol(x.v).titolo + ', p' : 'P') + 'agina ' + x.p;
  const card = x => `<article class="carta sch" data-cerca-in="${esc(piatto(x.nome))}"><button class="img" data-az="mappa" data-k="${esc(x.k)}" data-mini="${esc(x.k)}" aria-label="Apri ${esc(x.nome)}">${x.tua ? `<img alt="" src="${url('v' + x.v, vol(x.v).cop)}">` : ''}</button><h3>${esc(x.nome)}</h3><p class="soft">${esc(dove(x))}</p>${x.tua ? `<button data-az="scaricaMappa" data-id="${x.v}">${ic.salva}Scarica</button>` : ''}${x.si ? '' : `<button data-az="eMappa" data-id="${sid}" data-k="${esc(x.k)}">È una mappa</button>`}</article>`;
  const dl = daLeggere(sid);
  return `<main class="band">${testa}${ko ? `<p class="err">Non riesco a guardare dentro «${esc(ko)}».</p>` : ''}${T.length + S.length > 6 ? '<input type="search" data-filtra aria-label="Filtra le mappe" placeholder="Filtra per nome…" style="margin-top:14px"><p class="soft" data-vuoto hidden style="margin-top:16px">Nessuna mappa con questo nome.</p>' : ''}
   ${T.length ? `<section class="gsch"><h2 class="sez">Le tue mappe</h2>${T.length > 1 ? `<div class="row" style="margin-bottom:14px"><button data-az="scaricaMappe" data-id="${sid}">${ic.salva}Scarica tutte</button></div>` : ''}<div class="carte">${T.map(card).join('')}</div></section>` : ''}${S.length ? `<section class="gsch"><h2 class="sez">Mappe del PDF</h2><div class="carte">${S.map(card).join('')}</div></section>` : ''}
   ${T.length + S.length ? '' : `<div class="vuoto" style="margin-top:18px"><p>${dl.length ? `«${esc(dl[0].titolo)}» è una scansione di cui non ho ancora letto il testo: dopo la lettura riconosco meglio le mappe.` : A.length ? 'Non ho trovato immagini con scritto che sono mappe. Guarda qui sotto fra le altre immagini, oppure aggiungine una tua.' : 'Nessuna mappa nel PDF. Puoi aggiungere le tue immagini.'}</p>${dl.length ? `<button class="oro" data-az="ocr" data-id="${dl[0].id}">Riconosci il testo</button>` : ''}</div>`}
   ${A.length ? `<section class="gsch"><h2 class="sez">Altre immagini del PDF</h2><details class="grup" data-k="mappe|altre"${aperti.has('mappe|altre') ? ' open' : ''}><summary><h3>Illustrazioni e disegni</h3><span>${A.length}</span></summary><p class="soft" style="margin:4px 0 12px">Se fra queste c'è una mappa, premi «È una mappa» e passa sopra.</p><div class="carte">${A.map(card).join('')}</div></details></section>` : ''}</main>`;
};
// le miniature si disegnano solo quando arrivano sullo schermo, una alla volta
const miniature = () => { if (ossM) ossM.disconnect(); ossM = new IntersectionObserver(E => { for (const e of E) { if (!e.isIntersecting) continue; const b = e.target; ossM && ossM.unobserve(b); const x = carte.find(y => y.k === b.dataset.mini), k = x && x.v + verM(vol(x.v)) + x.k; if (!x || b.firstElementChild) continue;
    const metti = u => { const i = new Image(); i.alt = ''; i.src = u; b.replaceChildren(i); }; if (minis.has(k)) { metti(minis.get(k)); continue; }
    codaM = codaM.then(async () => { if (!b.isConnected) return; const u = URL.createObjectURL(await Map2.jpg(await Map2.rendi(await docDi(x.v), x, 560), .82)); minis.set(k, u); metti(u); }).catch(e => { if (b.isConnected) console.error(e); }); } }, {rootMargin: '300px'}); $$('[data-mini]').forEach(b => ossM.observe(b)); };
const apriMappa = async k => {
  const x = carte && carte.find(y => y.k === k); if (!x) return;
  const d = finestra(`<div class="su"><button class="quad" data-chiudi aria-label="Chiudi">${ic.x}</button><b>${esc(x.nome)}</b><button class="quad" data-m="mod" aria-label="Rinomina o togli">${ic.penna}</button></div><div class="tela"><p class="soft" role="status">Apro la mappa…</p></div><div class="giu"><button class="quad" data-m="meno" aria-label="Rimpicciolisci">${ic.meno}</button><button class="quad" data-m="piu" aria-label="Ingrandisci">${ic.piu}</button><button class="quad" data-m="gira" aria-label="Ruota">${ic.gira}</button><button data-m="salva">${ic.salva}<span>Scarica</span></button>${x.tua ? '' : `<a class="btn" href="#/leggi/${x.v}/${x.p}" data-chiudi>Pagina ${x.p}</a>`}</div>`); d.classList.add('mappa');
  let c, M; const tela = $('.tela', d); d.addEventListener('close', () => M && M.via());
  d.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const f = {meno: () => M && M.zoom(1 / 1.5), piu: () => M && M.zoom(1.5), gira: () => M && M.gira(), salva: async () => { if (x.tua) return scaricaMappa(x.v); if (c) scarica(await Map2.jpg(c, .92), x.nome.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.jpg'); }, mod: () => modMappa(x, d)}[b.dataset.m]; f(); });
  try { c = await Map2.rendi(await docDi(x.v), x, matchMedia('(pointer:coarse)').matches ? 3000 : 4000); if (!d.isConnected) return; tela.replaceChildren(c); M = Map2.muovi(tela, c); } catch (e) { console.error(e); tela.innerHTML = '<p class="err">Non riesco ad aprire questa mappa.</p>'; }
};
const modMappa = (x, sopra) => { const d = finestra(`<form method="dialog"><h2>Modifica la mappa</h2><label for="mn">Nome</label><input id="mn" required value="${esc(x.nome)}"><div class="row fine"><button class="pri">Salva</button><button type="button" data-chiudi>Annulla</button><button type="button" class="del" data-elim>${x.tua ? 'Elimina' : 'Togli dall\'elenco'}</button></div></form>`);
  const fine = async () => { await carica(); d.close(); sopra.close(); await mostra(); };
  $('form', d).onsubmit = async e => { e.preventDefault(); const n = $('#mn', d).value.trim(); if (!n) return; if (x.tua) await scrivi([['volumi', {...vol(x.v), titolo: n}]]); else await cambiaScheda(x.sid, 'mappe', x.k, {nome: n, si: 1}); await fine(); };
  $('[data-elim]', d).onclick = async () => { if (!await conferma(x.tua ? 'Eliminare «' + x.nome + '»?' : 'Togliere «' + x.nome + '»?', x.tua ? 'L\'immagine sparisce dal diario. Non si può annullare.' : 'Sparisce dalle mappe. Il PDF non cambia.', x.tua ? 'Elimina' : 'Togli')) return; if (x.tua) await scrivi([], [['volumi', x.v], ['file', x.v], ['testi', x.v]]); else await cambiaScheda(x.sid, 'mappe', x.k, {via: 1}); await fine(); }; };
const paginaMappa = sid => { const V = volDi(sid), d = finestra(`<form method="dialog"><h2>Mappa da una pagina</h2><label for="pv">PDF</label><select id="pv">${V.map(v => `<option value="${v.id}">${esc(v.titolo)}</option>`).join('')}</select><label for="pp">Pagina</label><input id="pp" type="number" min="1" inputmode="numeric" required><label for="pn">Nome</label><input id="pn" placeholder="La cripta"><p class="err" data-e role="alert"></p><div class="row fine"><button class="pri">Aggiungi</button><button type="button" data-chiudi>Annulla</button></div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); const v = vol($('#pv', d).value), p = +$('#pp', d).value; if (!(p >= 1 && p <= v.n)) { $('[data-e]', d).textContent = `Questo PDF ha ${num(v.n, 'pagina', 'pagine')}.`; return; } d.close(); await cambiaMappa(sid, 'm' + p + '|' + chiave(v.titolo), {pag: p, nome: $('#pn', d).value.trim(), via: 0}); }; };
// ---- porta mappe e incontri nell'avventura del Tavolo ----
const TAVOLO = 'https://herdomina-ita.github.io/tavolo/';
const botTav = (cosa, sid) => `<button class="oro" data-az="portaTav" data-cosa="${cosa}" data-id="${sid}">${ic[cosa === 'mappe' ? 'mappe' : 'spade']}Porta ${cosa} sul Tavolo</button>`;
const errTav = e => /permission-denied/.test(e && e.code || '') ? 'Firebase non mi lascia scrivere sul Tavolo: può farlo solo un accesso Master. Se il proprietario ha appena cambiato il tuo accesso, scollegati e rientra.' : navigator.onLine === false ? 'Manca la rete. Riprova quando sei in linea.' : /resource-exhausted/.test(e && e.code || '') ? Sinc.errore(e) : 'Qualcosa è andato storto. Riprova: riparto da dove ero arrivato.';
// avventure senza incontri numerati: raccolgo le creature nominate sotto lo stesso titolo
const perLuogo = M => { const G = new Map(); for (const x of M) for (const c of x.stat ? x.comp || [] : []) { const k = c.v + '|' + c.p + '|' + c.t; if (!G.has(k)) G.set(k, {nome: /^Pagina \d+$/.test(c.t) ? c.t : `${c.t} (p. ${c.p})`, dove: '', p: c.p, v: c.v, testo: '', li: '', chi: []}); G.get(k).chi.push({x, q: +(String(c.s).match(/\d+/) || [1])[0]}); } return [...G.values()].sort((a, b) => a.p - b.p); };
const portaSulTavolo = async (sid, cosa) => {
  const s = saga(sid), mappe = cosa === 'mappe', tit = `Porta ${cosa} sul Tavolo`; let R; try { R = await Sinc.tavolo(); } catch (e) { console.error(e); finestra(`<h2>${tit}</h2><p class="err">${esc(errTav(e))}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`); return; }
  if (!R) { collegaTavolo(() => portaSulTavolo(sid, cosa)); return; }
  const d = finestra(`<h2>${tit}</h2><p class="soft" data-p role="status">Guardo il Tavolo…</p><div class="barra" data-b hidden style="margin-top:12px"><i style="width:0"></i></div>`), vivo = () => d.isConnected, dico = t => { if (vivo() && $('[data-p]', d)) $('[data-p]', d).textContent = t; };
  let A, M, X; try { A = await Porta.avventure(R); const leggo = (v, i, n) => dico(`Leggo «${v.titolo}»: pagina ${i} di ${n}. Succede solo la prima volta.`); M = await raccogliMappe(sid, () => {}, leggo, vivo); if (!M) return; if (!mappe) X = await scontri(sid, (i, n) => dico(`Leggo il PDF: pagina ${i} di ${n}. Succede solo la prima volta.`)); if (!vivo()) return; } catch (e) { console.error(e); if (vivo()) d.innerHTML = `<h2>${tit}</h2><p class="err">${esc(errTav(e))}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`; return; }
  const tm = [...M.T, ...M.S], cartine = new Map(tm.map(m => [m, {id: Porta.idMappa(m.tua ? m.v : vol(m.v).titolo, m.k), disegna: async () => Map2.rendi(await docDi(m.v), m, 2600)}]));
  const V = mappe ? tm.map(m => ({sid: cartine.get(m).id, nome: m.nome.slice(0, 80), sotto: m.tua ? 'Aggiunta da te' : 'Pagina ' + m.p, gr: '', m})) : (X.I.some(i => i.chi.length) ? X.I.filter(i => i.chi.length) : perLuogo(X.M)).map(i => { const m = Porta.mappaDi(i, tm); return {sid: Porta.idScontro(vol(i.v).titolo, i.nome), nome: i.nome.slice(0, 80), sotto: i.chi.map(c => (c.q > 1 ? c.q + ' × ' : '') + c.x.nome.split(',')[0]).join(', ') + (m ? ' · mappa: ' + m.nome : ''), gr: i.dove, m, i}; }).filter((x, i, l) => l.findIndex(y => y.sid === x.sid) === i);
  if (!V.length) { d.innerHTML = `<h2>${tit}</h2><p class="soft">${mappe ? 'Questa avventura non ha ancora mappe. Aggiungile nella sezione Mappe, poi torna qui.' : 'In questi PDF non ho trovato incontri con creature.'}</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`; return; }
  const ricordo = s.tav && (s.tav.sp || '') === R.sp && (A[s.tav.ed] || []).find(x => x.id === s.tav.id) ? {ed: s.tav.ed, id: s.tav.id} : null, tr = ricordo || Porta.abbina(A, s.titolo, s.edizione), edN = Object.keys(Porta.ED).find(e => Porta.ED[e] === s.edizione) || '35', G = [...new Set(V.map(x => x.gr))];
  d.innerHTML = `<form method="dialog"><h2>${tit}</h2><p class="soft">${R.sp ? `Tavolo di ${esc(R.nome)}` : R.utente ? `Tavolo principale, come ${esc(R.nome)}` : 'Il tuo Tavolo'} <button type="button" class="lk" data-cambia>${R.utente ? 'Cambia' : 'Usa un nome utente'}</button></p><label for="ta">Avventura del Tavolo</label><select id="ta">${Object.entries(Porta.ED).map(([e, n]) => `<optgroup label="D&amp;D ${n}">${A[e].map(x => `<option value="${e}|${esc(x.id)}"${tr && tr.ed === e && tr.id === x.id ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}<option value="${e}|+"${!tr && e === edN ? ' selected' : ''}>+ Crea «${esc(s.titolo)}»</option></optgroup>`).join('')}</select><p class="soft" data-a></p>
   <div class="scegli" data-l></div><p class="soft" style="margin-top:12px">${mappe ? 'Ogni mappa diventa una scena con la griglia da 1,5 m.' : 'Ogni incontro diventa una scena con i mostri già sulla griglia da 1,5 m, <b>invisibili ai giocatori</b>, e i tuoi appunti. Finisce anche fra gli incontri salvati della Sala d\'Armi.'} Quello che c'è già sul Tavolo non cambia.</p><p class="err" data-e role="alert"></p><div class="row fine"><button class="pri" data-ok></button><button type="button" data-tutti>Seleziona tutti</button><button type="button" data-chiudi>Annulla</button></div></form>`;
  let P = {scene: new Set(), cestino: new Set()}, giroP = 0; const scelta = () => { const [ed, id] = $('#ta', d).value.split('|'); return {ed, id}; }, C = () => $$('[data-i]:not(:disabled)', d), conta = () => { const n = C().filter(x => x.checked).length, b = $('[data-ok]', d); b.disabled = !n; b.textContent = n ? `Porta ${mappe ? num(n, 'mappa', 'mappe') : num(n, 'incontro', 'incontri')}` : 'Niente da portare'; const t = $('[data-tutti]', d); t.hidden = !C().length; t.textContent = C().every(x => x.checked) ? 'Togli tutti' : 'Seleziona tutti'; };
  const lista = async () => { const g = ++giroP, a = scelta(); $('[data-ok]', d).disabled = true; try { P = a.id === '+' ? {scene: new Set(), cestino: new Set()} : await Porta.presenti(R, a); } catch (e) { console.error(e); if (vivo()) $('[data-e]', d).textContent = errTav(e); return; } if (g !== giroP || !vivo()) return;
    $('[data-a]', d).textContent = a.id === '+' ? 'Sul Tavolo non c\'è un\'avventura con questo nome: la creo adesso. Se ne hai già una con un altro nome, sceglila qui sopra.' : tr && tr.ed === a.ed && tr.id === a.id && !ricordo ? 'Ha lo stesso nome: l\'ho scelta da solo.' : '';
    const st = x => P.scene.has(x.sid) ? 'già sul Tavolo' : P.cestino.has(x.sid) ? 'nel cestino del Tavolo' : '', prima = G.find(k => V.some(x => x.gr === k && !st(x)));
    $('[data-l]', d).innerHTML = G.map((k, gi) => { const L = V.map((x, i) => [x, i]).filter(([x]) => x.gr === k); return `${G.length > 1 ? `<label class="chk tit"><input type="checkbox" data-g="${gi}"${L.every(([x]) => st(x)) ? ' disabled' : k === prima ? ' checked' : ''}><span>${esc(k || 'Nel resto dell\'avventura')}</span></label>` : ''}${L.map(([x, i]) => `<label class="chk"><input type="checkbox" data-i="${i}" data-gi="${gi}"${st(x) ? ' disabled' : mappe || k === prima ? ' checked' : ''}><span>${esc(x.nome)}<small>${esc(st(x) || x.sotto)}</small></span></label>`).join('')}`; }).join(''); conta(); };
  $('#ta', d).onchange = lista; $('[data-l]', d).onchange = e => { const g = e.target.dataset.g; if (g !== undefined) $$(`[data-gi="${g}"]:not(:disabled)`, d).forEach(x => x.checked = e.target.checked); conta(); }; $('[data-tutti]', d).onclick = () => { const v = !C().every(x => x.checked); [...C(), ...$$('[data-g]:not(:disabled)', d)].forEach(x => x.checked = v); conta(); };
  let va = false; d.addEventListener('cancel', e => { if (va) e.preventDefault(); }); lista(); $('[data-cambia]', d).onclick = () => { d.close(); collegaTavolo(() => portaSulTavolo(sid, cosa)); };
  $('form', d).onsubmit = async e => { e.preventDefault(); if (va) return; const W = C().filter(x => x.checked).map(x => V[+x.dataset.i]); if (!W.length) return; let a = scelta(); va = true; $('[data-e]', d).textContent = ''; $$('button,input,select', d).forEach(x => x.disabled = true); const ok = $('[data-ok]', d); ok.textContent = 'Preparo…';
    try { if (a.id === '+') { const gia = (A[a.ed] || []).find(x => chiave(x.nome) === chiave(s.titolo)); a = gia ? {ed: a.ed, id: gia.id, nome: gia.nome} : await Porta.crea(R, a.ed, s.titolo); if (!gia) A[a.ed].push(a); } else a.nome = A[a.ed].find(x => x.id === a.id).nome;
      if (!s.tav || s.tav.id !== a.id || s.tav.ed !== a.ed || (s.tav.sp || '') !== R.sp) { await scrivi([['saghe', {...saga(sid), tav: {ed: a.ed, id: a.id, sp: R.sp}}]]); await carica(); }
      let B = [], best = []; if (!mappe) { B = (await (await fetch('bestie/tav.json')).json())[a.ed]; best = await bestie(Porta.ED[a.ed]); }
      const n = await Porta.porta(R, a, W.map(x => ({sid: x.sid, nome: x.nome, mappa: x.m ? cartine.get(x.m) : null, C: x.i ? Porta.creature(x.i.chi, B, best) : null, nota: x.i ? `${x.i.li ? (/^\d/.test(x.i.li) ? 'LI ' : '') + x.i.li + ' · ' : ''}pagina ${x.i.p}\n${x.i.testo}` : ''})), (i, t, nome) => { ok.textContent = `${i + 1} di ${t}: ${nome.slice(0, 26)}${nome.length > 26 ? '…' : ''}`; });
      d.innerHTML = `<h2>Fatto</h2><p>${mappe ? num(n, 'mappa è pronta', 'mappe sono pronte') : num(n, 'incontro è pronto', 'incontri sono pronti')} in «${esc(a.nome)}» (D&amp;D ${Porta.ED[a.ed]}).</p><p class="soft" style="margin-top:10px">Sul Tavolo apri l'avventura, poi Pannello, Scena, «Scene». I giocatori vedono una scena solo quando premi «Mostra ai giocatori».${mappe ? '' : ' I mostri restano nascosti finché non li rendi visibili uno a uno.'}</p><div class="row fine"><a class="btn pri" href="${TAVOLO}" target="_blank" rel="noopener">Apri il Tavolo</a><button data-chiudi>Chiudi</button></div>`; va = false; }
    catch (x) { console.error(x); va = false; $$('button,input,select', d).forEach(y => y.disabled = false); await lista(); $('[data-e]', d).textContent = (x.fatte ? `Ne ho portati ${x.fatte}. ` : '') + errTav(x); } };
};
let perMappa = ''; const nuovaMappa = sid => { perMappa = sid; $('#scegliMappa').click(); };
const aggiungiMappe = async F => { const sid = perMappa; if (!F.length || !saga(sid)) return; let n = 0, ko = 0; toast('Aggiungo…');
  for (const f of F) { let c; try { const b = await createImageBitmap(f), k = Math.min(1, 4096 / Math.max(b.width, b.height)); c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close(); } catch (e) { console.error(e); ko++; continue; }
    try { const {buf, W, H} = Map2.inPdf(new Uint8Array(await (await Map2.jpg(c, .87)).arrayBuffer()), c.width, c.height), t = document.createElement('canvas'), q = Math.min(1, 560 / Math.max(c.width, c.height)); t.width = Math.max(1, c.width * q); t.height = Math.max(1, c.height * q); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      const id = nid(), nome = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim(); await scrivi([['volumi', {id, sagaId: sid, mappa: 1, titolo: !nome || /^(img|image|screenshot|\d| )+[\d ]*$/i.test(nome) ? 'Mappa ' + (mappeDi(sid).length + n + 1) : nome, tipo: 'Mappe', n: 1, pagina: 1, letto: 0, segnalibri: [], ordine: 0, scan: 0, tv: 0, peso: buf.byteLength, misure: [[W, H]], indice: [], cop: await (await Map2.jpg(t, .82)).arrayBuffer(), aggiunto: Date.now()}], ['file', {id, buf}], ['testi', {id, p: ['']}]]); n++; } catch (e) { console.error(e); toast(erroreSpazio(e)); await carica(); return mostra(); } }
  testiC = null; await carica(); await mostra(); toast(ko ? `${n ? num(n, 'mappa aggiunta', 'mappe aggiunte') + ', ' : ''}${num(ko, 'immagine non leggibile', 'immagini non leggibili')}` : num(n, 'mappa aggiunta', 'mappe aggiunte')); };
// ---- nomi di riserva: pronti da usare, mai uguali a quelli già nell'avventura ----
let gente = 'Umani', pronti = null;
const pagNomi = async sid => { const s = saga(sid); if (!s) return nulla('Questa avventura non c\'è più.'); let X = []; try { X = [...await schede(sid, 'personaggi'), ...await schede(sid, 'luoghi')]; } catch (e) { console.error(e); }
  const gia = new Set(X.flatMap(x => piatto(x.nome).split(/[^a-z]+/)).filter(x => x.length > 3)), usati = X.filter(x => x.riserva); if (!pronti || pronti.g !== gente || pronti.sid !== sid) pronti = {g: gente, sid, l: nomiRiserva(gente, 10, n => piatto(n).split(/[^a-z]+/).some(w => gia.has(w)))};
  return `<main class="band"><header class="testa"><div class="top"><a class="btn" href="#/avventura/${sid}">${ic.ind}${esc(s.titolo)}</a></div></header>${schedine(sid, 'nomi')}<p class="soft" style="margin:6px 0 14px">Per l'oste che non avevi previsto. Tocca «Usa» e il nome entra nell'avventura, così lo ritrovi la prossima volta.</p>
   <div class="row" style="margin-bottom:14px">${GENTI.map(g => `<button data-az="gente" data-g="${g}" class="${g === gente ? 'oro' : ''}" aria-pressed="${g === gente}">${g}</button>`).join('')}</div>
   <div class="voll">${pronti.l.map((n, i) => `<div class="nome"><div><h3>${esc(n.nome)}</h3><p class="soft">${esc(n.testo)}</p></div><button class="oro" data-az="usaNome" data-id="${sid}" data-i="${i}">Usa</button></div>`).join('')}</div><div class="row" style="margin-top:14px"><button class="pri" data-az="altriNomi">Altri nomi</button></div>
   ${usati.length ? `<h2 class="sez">Già usati</h2><div class="gri">${usati.map(x => cardSch(x, x.luogo ? 'luoghi' : 'personaggi', sid)).join('')}</div>` : ''}</main>`; };
const usaNome = async (sid, i) => { const n = pronti.l[i], tipo = n.luogo ? 'luoghi' : 'personaggi'; const d = finestra(`<form method="dialog"><h2>Usa «${esc(n.nome)}»</h2><label for="ur">${n.luogo ? 'Che cos\'è' : 'Ruolo'}</label><input id="ur" value="${esc(n.ruolo)}"><label for="ud">Dove</label><input id="ud" placeholder="La locanda, il mercato…"><label for="ut">Da ricordare</label><textarea id="ut">${esc(n.tratto)}</textarea><div class="row fine"><button class="pri">Aggiungi all'avventura</button><button type="button" data-chiudi>Annulla</button></div></form>`);
  $('form', d).onsubmit = async e => { e.preventDefault(); await cambiaScheda(sid, tipo, 'mio|' + nid(), {nome: n.nome, ruolo: $('#ur', d).value.trim(), dove: $('#ud', d).value.trim(), testo: $('#ut', d).value.trim(), imp: 0, riserva: 1, luogo: n.luogo ? 1 : 0}); pronti.l.splice(i, 1); d.close(); toast(n.nome + ' è nell\'avventura'); mostra(); }; };
// ---- che cosa fanno gli eroi? ----
let azione = '', idee = null;
const datiSpunti = async sid => { const [persone, luoghi, missioni, oggetti] = await Promise.all(['personaggi', 'luoghi', 'missioni', 'oggetti'].map(k => schede(sid, k))), C = missioni.filter(m => m.imp && !/^atto /i.test(m.nome)), s = saga(sid), i = Math.max(0, s.punto ? C.findIndex(c => c.k === s.punto) : C.findIndex(c => !c.fatto)); return {persone, luoghi, missioni, oggetti, C, capitolo: C[i] || {nome: s.titolo, testo: s.descr || ''}, dopo: C[i + 1]}; };
const pagSpunti = async sid => { const s = saga(sid); if (!s) return nulla('Questa avventura non c\'è più.'); const D = await datiSpunti(sid); if (idee && idee.sid !== sid) { idee = null; azione = ''; }
  const voce = (x, i, g) => `<article class="idea"><p>${esc(x.t)}</p><div class="row">${x.m && vol(x.m.v) && x.m.p ? `<a class="btn" href="#/leggi/${x.m.v}/${x.m.p}">Apri la missione, p. ${x.m.p}</a>` : ''}<button data-az="segnaIdea" data-id="${sid}" data-g="${g}" data-i="${i}">${ic.penna}Segna nelle note</button></div></article>`;
  return `<main class="band"><header class="testa"><div class="top"><a class="btn" href="#/avventura/${sid}">${ic.ind}${esc(s.titolo)}</a></div></header>${schedine(sid, 'spunti')}<form data-spunti data-id="${sid}">${D.C.length ? `<label for="sp">A che punto siete?</label><select id="sp" data-punto data-id="${sid}">${D.C.map(c => `<option value="${esc(c.k)}"${c === D.capitolo ? ' selected' : ''}>${esc(c.nome)}${c.ruolo ? ' (' + esc(c.ruolo) + ')' : ''}</option>`).join('')}</select>` : ''}
   <label for="sa">Dimmi come reagiscono gli eroi</label><textarea id="sa" required placeholder="Per esempio: non si fidano di chi li ha ingaggiati e decidono di partire per un'altra città.">${esc(azione)}</textarea><div class="row" style="margin-top:12px"><button class="pri">Dammi degli spunti</button><button type="button" class="oro" data-az="claude" data-id="${sid}">Chiedi a Claude</button></div></form><p class="soft" style="margin-top:10px">Gli spunti sono idee pronte, riempite con i nomi della tua avventura. Claude invece legge quello che hai scritto: gli passo io la situazione, tu devi solo inviare.</p>
   <div id="idee">${idee ? `${idee.casi.length ? `<p class="soft" style="margin-top:18px">Ho capito: ${esc(idee.casi.join('. '))}.</p>` : ''}<h2 class="sez">Per tornare sulla storia</h2>${idee.torna.map((x, i) => voce(x, i, 'torna')).join('')}<h2 class="sez">Una deviazione che poi ci torna</h2>${idee.gira.map((x, i) => voce(x, i, 'gira')).join('')}<div class="row" style="margin-top:14px"><button class="pri" data-az="altreIdee" data-id="${sid}">Altri spunti</button></div>` : ''}</div></main>`; };
const pensa = async sid => { azione = ($('#sa') || {value: azione}).value.trim(); if (!azione) { $('#sa').focus(); return; } idee = {...spunti(azione, await datiSpunti(sid)), sid}; await mostra(); const e = $('#idee'); if (e) e.scrollIntoView({behavior: 'smooth', block: 'start'}); };
const chiediClaude = async sid => { const a = ($('#sa') || {value: ''}).value.trim(); if (!a) { $('#sa').focus(); toast('Prima scrivi che cosa fanno gli eroi.'); return; } azione = a; const w = window.open('', '_blank'), s = saga(sid), q = domanda(a, s.titolo, edTxt(s), await datiSpunti(sid)); let c = false; try { await navigator.clipboard.writeText(q); c = true; } catch (_) {}
  const u = 'https://claude.ai/new?q=' + encodeURIComponent(q); if (w) { w.opener = null; w.location = u; } else location.href = u; toast(c ? 'Se in Claude il testo non compare, incollalo: l\'ho copiato.' : 'Apro Claude con la situazione già scritta.'); };

const spunta = async b => { const {id, tipo, k} = b.dataset, si = b.getAttribute('aria-checked') !== 'true', c = b.closest('.sch'); b.setAttribute('aria-checked', si); c.toggleAttribute('data-fatto', si); await cambiaScheda(id, tipo, k, {fatto: si ? 1 : 0}); const p = $('[data-conta]'); if (p) p.textContent = contaFatti(await schede(id, tipo), TAV[tipo]); };

// ---- chiedi all'avventura: domande al PDF, risponde Gemini ----
const CHAT = new Map(), chatDi = sid => { if (!CHAT.has(sid)) { let L = []; try { L = JSON.parse(sessionStorage.getItem('chat-' + sid)) || []; } catch { /* niente memoria di sessione */ } CHAT.set(sid, L.filter(x => x.t || x.r === 'user')); } return CHAT.get(sid); };
const salvaChat = sid => { try { sessionStorage.setItem('chat-' + sid, JSON.stringify(chatDi(sid).slice(-24))); } catch { /* resta in memoria */ } };
const volN = (sid, n) => (volDi(sid)[n - 1] || {}).id;
const bolla = (sid, x, i) => x.r === 'user' ? `<p class="dom">${esc(x.t)}</p>` : `<article class="risp${x.st === 'errore' ? ' ko' : ''}" data-i="${i}">${x.st === 'pensa' && !x.t ? '<p class="soft pensa">Leggo l\'avventura…</p>' : Ass.html(x.t, n => volN(sid, n))}${x.err ? `<p class="err">${esc(x.err)}</p>` : ''}${x.loc ? x.loc : ''}${x.st !== 'pensa' && x.fonti && x.fonti.length ? `<details class="fonti"><summary>Pagine lette (${x.fonti.length})</summary><p>${x.fonti.map(f => `<a class="pag" href="#/leggi/${volN(sid, f[0]) || ''}/${f[1]}">${volDi(sid).length > 1 ? 'L' + f[0] + ' ' : ''}p. ${f[1]}</a>`).join(' ')}</p></details>` : ''}</article>`;
const disegnaChat = sid => { const b = $(`[data-chat="${CSS.escape(sid)}"]`); if (!b) return; const L = chatDi(sid);
  b.innerHTML = L.length ? L.map((x, i) => bolla(sid, x, i)).join('') + (L.some(x => x.st === 'pensa') ? '' : '<div class="row"><button data-az="nuovaChat" data-id="' + sid + '">Nuova conversazione</button></div>') : '<p class="soft">Chiedi chi è un personaggio, dove si trova un luogo, cosa succede in una scena o come si affronta un mostro. Risponde Gemini dopo aver letto le pagine giuste del PDF, e ti dice dove trovarle. La lente cerca invece la parola esatta.</p>'; };
const aggBolla = (sid, i) => { const b = $(`[data-chat="${CSS.escape(sid)}"] [data-i="${i}"]`); if (b) b.outerHTML = bolla(sid, chatDi(sid)[i], i); };
const indici = new Map();
const chiediAv = async (sid, q) => {
  const L = chatDi(sid); if (L.some(x => x.st === 'pensa')) { toast('Aspetta la risposta di prima.'); return; }
  const prima = [...L].reverse().find(x => x.r === 'user'); L.push({r: 'user', t: q}); const R = {r: 'model', t: '', st: 'pensa'}; L.push(R); const i = L.length - 1; disegnaChat(sid);
  const box = $(`[data-chat="${CSS.escape(sid)}"]`); const el = box && box.querySelector(`[data-i="${i}"]`); if (el) el.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  try {
    const V = volDi(sid), T = await testi(), k = V.map(v => v.id + ':' + (v.tv || v.aggiunto)).join();
    if (!indici.has(sid) || indici.get(sid).k !== k) indici.set(sid, {k, I: Ass.indice(V.flatMap((v, n) => (T.get(v.id) || []).map(([t], p) => ({v: v.id, n: n + 1, p: p + 1, t}))))});
    const S = {}; for (const t of ['personaggi', 'luoghi', 'missioni', 'oggetti', 'tesori']) S[t] = (await schede(sid, t).catch(() => [])).map(x => ({...x, n: V.findIndex(v => v.id === x.v) + 1}));
    S.scontri = []; for (const [n, v] of V.entries()) S.scontri.push(...((await leggiSchede(v, () => {}).catch(() => ({}))).scontri || []).map(x => ({...x, v: v.id, n: n + 1, testo: (x.righe || []).join(' ').slice(0, 400)})));
    const sc = Ass.scegli(indici.get(sid).I, S, q, prima && prima.t), s = saga(sid), P = s.pref || ((await trovaPref(sid).catch(() => null)) || {}).t || '';
    R.fonti = sc.brani.map(b => [b.n, b.p]); if (!sc.brani.length && !sc.schede.length && !T.size) throw Object.assign(new Error('vuoto'), {vuoto: 1});
    const storia = L.slice(0, -2).filter(x => x.t && x.st !== 'errore').slice(-6).map(x => ({r: x.r, t: x.t})); while (storia.length && storia[0].r !== 'user') storia.shift();
    storia.push({r: 'user', t: Ass.contesto(s.titolo, P, sc, V.map(v => v.titolo)) + '\n\nDOMANDA DEL MASTER: ' + q});
    const app = Sinc.app(); if (!app) throw new Error('Failed to fetch');
    let tq = 0; await Ass.chiedi(app, storia, t => { R.t = t; if (Date.now() - tq > 90) { tq = Date.now(); aggBolla(sid, i); } });
    R.st = 'fatto';
  } catch (e) { console.error(e); R.st = 'errore'; R.err = e.vuoto ? 'Questo PDF non ha testo leggibile: prima va riconosciuto.' : Ass.errore(e);
    // senza assistente: almeno le schede e le pagine trovate qui
    try { const sc = Ass.scegli(indici.get(sid).I, {}, q); R.loc = sc.brani.length ? `<p class="soft">Ho trovato queste pagine:</p><ul class="comp">${sc.brani.slice(0, 6).map(b => `<li><a href="#/leggi/${b.v}/${b.p}?q=${encodeURIComponent(sc.parole[0] || '')}"><span>Pagina ${b.p}<small>${esc(b.t.slice(0, 160))}</small></span></a></li>`).join('')}</ul>` : ''; } catch { R.loc = ''; } }
  if (!R.t && R.st === 'fatto') R.t = 'Nessuna risposta.'; aggBolla(sid, i); disegnaChat(sid); salvaChat(sid);
};
// ---- di cosa parla: poche righe dalla prefazione, o quelle scritte a mano ----
const trovaPref = async sid => { const V = volDi(sid), L = []; for (const v of V) { const x = await leggiSchede(v, () => {}).catch(() => null); if (x && x.pref) L.push({...x.pref, v: v.id}); } return L.find(x => x.da) || L[0] || null; };
const mostraPref = async sid => {
  const s = saga(sid), P = await trovaPref(sid), b = $('[data-pref]'); if (!b || !location.hash.includes(sid)) return; const t = s.pref || (P && P.t); if (!t) { b.hidden = true; return; }
  b.innerHTML = `<h2 class="sez">Di cosa parla</h2><div class="pref">${t.split(/\n+/).map(x => `<p>${esc(x)}</p>`).join('')}<div class="row">${P ? `<a class="btn oro" href="#/leggi/${P.v}/${P.p}">${P.da ? 'Leggi tutto a pagina ' : 'Apri a pagina '}${P.p}</a>` : ''}<button data-az="modPref" data-id="${sid}">${ic.penna}Modifica</button></div></div>`; b.hidden = false; };
const modPref = async sid => { const s = saga(sid), P = await trovaPref(sid), d = finestra(`<form method="dialog"><h2>Di cosa parla</h2><label for="pt">Poche righe sull'avventura</label><textarea id="pt" rows="9">${esc(s.pref || (P && P.t) || '')}</textarea><div class="row fine"><button class="pri">Salva</button><button type="button" data-chiudi>Annulla</button>${s.pref && P ? '<button type="button" data-auto>Riprendi dal PDF</button>' : ''}</div></form>`);
  const salva = async t => { await scrivi([['saghe', {...saga(sid), pref: t}]]); await carica(); d.close(); mostraPref(sid); };
  $('form', d).onsubmit = e => { e.preventDefault(); const t = $('#pt', d).value.trim(); salva(P && t === P.t ? '' : t); }; const a = $('[data-auto]', d); if (a) a.onclick = () => salva(''); };
const contaSchede = async sid => { if (await segnaScansioni(sid)) return mostra(); for (const k of Object.keys(SCH)) { const e = () => $(`.due-sch [data-n="${k}"]`); if (!e()) return; try { const X = await schede(sid, k, (i, t) => { $$('.due-sch small[data-n]').forEach(x => x.textContent = `Leggo il PDF: ${Math.round(i / t * 100)}%`); }), n = X.length, pr = X.filter(x => x.imp).length; if (e() && location.hash.includes(sid)) e().textContent = n ? pr && pr < n ? `${pr} principali, ${n} in tutto` : num(n, 'scheda', 'schede') : daLeggere(sid).length ? 'Serve leggere la scansione' : 'Nessuna scheda'; } catch (x) { console.error(x); if (e()) e().textContent = 'Apri per vederli'; } } mostraPref(sid).catch(console.error); };

/* ---------- traduzione dall'inglese: la fa il browser sul dispositivo (Chrome per PC) ---------- */
const inglese = t => { const c = Ocr.conta(t); return c.e > c.i; };
let _tr; const traduttore = passo => _tr ||= self.Translator.create({sourceLanguage: 'en', targetLanguage: 'it', monitor: m => m.addEventListener('downloadprogress', e => passo(e.loaded))}).catch(e => { _tr = null; throw e; });
const sapereTradurre = async () => { try { return 'Translator' in self && await self.Translator.availability({sourceLanguage: 'en', targetLanguage: 'it'}) !== 'unavailable'; } catch (_) { return false; } };
const SOLO_PC = 'La traduzione automatica funziona in Chrome sul PC, aggiornato: lì la fa il browser, gratis e senza mandare il testo a nessuno.';
const tradotte = new Map();
const traduciPagina = async (l, c) => {
  const p = l.p, k = l.v.id + '/' + p, vivo = () => L === l && c.isConnected; c.innerHTML = '<p class="soft">Leggo la pagina…</p>';
  const pg = await l.doc.getPage(p), P = paragrafi(testoOcr((l.tx ||= await uno('testi', l.v.id)), p, pg) || await pg.getTextContent()), en = inglese(P.join(' ')), sa = await sapereTradurre(); if (!vivo()) return;
  const disegna = (T, nota) => { c.innerHTML = `<p class="soft">Pagina ${p}${T ? ', in italiano' : ''}</p>${nota || ''}<div class="trad"${T ? '' : ` lang="${en ? 'en' : 'it'}"`}>${(T || P).map(t => `<p>${esc(t)}</p>`).join('')}</div><div class="row">${l.p !== p || p < l.v.n ? `<button class="oro" data-av>${sa ? 'Traduci' : 'Testo di'} pagina ${l.p !== p ? l.p : p + 1}</button>` : ''}</div>`;
    const b = $('[data-av]', c); if (b) b.onclick = () => { if (l.p === p) l.vai(p + 1); traduciPagina(l, c); }; c.scrollTop = 0; };
  if (!P.length) { c.innerHTML = `<p class="soft">In questa pagina non c'è testo da tradurre.${l.v.scan && !l.v.tv ? ' Il PDF è una scansione: prima fai «Riconosci il testo».' : ''}</p>`; return; }
  if (!en) return disegna(null, '<p class="soft">Il testo non sembra in inglese, quindi non c\'è nulla da tradurre.</p>');
  if (tradotte.has(k)) return disegna(tradotte.get(k));
  if (!sa) return disegna(null, `<p class="soft">${SOLO_PC} Qui sotto trovi il testo in inglese: puoi selezionarlo e tradurlo con Google Traduttore.</p>`);
  try { c.innerHTML = '<p class="soft" data-tp>Traduco…</p>'; const tr = await traduttore(x => { const e = $('[data-tp]', c); if (e) e.textContent = `Scarico il traduttore, solo la prima volta: ${Math.round(x * 100)}%`; }), T = []; for (const t of P) { if (!vivo()) return; T.push(await tr.translate(t)); const e = $('[data-tp]', c); if (e) e.textContent = `Traduco: ${Math.round(T.length / P.length * 100)}%`; } tradotte.set(k, T); if (vivo()) disegna(T); }
  catch (e) { console.error(e); if (vivo()) disegna(null, '<p class="err">Traduzione non riuscita. Riapri questa scheda per riprovare.</p>'); }
};
// traduce tutte le schede e le salva: così restano in italiano anche sul telefono
const traduciSchede = async (sid, tipo) => {
  if (!await sapereTradurre()) { finestra(`<h2>Traduci le schede</h2><p class="soft">${SOLO_PC} Le schede tradotte si salvano, e con l'account Google le ritrovi in italiano anche sul telefono.</p><div class="row fine"><button data-chiudi>Chiudi</button></div>`); return; }
  const d = finestra('<h2>Traduco le schede</h2><p class="soft" data-p>Preparo il traduttore…</p><div class="barra" style="margin-top:14px"><i style="width:0"></i></div><div class="row fine"><button data-chiudi>Interrompi</button></div>'); let via = false; d.addEventListener('close', () => via = true); const M = {};
  try { const tr = await traduttore(x => { $('[data-p]', d).textContent = `Scarico il traduttore, solo la prima volta: ${Math.round(x * 100)}%`; }), X = (await schede(sid, tipo)).filter(x => inglese(x.testo + ' ' + x.ruolo)); let n = 0;
    for (const x of X) { if (via) break; const t = async s => s && inglese('of the ' + s) ? await tr.translate(s) : s; M[x.k] = {nome: x.nome, ruolo: x.ruolo ? await t(x.ruolo) : '', dove: x.dove, testo: await t(x.testo), imp: x.imp}; n++; $('[data-p]', d).textContent = `Scheda ${n} di ${X.length}`; $('.barra i', d).style.width = n / X.length * 100 + '%'; }
    const s = saga(sid), sch = s.sch || {}; if (Object.keys(M).length) { await scrivi([['saghe', {...s, sch: {...sch, [tipo]: {...sch[tipo], ...M}}}]]); await carica(); } d.close(); await mostra(); toast(num(Object.keys(M).length, 'scheda tradotta', 'schede tradotte'));
  } catch (e) { console.error(e); $('h2', d).textContent = 'Traduzione non riuscita'; $('[data-p]', d).textContent = 'Il traduttore del browser non si è avviato. Riprova fra poco.'; $('[data-chiudi]', d).textContent = 'Chiudi'; }
};

/* ---------- lettore ---------- */
let L = null; const mis = document.createElement('canvas').getContext('2d');
const chiudiLett = () => { if (!L) return; L.vivo = false; L.oss && L.oss.disconnect(); L.ro && L.ro.disconnect(); clearTimeout(L.tS); salvaPos(L); L.doc && L.doc.destroy(); L = null; };
const salvaPos = l => { if (!l || !l.pronto) return; const i = D.volumi.findIndex(v => v.id === l.v.id); if (i < 0) return; const v = D.volumi[i]; Object.assign(v, {pagina: l.p, frac: l.f, letto: Date.now()}); scrivi([['volumi', v]], [], {pos: 1}).catch(console.error); };
const leggi = async (id, pag, q) => {
  const v = vol(id); if (!v) { $('#app').innerHTML = nulla('Questo PDF non c\'è più.'); return; }
  const l = L = {v, p: pag || v.pagina, f: pag ? 0 : v.frac || 0, q: q || '', z: 1, vivo: true, pag: new Map(), tab: 'indice'};
  $('#app').innerHTML = `<div id="lett"><div class="su"><a class="btn quad" href="#/avventura/${v.sagaId}" aria-label="Torna all'avventura">${ic.ind}</a><div class="tit"><b>${esc(v.titolo)}</b><span>${esc(saga(v.sagaId).titolo)}</span></div><button class="quad" data-l="cerca" aria-label="Cerca in questo PDF">${ic.cerca}</button><button class="quad" data-l="segna" aria-label="Segnalibro">${ic.segna}</button></div>
   <div class="mezzo"><div id="pagine" tabindex="0" aria-label="Pagine"><div class="in"><p class="soft" style="text-align:center;padding:40px">Apro il PDF…</p></div></div><aside id="cass" hidden></aside></div>
   <div class="giu"><button data-l="indice">${ic.lista}<span class="et">Indice</span></button><button class="quad" data-l="meno" aria-label="Rimpicciolisci">${ic.meno}</button><button class="num" data-l="vai" aria-label="Vai a una pagina"></button><button class="quad" data-l="piu" aria-label="Ingrandisci">${ic.piu}</button><button data-l="nota">${ic.penna}<span class="et">Nota</span></button></div></div>`;
  const box = $('#pagine'), dentro = $('.in', box);
  const stato = () => { $('[data-l=vai]').textContent = `${l.p} / ${v.n}`; const on = v.segnalibri.includes(l.p), b = $('[data-l=segna]'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); $('[data-l=meno]').disabled = l.z <= 1; $('[data-l=piu]').disabled = l.z >= 4; };
  stato();
  try { l.doc = await apriPdf((await uno('file', id)).buf); } catch (e) { console.error(e); if (l.vivo) dentro.innerHTML = `<p class="err" style="text-align:center;padding:40px">Non riesco ad aprire questo PDF. Prova ad aggiungerlo di nuovo.</p>`; return; }
  if (!l.vivo) { l.doc.destroy(); return; }
  dentro.innerHTML = v.misure.map((m, i) => `<div class="pg" data-p="${i + 1}"></div>`).join(''); const P = $$('.pg', dentro);
  const svuota = i => { const r = l.pag.get(i); if (!r) return; l.pag.delete(i); r.via = true; r.t && r.t.cancel(); P[i - 1].replaceChildren(); };
  const evid = async (r, pg, vp, el) => {
    $$('.ev', el).forEach(x => x.remove()); const k = piatto(l.q.trim().replace(/\s+/g, ' ')); if (k.length < 2) return;
    const tc = testoOcr((l.tx ||= await uno('testi', id)), pg.pageNumber, pg) || await pg.getTextContent(); if (r.via) return; const {s, m} = testoPagina(tc), f = piatto(s); let j = f.indexOf(k);
    while (j >= 0) { const seg = {}; for (let x = j; x < j + k.length; x++) { const [i, c] = m[x], g = seg[i] ||= [c, c]; g[1] = c; }
      for (const [i, [a, b]] of Object.entries(seg)) { const it = tc.items[i]; if (!it.str.length) continue; const h = it.height || Math.abs(it.transform[3]) || 10, qt = (mis.font = '40px ' + ((tc.styles[it.fontName] || {}).fontFamily || 'serif'), mis.measureText(it.str).width || 1), lg = n => it.width * mis.measureText(it.str.slice(0, n)).width / qt, [x0, y0] = [it.transform[4], it.transform[5]], rr = vp.convertToViewportRectangle([x0 + lg(a), y0 - h * .22, x0 + lg(b + 1), y0 + h * .86]);
        const e = document.createElement('div'); e.className = 'ev'; e.style.cssText = `left:${Math.min(rr[0], rr[2]) / vp.width * 100}%;top:${Math.min(rr[1], rr[3]) / vp.height * 100}%;width:${Math.abs(rr[2] - rr[0]) / vp.width * 100}%;height:${Math.abs(rr[3] - rr[1]) / vp.height * 100}%`; el.append(e); }
      j = f.indexOf(k, j + k.length); }
  };
  const disegna = async i => {
    if (l.pag.has(i) || !l.vivo) return; const r = {}; l.pag.set(i, r); const el = P[i - 1];
    try {
      const pg = r.pg = await l.doc.getPage(i); if (r.via) return; const b = pg.getViewport({scale: 1}); let sc = el.clientWidth / b.width * Math.min(3, Math.max(1.5, devicePixelRatio || 1)); sc = Math.min(sc, Math.sqrt(12e6 / (b.width * b.height)));
      const vp = pg.getViewport({scale: sc}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Pagina ' + i);
      r.t = pg.render({canvasContext: c.getContext('2d'), viewport: vp}); await r.t.promise; if (r.via) return; el.replaceChildren(c); r.vp = vp;
      for (const a of await pg.getAnnotations()) { if (r.via) return; if (a.subtype !== 'Link' || !(a.dest || a.url)) continue; const q = vp.convertToViewportRectangle(a.rect), x = document.createElement('a'); x.style.cssText = `left:${Math.min(q[0], q[2]) / vp.width * 100}%;top:${Math.min(q[1], q[3]) / vp.height * 100}%;width:${Math.abs(q[2] - q[0]) / vp.width * 100}%;height:${Math.abs(q[3] - q[1]) / vp.height * 100}%`;
        if (a.url) { x.href = a.url; x.target = '_blank'; x.rel = 'noopener'; x.setAttribute('aria-label', a.url); } else { x.href = '#'; x.setAttribute('aria-label', 'Collegamento interno'); x.onclick = async e => { e.preventDefault(); const d = typeof a.dest === 'string' ? await l.doc.getDestination(a.dest) : a.dest; if (d) vai(typeof d[0] === 'number' ? d[0] + 1 : await l.doc.getPageIndex(d[0]) + 1); }; } el.append(x); }
      await evid(r, pg, vp, el);
    } catch (e) { if (e && e.name !== 'RenderingCancelledException' && l.vivo) console.error(e); }
  };
  const vai = (p, f = 0) => { const e = P[Math.max(1, Math.min(v.n, p)) - 1]; box.scrollTop = e.offsetTop - 10 + f * e.offsetHeight; leggiPos(); };
  l.vai = p => vai(p);
  const leggiPos = () => { const y = box.scrollTop + box.clientHeight * .3; let a = 0, b = P.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (P[m].offsetTop <= y) a = m; else b = m - 1; } l.p = a + 1; l.f = Math.max(0, Math.min(1, (box.scrollTop + 10 - P[a].offsetTop) / P[a].offsetHeight)); stato(); };
  const largh = () => Math.min(box.clientWidth - 12, 900) * l.z;
  const disponi = () => { const p = l.p, f = l.f, w = largh(), cx = box.scrollWidth > box.clientWidth ? (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth : .5; l.w = box.clientWidth; dentro.style.width = Math.max(w, box.clientWidth) + 'px'; v.misure.forEach((m, i) => { P[i].style.width = w + 'px'; P[i].style.height = w * m[1] / m[0] + 'px'; }); [...l.pag.keys()].forEach(svuota); vai(p, f); box.scrollLeft = cx * box.scrollWidth - box.clientWidth / 2; if (l.oss) P.forEach(e => { l.oss.unobserve(e); l.oss.observe(e); }); };
  disponi(); if (l.p >= v.n && l.f === 0) vai(v.n);
  l.oss = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? disegna(+e.target.dataset.p) : svuota(+e.target.dataset.p)), {root: box, rootMargin: '80% 0px'}); P.forEach(e => l.oss.observe(e));
  l.ro = new ResizeObserver(() => { if (box.clientWidth !== l.w) disponi(); }); l.ro.observe(box);
  l.pronto = true; salvaPos(l); if (pag) history.replaceState(null, '', '#/leggi/' + id);
  box.addEventListener('scroll', () => { leggiPos(); clearTimeout(l.tS); l.tS = setTimeout(() => salvaPos(l), 500); }, {passive: true});
  box.focus({preventScroll: true});
  const cass = $('#cass');
  const cassetto = async (t = l.tab) => {
    l.tab = t; cass.hidden = false;
    cass.innerHTML = `<div class="tabs">${[['indice', 'Indice'], ['cerca', 'Cerca'], ['segni', 'Segnalibri'], ['trad', 'Traduci']].map(([k, n]) => `<button data-t="${k}" class="${k === t ? 'oro' : ''}" aria-pressed="${k === t}">${n}</button>`).join('')}<button class="x quad" data-t="" aria-label="Chiudi">${ic.x}</button></div><div class="corpo"></div>`;
    const c = $('.corpo', cass);
    if (t === 'indice') { c.innerHTML = v.indice.length ? v.indice.map(o => `<button class="ind" data-vai="${o.p}" style="padding-left:${6 + o.l * 18}px"><span>${esc(o.t)}</span><i>${o.p}</i></button>`).join('') : '<p class="soft">Questo PDF non ha un indice. Usa Cerca o metti dei segnalibri.</p>'; }
    if (t === 'segni') c.innerHTML = v.segnalibri.length ? v.segnalibri.map(p => { const cap = v.indice.filter(o => o.p <= p).pop(); return `<button class="ind" data-vai="${p}"><span>Pagina ${p}${cap ? ' · ' + esc(cap.t) : ''}</span></button>`; }).join('') : '<p class="soft">Nessun segnalibro. Tocca il nastro in alto a destra per segnare la pagina.</p>';
    if (t === 'trad') traduciPagina(l, c);
    if (t === 'cerca') { c.innerHTML = formCerca(l.q, 'Cerca in questo PDF') + '<div data-r style="margin-top:12px"></div>'; const fa = async () => { const T = await testi(), r = trova(T.get(id) || [], l.q); $('[data-r]', c).innerHTML = l.q.trim().length < 2 ? '' : `<p class="soft" style="margin-bottom:8px">${r.length ? 'Trovato in ' + num(r.length, 'pagina', 'pagine') : 'Nessun risultato. Prova con una parola più corta.'}</p>` + r.map(x => `<button class="ris" style="display:block" data-vai="${x.p}"><b>Pagina ${x.p}</b><br>${x.h}</button>`).join(''); };
      $('form', c).onsubmit = e => { e.preventDefault(); e.stopPropagation(); l.q = $('input', c).value; fa(); for (const [i, r] of l.pag) if (r.vp) evid(r, r.pg, r.vp, P[i - 1]); $('input', c).blur(); }; if (l.q) fa(); else $('input', c).focus(); }
  };
  cass.onclick = e => { const t = e.target.closest('[data-t]'), p = e.target.closest('[data-vai]'); if (t) { if (t.dataset.t) cassetto(t.dataset.t); else cass.hidden = true; } if (p) { vai(+p.dataset.vai); if (innerWidth < 900) cass.hidden = true; } };
  $('#lett').addEventListener('click', async e => { const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l;
    if (a === 'indice' || a === 'cerca') { if (!cass.hidden && l.tab === a) cass.hidden = true; else cassetto(a); }
    if (a === 'piu' || a === 'meno') { l.z = Math.max(1, Math.min(4, l.z * (a === 'piu' ? 1.35 : 1 / 1.35))); if (l.z < 1.05) l.z = 1; disponi(); }
    if (a === 'segna') { const on = v.segnalibri.includes(l.p); v.segnalibri = on ? v.segnalibri.filter(p => p !== l.p) : [...v.segnalibri, l.p].sort((x, y) => x - y); await scrivi([['volumi', v]], [], {pos: 1}); stato(); toast(on ? 'Segnalibro tolto' : 'Segnalibro a pagina ' + l.p); if (!cass.hidden && l.tab === 'segni') cassetto(); }
    if (a === 'nota') modNota(v.sagaId, null, {volId: id, pag: l.p}, () => {});
    if (a === 'vai') { const d = finestra(`<form method="dialog"><h2>Vai a pagina</h2><label for="gp">Da 1 a ${v.n}</label><input id="gp" type="number" inputmode="numeric" min="1" max="${v.n}" required value="${l.p}"><div class="row fine"><button class="pri">Vai</button><button type="button" data-chiudi>Annulla</button></div></form>`); $('#gp', d).select(); $('form', d).onsubmit = () => vai(+$('#gp', d).value); }
  });
};

/* ---------- avventure pronte ---------- */
// un PDF pronto entra nel diario da solo: titolo, avventura e tipo li conosco già. Quello vecchio con lo stesso titolo viene sostituito
const mettiPronto = async (a, f, file, ordine, tipo, passo) => {
  const x = await analizza(file, passo), old = D.volumi.find(v => !v.mappa && chiave(v.titolo) === chiave(f.titolo)), metti = [];
  let s = old && saga(old.sagaId) || D.saghe.find(s => chiave(s.titolo) === chiave(a.titolo));
  if (!s) { s = {id: nid(), titolo: a.titolo, edizione: '3.5', livelli: a.livelli, stato: STATI[0], descr: a.descr, cop: null, creata: Date.now()}; metti.push(['saghe', s]); }
  const v = {...(old || {id: nid(), pagina: 1, letto: 0, segnalibri: [], ordine}), tv: 0, ocrN: 0, ocrV: 0, scan: 0, sagaId: s.id, titolo: f.titolo, tipo: old ? old.tipo : tipo, n: x.n, peso: x.buf.byteLength, misure: x.misure, indice: x.indice, cop: x.cop, aggiunto: Date.now()};
  v.pagina = Math.min(v.pagina, x.n); v.segnalibri = v.segnalibri.filter(p => p <= x.n);
  metti.push(['volumi', v], ['file', {id: v.id, buf: x.buf}], ['testi', {id: v.id, p: x.pagine, s: x.schede}]); await scrivi(metti); testiC = null; trovati.clear(); await carica(); return {x, s};
};
const avvPronte = async () => {
  let I; try { I = await Pronte.elenco(); } catch (e) { console.error(e); toast('Serve la rete per vedere le avventure pronte.'); return; }
  const pezzi = a => [{id: a.id, titolo: a.titolo, peso: a.peso, v: a.v}, ...(a.mappe ? [{id: a.id + '-mappe', ...a.mappe, carte: 1}] : [])], c = f => D.volumi.some(v => chiave(v.titolo) === chiave(f.titolo)), ok = f => D.volumi.some(v => chiave(v.titolo) === chiave(f.titolo) && v.peso === f.peso);
  const stato = a => pezzi(a).every(ok) ? 'gia' : pezzi(a).some(c) ? 'nuova' : '', S = I.avventure.map(stato), tutte = S.every(s => s === 'gia');
  const d = finestra(`<form method="dialog"><h2>Avventure pronte</h2><p class="soft">${tutte ? 'Le hai già tutte, aggiornate all\'ultima versione.' : 'Entrano già complete: libro, mappe per i giocatori, personaggi, luoghi, missioni, tesori e incontri. Scrivi la parola d\'ordine del Giornale e premi il pulsante.'}</p>
   ${I.avventure.map((a, i) => `<label class="chk"><input type="checkbox" name="a" value="${i}"${S[i] === 'gia' ? '' : ' checked'}><span><b>${esc(a.titolo)}</b><br><span class="soft">${esc(a.descr)}<br>${num(a.pagine, 'pagina', 'pagine')}${a.mappe ? ' · ' + num(a.mappe.n, 'mappa', 'mappe') : ''} · ${peso(pezzi(a).reduce((s, f) => s + f.peso, 0))}${S[i] === 'gia' ? ' · già nel diario' : S[i] ? ' · versione più completa' : ''}</span></span></label>`).join('')}
   <label for="pw">Parola d'ordine</label><input id="pw" name="pw" type="password" required autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
   <label class="chk"><input type="checkbox" data-vedi><span>Mostra la parola</span></label>
   <p class="err" data-e role="alert"></p><p class="soft" data-p role="status" hidden></p><div class="barra" data-b hidden><i style="width:0"></i></div><div class="row fine"><button class="pri" data-ok>Importa tutto</button><button type="button" data-chiudi>Annulla</button></div></form>`);
  let via = false, blocco = null; d.addEventListener('close', () => { via = true; try { blocco && blocco.release(); } catch (_) {} }); const pw = $('#pw', d), b = $('[data-ok]', d), err = t => $('[data-e]', d).textContent = t, scelte = () => $$('[name=a]:checked', d).map(x => I.avventure[x.value]);
  const nomeB = () => { const n = scelte().length; b.textContent = n === I.avventure.length ? 'Importa tutto' : n ? `Importa ${num(n, 'avventura', 'avventure')}` : 'Importa'; }; nomeB(); $$('[name=a]', d).forEach(x => x.onchange = nomeB);
  $('[data-vedi]', d).onchange = e => pw.type = e.target.checked ? 'text' : 'password';
  $('form', d).onsubmit = async e => {
    e.preventDefault(); err(''); const X = scelte(); if (!X.length) { err('Scegli almeno un\'avventura.'); return; }
    const barra = $('[data-b]', d), riga = $('[data-p]', d), blocca = si => { b.disabled = si; barra.hidden = riga.hidden = !si; $$('input', d).forEach(x => x.disabled = si); }, parola = pw.value.trim(); blocca(true); b.textContent = 'Importo…'; riga.textContent = 'Controllo la parola d\'ordine…';
    let qui = ''; const conto = {av: new Set(), libri: 0, carte: 0};
    try {
      await Pronte.verifica(I.giri, parola); try { blocco = await navigator.wakeLock.request('screen'); } catch (_) {}
      // un file alla volta, salvato subito: se si interrompe, riparte da dove era arrivato
      const L = X.flatMap(a => { const P = pezzi(a), M = P.filter(f => !ok(f)); return (M.length ? M : P).map(f => ({a, f})); }), tot = L.reduce((s, x) => s + x.f.peso, 0); let fatto = 0; const avanti = f => $('i', barra).style.width = f / tot * 100 + '%';
      for (const [k, {a, f}] of L.entries()) {
        qui = f.titolo; const dico = t => riga.textContent = `${k + 1} di ${L.length} · «${a.titolo}»${f.carte ? ', mappe' : ''}: ${t}`; dico('scarico…');
        const file = await Pronte.prendi(f, I.giri, parola, q => avanti(fatto + q * f.peso * .6)); if (via) return;
        await mettiPronto(a, f, file, f.carte ? 2 : 1, f.carte ? 'Mappe' : 'Libro del Master', (i, n) => { dico(`leggo pagina ${i} di ${n}`); avanti(fatto + f.peso * (.6 + .4 * i / n)); });
        fatto += f.peso; avanti(fatto); conto.av.add(a.id); if (f.carte) conto.carte += f.n; else conto.libri++; if (via) break;
      }
    } catch (x) { console.error(x); if (via) return; blocca(false); nomeB(); err(x.parola ? 'La parola d\'ordine non è giusta. Attenzione a maiuscole e simboli.' : /quota/i.test(x.name + x.message) ? erroreSpazio(x) : (qui && conto.av.size ? 'Mi sono fermato a «' + qui + '». Quello che è già entrato resta. ' : '') + 'Controlla la rete e premi di nuovo.'); return; }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) {}
    if (via) { if (location.hash === '#/avventure') mostra(); return; }
    d.innerHTML = `<h2>Fatto</h2><p>${num(conto.av.size, 'avventura è nel diario, completa', 'avventure sono nel diario, complete')}${conto.carte ? `, con ${num(conto.carte, 'mappa', 'mappe')} per i giocatori` : ''}.</p><div class="row fine"><button class="pri" data-chiudi>Vai alle avventure</button></div>`;
    d.addEventListener('close', () => { if (location.hash === '#/avventure') mostra(); else location.hash = '#/avventure'; });
  };
};

/* ---------- giro delle pagine ---------- */
let giro = 0;
const condivisi = async () => { const c = await caches.open('saghe-condivisi'), k = await c.keys(), f = []; for (const r of k) { const x = await c.match(r); f.push(new File([await x.blob()], decodeURIComponent(x.headers.get('x-nome') || 'documento.pdf'), {type: 'application/pdf'})); await c.delete(r); } history.replaceState(null, '', '#/'); await mostra(); if (f.length) importa(f); };
const mostra = async () => {
  const g = ++giro; chiudiLett(); const [h, qs] = location.hash.slice(1).split('?'), [, a, b, c] = h.split('/'), q = new URLSearchParams(qs || '');
  let t = 'Il Diario delle Avventure', html;
  if (a === 'condivisi') return condivisi();
  if (a === 'pronte') { history.replaceState(null, '', '#/avventure'); await mostra(); return avvPronte(); }
  if (a === 'leggi') { document.title = ((vol(b) || {}).titolo || 'PDF') + ' · Diario delle Avventure'; return leggi(b, c ? Math.max(1, Math.min((vol(b) || {n: 1}).n, parseInt(c) || 1)) : 0, q.get('q')); }
  if (a === 'avventura' || a === 'saga') { if (c === 'mappe') { html = await pagMappe(b); t = 'Mappe'; } else if (c === 'scontri') { html = await pagScontri(b); t = 'Scontri dell\'avventura'; } else if (c === 'spunti') { html = await pagSpunti(b); t = 'Spunti'; } else if (c === 'nomi') { html = await pagNomi(b); t = 'Nomi di riserva'; } else if (tipoSch(c)) { html = await pagSchede(b, c); t = tipoSch(c).tit + ' · ' + ((saga(b) || {}).titolo || ''); } else { html = pagSaga(b); t = ((saga(b) || {}).titolo || 'Avventura') + ' · Diario delle Avventure'; } } else if (a === 'avventure' || a === 'saghe') { html = pagSaghe(); t = 'Le avventure · Diario delle Avventure'; } else if (a === 'cerca') html = await pagCerca(q.get('q') || '', q.get('s')); else html = home();
  if (g !== giro) return; if (c !== 'mappe') chiudiMappe(); document.title = t; $('#app').innerHTML = html; aggArrivi(); if ($('.eroe .fig')) anima($('.eroe .fig'), 'img/archivio.jpg'); if ((a === 'avventura' || a === 'saga') && !c) { contaSchede(b); disegnaChat(b); } if (c === 'mappe') miniature();
};
addEventListener('hashchange', async () => { await mostra(); scrollTo(0, 0); });
addEventListener('pagehide', () => salvaPos(L)); document.addEventListener('visibilitychange', () => { if (document.hidden) salvaPos(L); });
$('#app').addEventListener('submit', e => { const c = e.target.closest('[data-chiedi]'); if (c) { e.preventDefault(); const q = $('input', c).value.trim(), sid = c.dataset.chiedi; if (!q) return; if (e.submitter && e.submitter.value === 'cerca') { location.hash = '#/cerca?q=' + encodeURIComponent(q) + '&s=' + sid; return; } $('input', c).value = ''; chiediAv(sid, q); return; } const f = e.target.closest('[data-cerca]'); if (!f || e.defaultPrevented) return; e.preventDefault(); const q = $('input', f).value.trim(); if (q) location.hash = '#/cerca?q=' + encodeURIComponent(q) + (f.dataset.cerca ? '&s=' + f.dataset.cerca : ''); });
$('#app').addEventListener('click', e => { const b = e.target.closest('[data-az]'); if (!b) return; const id = b.dataset.id; if (b.dataset.az === 'spunta') { e.preventDefault(); spunta(b); return; } ({importa: () => $('#scegli').click(), pronte: avvPronte, account, ocr: () => chiediOcr(id), rileggi: () => codaOcr([id]), traduci: () => traduciSchede(id, b.dataset.tipo), copia: impostazioni, ripristina: () => $('#scegliCopia').click(), nuovaSaga: () => modSaga(), modSaga: () => modSaga(saga(id)), modVol: () => modVol(vol(id)), nuovaNota: () => modNota(id), modPref: () => modPref(id), mappa: () => apriMappa(b.dataset.k), scaricaCop: () => scaricaCop(id), scaricaMappa: () => scaricaMappa(id), scaricaMappe: () => scaricaMappe(id), nuovaMappa: () => nuovaMappa(id), portaTav: () => portaSulTavolo(id, b.dataset.cosa), paginaMappa: () => paginaMappa(id), eMappa: () => cambiaMappa(id, b.dataset.k, {si: 1}), nuovaChat: () => { CHAT.set(id, []); salvaChat(id); disegnaChat(id); }, condividi: () => condividi(id), accetta: () => accetta(id), rifiuta: () => rifiutaArr(id), mostro: () => apriMostro(b.dataset.k), altreIdee: () => pensa(id), claude: () => chiediClaude(id), segnaIdea: () => modNota(id, null, {titolo: 'Spunto', testo: 'Gli eroi: ' + azione + '\n\n' + idee[b.dataset.g][+b.dataset.i].t}, () => {}), gente: () => { gente = b.dataset.g; mostra(); }, altriNomi: () => { pronti = null; mostra(); }, usaNome: () => usaNome(id, +b.dataset.i), nascondi: () => { nascondi = !nascondi; b.closest('.band').classList.toggle('solo', nascondi); b.textContent = nascondi ? 'Mostra tutto' : 'Solo da fare'; b.setAttribute('aria-pressed', nascondi); }, modScheda: () => modScheda(id, b.dataset.tipo, b.dataset.k), nuovaScheda: () => modScheda(id, b.dataset.tipo), modNota: () => { const n = D.note.find(x => x.id === id); modNota(n.sagaId, n); }})[b.dataset.az](); });
$('#app').addEventListener('submit', e => { const f = e.target.closest('[data-spunti]'); if (f) { e.preventDefault(); pensa(f.dataset.id); } });
$('#app').addEventListener('change', async e => { if (e.target.matches('[data-edz]')) { await scrivi([['saghe', {...saga(e.target.dataset.id), edizione: e.target.value}]]); await carica(); return mostra(); } if (!e.target.matches('[data-punto]')) return; await scrivi([['saghe', {...saga(e.target.dataset.id), punto: e.target.value}]]); await carica(); });
$('#app').addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.k; if (k && !e.target.dataset.auto) aperti[e.target.open ? 'add' : 'delete'](k); }, true);
$('#app').addEventListener('input', e => { if (!e.target.matches('[data-filtra]')) return; const q = piatto(e.target.value.trim()), F = $$('.sch'); let n = 0; F.forEach(x => { const si = !q || x.dataset.cercaIn.includes(q); x.hidden = !si; n += si; }); $$('.grup').forEach(x => { x.hidden = !$('.sch:not([hidden])', x); x.dataset.auto = 1; x.open = q ? true : aperti.has(x.dataset.k) || $$('.grup').length === 1; setTimeout(() => delete x.dataset.auto, 60); }); $$('.gsch').forEach(x => x.hidden = !$('.sch:not([hidden])', x)); $('[data-vuoto]').hidden = n > 0; });
$('#scegli').onchange = e => { const f = [...e.target.files]; e.target.value = ''; importa(f); };
$('#scegliCopia').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) ripristina(f); };
$('#scegliMappa').onchange = e => { const f = [...e.target.files]; e.target.value = ''; aggiungiMappe(f); };
let tr = 0; const conFile = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', e => { if (conFile(e)) { tr++; document.body.classList.add('trasc'); } }); addEventListener('dragleave', e => { if (conFile(e) && --tr <= 0) { tr = 0; document.body.classList.remove('trasc'); } });
addEventListener('dragover', e => { if (conFile(e)) e.preventDefault(); }); addEventListener('drop', e => { if (!conFile(e)) return; e.preventDefault(); tr = 0; document.body.classList.remove('trasc'); const m = location.hash.match(/^#\/avventura\/([\w-]+)\/mappe/), im = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)); if (m && im.length) { perMappa = m[1]; aggiungiMappe(im); return; } importa(e.dataTransfer.files); });

const boot = $('#boot'); try { window.D20($('canvas', boot)); } catch (_) {}
const t0 = Date.now();
try { await carica(); await mostra(); } catch (e) { console.error(e); $('#app').innerHTML = `<main class="band"><div class="vuoto"><p>Il browser non mi lascia salvare i dati qui. Se sei in navigazione privata, apri il diario in una finestra normale.</p></div></main>`; }
setTimeout(() => { boot.classList.add('via'); setTimeout(() => boot.remove(), 550); }, Math.max(0, 900 - (Date.now() - t0)));
// è arrivata una revisione nuova: ricarica da solo, ma non mentre leggi o scrivi
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) { let fatto = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (fatto || L || Ocr.stato() || $('dialog')) return; fatto = true; location.reload(); }); }
Sinc.avvia({tutti, uno, scrivi, arrivi: cercaArrivi, cambia: s => { aggSinc(); if (s.stato === 'fuori') cercaArrivi(); },
  occupato: () => !!(L || $('dialog') || (document.activeElement && document.activeElement.matches('input,textarea') && document.activeElement.value)),
  dopo: async () => { testiC = null; await carica(); if (!L && !$('dialog')) await mostra(); }}).catch(e => console.error('sincronizzazione non disponibile', e));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active && r.active.postMessage('riempi')).catch(console.error);
