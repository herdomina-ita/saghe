/* Poche righe su di cosa parla l'avventura: l'apertura e la chiusura della prefazione (o sinossi, introduzione…). */
const pl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase().replace(/^[\s\d.:–—-]+/, '').trim();
const SEZ = [/^(prefazione|preface|foreword|premessa)\b/, /^(sinossi|trama|riassunto|la storia in breve|synopsis|adventure (summary|synopsis|overview)|story overview|plot)\b/, /^(antefatto|background|adventure background|la storia|prologo|prologue)\b/, /^(introduzione|introduction|panoramica|overview)\b/];
const VIA = /\b(manuale del giocatore|manuale dei mostri|guida del dungeon master|questo (manuale|volume|libro|documento|modulo)|capitol[oi] \d|copyright|isbn|diritti riservati|all rights reserved|open game|licen[sz]|stampat[oa]|editor|traduzione di|this (book|document|module|product)|player's handbook|monster manual|dungeon master's guide|classe armatura \d|punti ferita \d|armor class \d|hit points \d|www\.|playtest|ringraziament)/i;
const prosa = t => t.length > 45 && /[.!?…»"”]$/.test(t) && (t.match(/[a-zà-ù]{2,}/g) || []).length > 7 && !VIA.test(t);
// «QUESTA È UNA SAGA completa» → «Questa è una saga completa»
const giu = t => t.replace(/^[A-ZÀ-Ù][A-ZÀ-Ù'’,]*(?: [A-ZÀ-Ù'’,]+)+(?= )/, m => m.length < 6 ? m : m[0] + m.slice(1).toLowerCase());
const taglia = (t, n) => { if (t.length <= n) return t; const F = t.match(/[^.!?…]+(?:[.!?…]+[»"”]?|$)\s*/g) || [t]; let o = ''; for (const f of F) { if (o && (o + f).trim().length > n) break; o += f; } o = o.trim(); return o.length <= n * 1.3 ? o : o.slice(0, o.lastIndexOf(' ', n)) + '…'; };
const N = 620;
export const prefazione = (B, T, corpo) => {
  const pulisci = b => giu(b.t.replace(/\s+/g, ' ').replace(/^[^\wÀ-ù«"“'’]+/, '').trim());
  const monta = P => { if (P.length < 2) return taglia(P[0], N); const u = P[P.length - 1], coda = P.length > 2 && u.length > 70 && u.length < 300 ? u : ''; let o = [], r = N - coda.length; for (const p of coda ? P.slice(0, -1) : P) { if (r < 60) break; const x = taglia(p, r); if (x.length > r * 1.3) break; o.push(x); r -= x.length; if (x !== p) break; } return [...o, coda].filter(Boolean).join('\n'); };
  for (const re of SEZ) for (let i = 0; i < B.length; i++) { const b = B[i]; if (!T.has(b) || !re.test(pl(b.t)) || b.t.length > 60) continue; const P = []; let pag = b.p;
    for (let j = i + 1; j < B.length && P.length < 16 && !(T.has(B[j]) && (B[j].h >= b.h * .9 || P.length > 1)); j++) if (!T.has(B[j]) && B[j].h > corpo * .8) { let t = pulisci(B[j]); if (!prosa(t)) continue;
      // capolettera stampato grande, separato dal resto della parola
      if (/^[a-zà-ù'’]/.test(t)) { const q = B[j], c = B.find(x => x.p === q.p && /^[«"“]?[A-ZÀ-Ù]$/.test(x.t.trim()) && x.h > corpo * 1.8 && x.y <= q.y + 2 && x.y > q.y - x.h * 1.1); if (c) t = c.t.trim() + t; }
      if (!P.length) pag = B[j].p; P.push(t); }
    if (P.join('').length > 160) return {t: monta(P), p: pag, da: b.t}; }
  // nessuna sezione adatta: i primi paragrafi veri del libro
  const P = B.filter(b => b.p <= 14 && !T.has(b) && Math.abs(b.h - corpo) < corpo * .15).map(b => ({t: pulisci(b).replace(/^.{0,200}?\b(?:Prefazione|Introduzione|Premessa|Sinossi|Introduction|Synopsis|Background)\s+(?=[A-ZÀ-Ù])/, ''), p: b.p})).filter(x => x.t.length > 140 && prosa(x.t)).slice(0, 2);
  return P.length ? {t: taglia(P.map(x => x.t).join('\n'), N - 150), p: P[0].p, da: ''} : null;
};
