/* Mappe dell'avventura: le trova fra le immagini grandi del PDF, le ritaglia e le mostra a tutto schermo. */
export const VMAP = 2;
const DID = /^(?:la |le |the )?(?:mapp[ae]|cartin[ae]|planimetri[ae]|piant[ae] (?=d[aei]|:|\d)|(?:battle ?|dungeon ?)?maps?|floor ?plan)\b/i, CODA = /[\s(—–-](?:mappa|map)\)?\.?$/i;
const nomeDa = t => { let x = t.replace(/\s+/g, ' ').trim(); const m = x.match(/^(?:mapp[ae]|cartina|planimetria|pianta|maps?)\s*(?:\d+\s*)?[.:—–-]\s*(.{3,})$/i); if (m) x = m[1].replace(/^mappa (?:di|del|della|dell')\s+(?=[A-Z])/i, ''); x = x.replace(/([^:.;]{8,}?)\s*[:.;(].*$/, '$1').replace(/[\s.,;:]+$/, ''); return x.length > 64 ? x.slice(0, x.lastIndexOf(' ', 62)) + '…' : x; };
const per = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const area = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);

// righe di testo con la loro posizione, in frazioni della pagina dall'alto
const righe = (tc, vp) => { const L = []; for (const i of tc.items) { if (!i.str || !i.str.trim()) continue; const [x, y] = vp.convertToViewportPoint(i.transform[4], i.transform[5]), h = i.height || 10, u = L[L.length - 1]; if (u && Math.abs(u.py - y) < h * .4 && x >= u.x1 - 2 && x - u.x1 < h * 2.5) { u.t += (x - u.x1 > h * .15 ? ' ' : '') + i.str; u.x1 = x + i.width; } else L.push({t: i.str, x0: x, x1: x + i.width, py: y, h}); }
  return L.map(l => ({t: l.t.trim(), x: (l.x0 + l.x1) / 2 / vp.width, y: (l.py - l.h / 2) / vp.height, sx: l.x0 / vp.width})); };

// immagini disegnate nella pagina: [x0, y0, x1, y1] in frazioni della pagina
const immagini = (ol, OPS, vp) => {
  let m = [1, 0, 0, 1, 0, 0]; const P = [], R = []; let tratti = 0;
  ol.fnArray.forEach((f, k) => { const a = ol.argsArray[k];
    if (f === OPS.save) P.push(m); else if (f === OPS.restore) m = P.pop() || m; else if (f === OPS.transform) m = per(m, a);
    else if (f === OPS.paintFormXObjectBegin) { P.push(m); if (a && a[0]) m = per(m, a[0]); } else if (f === OPS.paintFormXObjectEnd) m = P.pop() || m;
    else if (f === OPS.constructPath) tratti++;
    else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject) {
      const w = f === OPS.paintImageXObject ? a[1] : a[0].width, h = f === OPS.paintImageXObject ? a[2] : a[0].height, X = [], Y = []; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = vp.convertToViewportPoint(m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]); X.push(q[0] / vp.width); Y.push(q[1] / vp.height); }
      const r = [Math.max(0, Math.min(...X)), Math.max(0, Math.min(...Y)), Math.min(1, Math.max(...X)), Math.min(1, Math.max(...Y))]; if (area(r) > .002 && R.length < 400) R.push({r, px: w * h, w, h}); }
  });
  // immagini tagliate a strisce o a quadri: se combaciano sono una sola
  for (let su = true; su;) { su = false; fuori: for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i].r, b = R[j].r, u = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], s = area(a) + area(b); if (Math.abs(area(u) - s) < s * .02 && Math.min(area(a), area(b)) < .5) { R[i] = {r: u, px: R[i].px + R[j].px, w: 0, h: 0}; R.splice(j, 1); su = true; break fuori; } } }
  return {R, tratti};
};

/* Passa tutto il PDF una volta sola. ocr(i, pagina) dà il testo riconosciuto delle scansioni.
   Risultato: [{p, r, nome, si}]; si = 1 se sono sicuro che è una mappa, 0 per le altre immagini grandi. */
export const cerca = async (doc, OPS, {scan, tutte, ocr, fermo}, passo) => {
  const out = [], firme = new Map();
  for (let i = 1; i <= doc.numPages; i++) {
    if (fermo && fermo()) return null; const pg = await doc.getPage(i), vp = pg.getViewport({scale: 1}), tc = ocr(i, pg) || await pg.getTextContent(), L = righe(tc, vp), parole = L.reduce((a, l) => a + (l.t.match(/[a-zà-ù]{3,}/gi) || []).length, 0);
    const D = L.filter(l => l.t.length < 110 && /^[A-ZÀ-Ù0-9]/.test(l.t) && (DID.test(l.t) || CODA.test(l.t) && l.t.length < 60) && !/\.{3,}|\s\d+$/.test(l.t.replace(/^\S+ \d+$/, '')));
    const sigle = r => new Set(L.filter(l => /^(\d{1,2}|[A-Z]\d{0,2})[a-z]?\.?$/.test(l.t) && l.x > r[0] && l.x < r[2] && l.y > r[1] && l.y < r[3]).map(l => l.t)).size;
    if (tutte) out.push({p: i, r: [0, 0, 1, 1], nome: D[0] ? nomeDa(D[0].t) : '', si: 1});
    else if (scan) { // la pagina è una foto intera: decide il testo che c'è sopra
      const s = sigle([0, 0, 1, 1]); if (parole < 160 && (D.length || s > 5)) out.push({p: i, r: [0, 0, 1, 1], nome: D[0] ? nomeDa(D[0].t) : '', si: 1}); else if (parole < 45 && i > 1) out.push({p: i, r: [0, 0, 1, 1], nome: '', si: 0}); }
    else {
      const {R, tratti} = immagini(await pg.getOperatorList(), OPS, vp), G = R.filter(x => area(x.r) > .11 && x.px > 90000 && x.r[2] - x.r[0] > .25 && x.r[3] - x.r[1] > .15 && !(area(x.r) > .9 && parole > 60)).sort((a, b) => area(b.r) - area(a.r)).slice(0, 4), X = G.map(x => ({p: i, r: x.r.map(n => +n.toFixed(4)), nome: '', si: 0, f: x.w + 'x' + x.h + ':' + x.r.map(n => n.toFixed(2))}));
      for (const d of D) { // la didascalia tocca all'immagine più vicina
        const g = X.filter(x => !x.nome).map(x => ({x, k: Math.max(0, x.r[1] - d.y, d.y - x.r[3]) + Math.max(0, x.r[0] - d.x, d.x - x.r[2])})).sort((a, b) => a.k - b.k)[0]; if (g && g.k < .5) { g.x.si = 1; g.x.nome = nomeDa(d.t); } }
      for (const x of X) if (!x.si && sigle(x.r) > 3) x.si = 1;
      if (!X.length && D.length && tratti > 150 && parole < 220) X.push({p: i, r: [0, 0, 1, 1], nome: nomeDa(D[0].t), si: 1, f: 'v' + i}); // disegnata a linee, senza immagini
      for (const x of X) firme.set(x.f, (firme.get(x.f) || 0) + 1); out.push(...X);
    }
    pg.cleanup(); passo(i, doc.numPages);
  }
  return out.filter(x => !x.f || firme.get(x.f) < 4 || x.nome).map(({f, ...x}) => x); // sfondi e cornici ripetuti: via
};

/* disegna solo il ritaglio, con il lato lungo di `lato` punti */
export const rendi = async (doc, m, lato) => {
  const pg = await doc.getPage(m.p), v = pg.getViewport({scale: 1}), w = (m.r[2] - m.r[0]) * v.width, h = (m.r[3] - m.r[1]) * v.height, s = lato / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  await pg.render({canvasContext: g, viewport: pg.getViewport({scale: s, offsetX: -m.r[0] * v.width * s, offsetY: -m.r[1] * v.height * s})}).promise; pg.cleanup(); return c;
};
export const jpg = (c, q = .88) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('immagine')), 'image/jpeg', q));

/* un'immagine diventa un PDF di una pagina: così segue la stessa strada di tutti gli altri PDF */
export const inPdf = (j, w, h) => {
  const T = new TextEncoder(), P = [], X = []; let n = 0; const M = u => { u = typeof u === 'string' ? T.encode(u) : u; P.push(u); n += u.length; }, k = 1000 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), dis = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`, ob = f => { X.push(n); M(`${X.length} 0 obj\n`); f(); M('\nendobj\n'); };
  M('%PDF-1.4\n'); ob(() => M('<</Type/Catalog/Pages 2 0 R>>')); ob(() => M('<</Type/Pages/Kids[3 0 R]/Count 1>>')); ob(() => M(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>`)); ob(() => M(`<</Length ${dis.length}>>stream\n${dis}\nendstream`));
  ob(() => { M(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); M(j); M('\nendstream'); });
  const x0 = n; M(`xref\n0 ${X.length + 1}\n0000000000 65535 f \n` + X.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${X.length + 1}/Root 1 0 R>>\nstartxref\n${x0}\n%%EOF`);
  const o = new Uint8Array(n); let q = 0; for (const u of P) { o.set(u, q); q += u.length; } return {buf: o.buffer, W, H};
};

/* il contrario di inPdf: ritrova il JPEG dentro il PDF di una mappa caricata */
export const daPdf = buf => { const t = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 4000))), m = /\/Filter\/DCTDecode\/Length (\d+)>>stream\n/.exec(t); if (!m) return null; const i = m.index + m[0].length, j = new Uint8Array(buf, i, Math.min(+m[1], buf.byteLength - i)); return j.length === +m[1] && j[0] === 0xFF && j[1] === 0xD8 ? j : null; };
/* zip senza compressione: i JPEG sono già compressi. F = [[nome, byte]] */
export const zip = F => {
  const T = Uint32Array.from({length: 256}, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; }), crc = u => { let c = -1; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  const o = new Date(), ora = o.getHours() << 11 | o.getMinutes() << 5 | o.getSeconds() >> 1, giorno = o.getFullYear() - 1980 << 9 | o.getMonth() + 1 << 5 | o.getDate(), P = [], C = []; let n = 0, nc = 0;
  const testa = (sig, len, f) => { const b = new Uint8Array(len), v = new DataView(b.buffer); v.setUint32(0, sig, true); f(v); return b; };
  for (const [nome, u] of F) { const q = new TextEncoder().encode(nome), c = crc(u), com = (v, k) => { v.setUint16(k, 20, true); v.setUint16(k + 2, 0x800, true); v.setUint16(k + 6, ora, true); v.setUint16(k + 8, giorno, true); v.setUint32(k + 10, c, true); v.setUint32(k + 14, u.length, true); v.setUint32(k + 18, u.length, true); v.setUint16(k + 22, q.length, true); }, da = n;
    P.push(testa(0x04034b50, 30, v => com(v, 4)), q, u); n += 30 + q.length + u.length; C.push(testa(0x02014b50, 46, v => { v.setUint16(4, 20, true); com(v, 6); v.setUint32(42, da, true); }), q); nc += 46 + q.length; }
  return new Blob([...P, ...C, testa(0x06054b50, 22, v => { v.setUint16(8, F.length, true); v.setUint16(10, F.length, true); v.setUint32(12, nc, true); v.setUint32(16, n, true); })], {type: 'application/zip'});
};

/* trascina, pizzica, rotella, doppio tocco */
export const muovi = (box, c) => {
  let k = 1, x = 0, y = 0, gi = 0, base = 1; const T = new Map(); let d0 = 0, k0 = 1, ult = 0, mosso = 0;
  const metti = () => { const b = box.getBoundingClientRect(), [w, h] = gi % 2 ? [c.height, c.width] : [c.width, c.height]; base = Math.min(b.width / w, b.height / h); const W = w * base * k, H = h * base * k, lx = Math.max(0, (W - b.width) / 2), ly = Math.max(0, (H - b.height) / 2); x = Math.max(-lx, Math.min(lx, x)); y = Math.max(-ly, Math.min(ly, y)); c.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${gi * 90}deg) scale(${base * k})`; };
  const zoom = (f, px, py) => { const b = box.getBoundingClientRect(), cx = (px ?? b.left + b.width / 2) - b.left - b.width / 2, cy = (py ?? b.top + b.height / 2) - b.top - b.height / 2, n = Math.max(1, Math.min(12, k * f)); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; metti(); };
  box.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, {passive: false});
  const due = () => { const [a, b] = [...T.values()]; return [Math.hypot(a.x - b.x, a.y - b.y) || 1, (a.x + b.x) / 2, (a.y + b.y) / 2]; };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); T.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (T.size === 1) mosso = 0; if (T.size === 2) { [d0] = due(); k0 = k; mosso = 99; } });
  box.addEventListener('pointermove', e => { const p = T.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, m0 = T.size === 2 ? due() : 0; p.x = e.clientX; p.y = e.clientY; mosso += Math.abs(dx) + Math.abs(dy); if (T.size === 1) { x += dx; y += dy; metti(); } else if (T.size === 2) { const [d, mx, my] = due(); x += mx - m0[1]; y += my - m0[2]; zoom(k0 * d / d0 / k, mx, my); } });
  const su = e => { if (!T.delete(e.pointerId)) return; if (T.size || mosso > 10 || e.type !== 'pointerup') return; const t = Date.now(); if (t - ult < 320) { ult = 0; if (k > 1.05) { k = 1; metti(); } else zoom(3, e.clientX, e.clientY); } else ult = t; };
  box.addEventListener('pointerup', su); box.addEventListener('pointercancel', su);
  const ro = new ResizeObserver(metti); ro.observe(box); metti(); return {zoom, gira: () => { gi = (gi + 1) % 4; k = 1; x = y = 0; metti(); }, metti, via: () => ro.disconnect()};
};
