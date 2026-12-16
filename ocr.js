/* Riconoscimento del testo nelle scansioni (Tesseract), tutto sul dispositivo. Una pagina alla volta, e si può interrompere e riprendere. */
const base = new URL('ocr/', document.baseURI).href;
export const pochi = p => p.replace(/\s/g, '').length < 25;
export const scansione = P => P.length > 0 && P.filter(pochi).length > P.length * .6;
const ITA = new Set('di il la che e un una per non con sono del della dei in si le nel alla da come gli al delle ma'.split(' ')), ENG = new Set('the of and to in is that for it with as was on are by this be from or an at his they which'.split(' '));
export const conta = t => { const w = t.toLowerCase().match(/[a-zà-ù]+/g) || []; let i = 0, e = 0; for (const x of w) { if (ITA.has(x)) i++; if (ENG.has(x)) e++; } return {n: w.length, i, e}; };
// c'è del testo, ma sono lettere a caso (succede con scansioni lette male da altri programmi)
export const illeggibile = P => { const c = conta(P.join(' ')); return c.n > 200 && Math.max(c.i, c.e) < c.n * .06; };
let J = null, fermo = false; // lavoro in corso
export const stato = () => J && {id: J.id, i: J.i, n: J.n};
export const ferma = () => { fermo = true; if (J) J.stop = true; }, pronto = () => { fermo = false; };

/* da riga riconosciuta a «pezzo di testo» uguale a quelli che dà un PDF normale, in coordinate della pagina */
export const pezzi = (righe, alt) => { const hs = righe.map(r => r[4]).sort((a, b) => a - b), med = hs[hs.length >> 1] || 10; return {styles: {}, items: righe.map(([str, x, y, w, h]) => {
  const L = str.replace(/[^A-Za-zÀ-ù]/g, ''), mai = L.length > 4 && str.length < 80 && L.replace(/[^A-ZÀ-Ù]/g, '').length > L.length * .85, v = h > med * 1.6 ? Math.round(h) : mai ? med * (/^(capitolo|chapter|appendi|parte|part|atto)\b/i.test(str) ? 1.7 : 1.3) : med;
  return {str, fontName: mai ? 'ocrT' : 'ocr', width: w, height: v, transform: [v, 0, 0, v, x, alt - y - h * .8], hasEOL: true}; })}; };
export const VOCR = 2; // versione della lettura: le scansioni lette prima della 2 mescolavano le colonne

/* righe pulite da quello che ha visto Tesseract: via le parole illeggibili, e se in mezzo c'è un vuoto largo sono due colonne */
export const righe = (data, sc) => { const R = []; for (const b of data.blocks || []) { if (b.blocktype && /IMAGE|LINE|TABLE_NOISE/.test(b.blocktype)) continue; for (const q of b.paragraphs) for (const l of q.lines) {
  const h = (l.rowAttributes && l.rowAttributes.rowHeight || l.row_attributes && l.row_attributes.row_height || l.bbox.y1 - l.bbox.y0), W = (l.words || []).filter(w => w.text.trim() && (w.confidence > 45 || w.confidence > 25 && /^[a-zà-ùA-ZÀ-Ù]{3,}[.,;:]?$/.test(w.text))), G = []; let g = null;
  for (const w of W) { if (g && w.bbox.x0 - g.x1 < h * 1.8) { g.t += ' ' + w.text; g.x1 = w.bbox.x1; g.c.push(w.confidence); } else G.push(g = {t: w.text, x0: w.bbox.x0, x1: w.bbox.x1, c: [w.confidence]}); }
  for (const g of G) { const t = g.t.replace(/[‘`´ʼ]/g, '’').replace(/\b(Sant|[LDld]|[Dd]ell|[Aa]ll|[Dd]all|[Nn]ell|[Uu]n)(['’]) (?=[A-Za-zà-ù])/g, '$1$2').replace(/(^|\s)ll(?=\s)/g, '$1Il').replace(/\s+/g, ' ').replace(/^[|_~=*»>.,;:\-–—'"“”‘’\s]+(?=[A-Za-zÀ-ù0-9])/, '').replace(/[|_~=*\s]+$/, '').trim(), m = g.c.reduce((a, b) => a + b, 0) / g.c.length, P = t.split(' '), buone = P.filter(p => /^[«“"'(]?[A-Za-zà-ùÀ-Ù]{3,}/.test(p) || /^\d+[.,]?$/.test(p) || /^(di|il|la|le|lo|un|in|a|e|o|è|al|da|si|se|ma|ne|su|i|of|to|is|it|as|on|by|an|or)$/i.test(p)).length;
    if (m < 50 || !/[a-zà-ùA-ZÀ-Ù]{3}|\d/.test(t) || buone < P.length * .5) continue; R.push([t, ...[g.x0 / sc, l.bbox.y0 / sc, (g.x1 - g.x0) / sc, h / sc].map(x => Math.round(x * 10) / 10)]); } } } return R; };

/* A: {id, doc, lingua, gia: pagine già lette, pagina(i, righe), avanti(i, n)} → true se ha finito */
export const riconosci = async ({id, doc, lingua, gia, salta, pagina, avanti}) => {
  if (J) throw new Error('occupato');
  const n = doc.numPages, da = []; for (let i = 1; i <= n; i++) if (!gia[i - 1] && !salta(i)) da.push(i);
  J = {id, i: n - da.length, n, stop: fermo}; let W = [], blocco = null; const lav = J;
  const sveglio = async () => { try { if (navigator.wakeLock && !document.hidden) blocco = await navigator.wakeLock.request('screen'); } catch (_) {} }; document.addEventListener('visibilitychange', sveglio); sveglio();
  try {
    avanti(lav.i, n); const T = await import('./ocr/tesseract.js'), crea = (T.default || T).createWorker || T.createWorker;
    // quante pagine insieme: una per processore meno uno, finché c'è memoria
    const quanti = Math.max(1, Math.min(matchMedia('(pointer:coarse)').matches ? 2 : (navigator.deviceMemory || 4) >= 8 ? 8 : 4, (navigator.hardwareConcurrency || 2) - 1, da.length));
    const nuovo = async (li = lingua) => { const w = await crea(li, 1, {workerPath: base + 'worker.min.js', corePath: base.replace(/\/$/, ''), langPath: base.replace(/\/$/, ''), workerBlobURL: false, gzip: true, cacheMethod: 'none'}); await w.setParameters({tessedit_pageseg_mode: '3'}); return w; }; // 3 = riconosce le colonne
    const foto = async i => { const p = await doc.getPage(i), v1 = p.getViewport({scale: 1}), sc = Math.min(3.2, 2100 / v1.width), vp = p.getViewport({scale: sc}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await p.render({canvasContext: c.getContext('2d'), viewport: vp}).promise; p.cleanup(); return [c, sc]; };
    if (lingua === 'auto') { // legge un paio di pagine nel mezzo e guarda se le parole comuni sono italiane o inglesi
      W = [await nuovo('ita+eng')]; let t = ''; for (const q of [.3, .5, .7, .15]) { if (lav.stop) return false; const [c] = await foto(Math.max(1, Math.ceil(n * q))); t += ' ' + (await W[0].recognize(c)).data.text; c.width = c.height = 0; if (conta(t).n > 250) break; }
      const k = conta(t); lingua = k.e > k.i * 1.5 ? 'eng' : 'ita'; await W[0].terminate(); W = []; if (lav.stop) return false; }
    W = [await nuovo()];
    // il primo comincia subito, gli altri si aggiungono appena pronti
    await Promise.all(Array.from({length: quanti}, async (_, k) => { const w = k ? await nuovo().catch(() => null) : W[0]; if (!w) return; if (k) W.push(w); while (da.length && !lav.stop) {
      const i = da.shift(), [c, sc] = await foto(i);
      const {data} = await w.recognize(c, {}, {blocks: true, text: false}); c.width = c.height = 0;
      const R = righe(data, sc);
      await pagina(i, R); lav.i++; avanti(lav.i, n);
    } }));
    return !lav.stop;
  } finally { J = null; document.removeEventListener('visibilitychange', sveglio); blocco && blocco.release().catch(() => {}); W.forEach(w => w.terminate()); }
};
