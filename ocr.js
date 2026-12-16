/* Riconoscimento del testo nelle scansioni (Tesseract), tutto sul dispositivo. Una pagina alla volta, e si può interrompere e riprendere. */
const base = new URL('ocr/', document.baseURI).href;
export const pochi = p => p.replace(/\s/g, '').length < 25;
export const scansione = P => P.length > 0 && P.filter(pochi).length > P.length * .6;
let J = null; // lavoro in corso
export const stato = () => J && {id: J.id, i: J.i, n: J.n};
export const ferma = () => { if (J) J.stop = true; };

/* da riga riconosciuta a «pezzo di testo» uguale a quelli che dà un PDF normale, in coordinate della pagina */
export const pezzi = (righe, alt) => { const hs = righe.map(r => r[4]).sort((a, b) => a - b), med = hs[hs.length >> 1] || 10; return {styles: {}, items: righe.map(([str, x, y, w, h]) => { const v = h > med * 1.45 ? Math.round(h) : med; return {str, fontName: 'ocr', width: w, height: v, transform: [v, 0, 0, v, x, alt - y - h * .8], hasEOL: true}; })}; };

/* A: {id, doc, lingua, gia: pagine già lette, pagina(i, righe), avanti(i, n)} → true se ha finito */
export const riconosci = async ({id, doc, lingua, gia, salta, pagina, avanti}) => {
  if (J) throw new Error('occupato');
  const n = doc.numPages, da = []; for (let i = 1; i <= n; i++) if (!gia[i - 1] && !salta(i)) da.push(i);
  J = {id, i: n - da.length, n, stop: false}; let W = [], blocco = null; const lav = J;
  const sveglio = async () => { try { if (navigator.wakeLock && !document.hidden) blocco = await navigator.wakeLock.request('screen'); } catch (_) {} }; document.addEventListener('visibilitychange', sveglio); sveglio();
  try {
    avanti(lav.i, n); const T = await import('./ocr/tesseract.js'), crea = (T.default || T).createWorker || T.createWorker;
    const quanti = Math.max(1, Math.min(matchMedia('(pointer:coarse)').matches ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1, da.length));
    const nuovo = () => crea(lingua, 1, {workerPath: base + 'worker.min.js', corePath: base.replace(/\/$/, ''), langPath: base.replace(/\/$/, ''), workerBlobURL: false, gzip: true, cacheMethod: 'none'});
    W = [await nuovo()]; while (W.length < quanti) W.push(await nuovo());
    await Promise.all(W.map(async w => { while (da.length && !lav.stop) {
      const i = da.shift(), p = await doc.getPage(i), v1 = p.getViewport({scale: 1}), sc = Math.min(3.2, 2100 / v1.width), vp = p.getViewport({scale: sc}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await p.render({canvasContext: c.getContext('2d'), viewport: vp}).promise; p.cleanup();
      const {data} = await w.recognize(c, {}, {blocks: true, text: false}); c.width = c.height = 0;
      const R = []; for (const b of data.blocks || []) for (const q of b.paragraphs) q.lines.forEach((l, k) => { const t = l.text.replace(/\s+/g, ' ').trim(), b = l.bbox; if (l.confidence < 35 || !/[a-zà-ù0-9]{2}/i.test(t)) return; const h = (l.rowAttributes && l.rowAttributes.rowHeight || l.row_attributes && l.row_attributes.row_height || b.y1 - b.y0) / sc; R.push([t, ...[b.x0 / sc, b.y0 / sc, (b.x1 - b.x0) / sc, h].map(x => Math.round(x * 10) / 10)]); });
      await pagina(i, R); lav.i++; avanti(lav.i, n);
    } }));
    return !lav.stop;
  } finally { J = null; document.removeEventListener('visibilitychange', sveglio); blocco && blocco.release().catch(() => {}); W.forEach(w => w.terminate()); }
};
