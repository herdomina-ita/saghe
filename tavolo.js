/* Per la schermata «Al tavolo»: missioni, tesori e oggetti magici ricavati dal PDF.
   Guarda prima le sezioni dedicate (titoli, elenchi, «Ricompensa.»), poi le frasi. */
const pl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
const pul = s => s.replace(/\\~/g, '~').replace(/\s+/g, ' ').replace(/\s+([,.;:!?»)])/g, '$1').replace(/([«(])\s+/g, '$1').trim();
const taglia = (t, n) => { t = pul(t); if (t.length <= n) return t; const c = t.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('» ')); return i > n * .4 ? c.slice(0, i + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };
const maiu = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const MIS = /\b(mission[ei]|incaric(o|hi)|quests?|side quests?|avventure secondarie)\b/, TES = /\b(tesor[oi]|bottin[oi]|ricompense|treasures?|hoards?|rewards)\b/, OGG = /\b(oggett[oi]( magic[oi]| nuov[oi]| chiave| leggendar[io])?|magic items?|reliquie|artefatti)\b/;
const SOLDI = /\d[\d.]*\s*(?:mo|ma|mr|mp|gp|sp|pp)\b|\d[\d.]*\s*(?:monete|pezzi) d[i']/i, STAT = /\b(DV|HD) \d|\b(CA|AC) \d|\bTS (Temp|Rifl)|\bAttacco (base|in mischia)?\b.*\+\d|\b(Hit Points|Armor Class)\b/;
const VIA = /^(indice|index|contents|bestiario|statistiche|prezzi|locande|servizi|regole|equipaggiamento|equipment|gilde|bottegh|mercat|empori|shops|merci)/;
// nomi di cose che possono essere magiche; con «+1» bastano armi e armature, le altre vogliono «di qualcosa»
const ARMI = "arm[ai]|spad(?:a|e|one|oni)|spadin[oi]|pugnal[ei]|asci[ae]|martell[oi]|arc(?:o|hi)|balestr[ae]|lanci[ae]|stocc(?:o|hi)|mazz[ae]|falc[ei]|scimitarr[ae]|alabard[ae]|giavellott[oi]|frecc(?:ia|e)|dard[oi]|quadrell[oi]|frust[ae]|tridente|scud[oi]|armatur[ae]|corazz[ae]|cott[ae]|cuoio|giac(?:o|chi)|bracciali",
  COSE = "pozion[ei]|pergamen[ae]|bacchett[ae]|bastone|verg(?:a|he)|anell[oi]|amulet[oi]|mantell[oi]|stivali|guant[oi]|cintur[ae]|elm[oi]|copricapo|cerchietto|fascia|diadema|collana|medaglion[ei]|spilla|bors[ae]|sacc[ao]|tom[oi]|manuale|gemma|pietr[ae]|perla|sfera|occhiali|lenti|tappeto|corno|flauto|veste|vesti|tunica|talismano|periapto|olio|oli|unguento|polvere|olifante|faretra|scopa|mazzo|specchio|candela|incensiere|bracciali",
  QUANTI = "(?:(?:un[oa']?|il|lo|la|l'|i|gli|le|due|tre|quattro|cinque|sei|otto|dieci|\\d+)\\s*)?";
const RA = new RegExp(`(^|[\\s(«“'’:])(${QUANTI}(?:${ARMI}|${COSE})(?:\\s[a-zà-ù'’]+){0,6}?\\s\\+\\d(?:\\s[a-zà-ù'’]+){0,6}?)(?=\\s*(?:[,.;:()»”]|\\se\\s|\\so\\s|$))`, 'g'),
  RC = new RegExp(`(^|[\\s(«“'’:])(${QUANTI}(?:${COSE})(?:\\s(?:minore|maggiore|inferiore|superiore|arcan[ae]|divin[ae]|magic[oa]))?\\s(?:di|del|della|dell['’]|dello|dei|degli|delle|d['’])\\s?[a-zà-ù'’]+(?:\\s[a-zà-ù'’]+){0,4}?)(?=\\s*(?:[,.;:()»”]|\\se\\s|\\so\\s|\\scon\\s|\\snel|\\sche\\s|$))`, 'g'),
  RE = /(^|[\s("“])((?:(?:an?|the|two|three|four|\d+)\s)?(?:(?:\+\d\s[a-z]+(?:\s[a-z]+){0,2})|(?:potions?|scrolls?|wands?|rings?|rods?|staff|cloak|amulet|boots|gloves|gauntlets|belt|helm|bag|bracers|necklace|robe|medallion|ioun stone|oil|elixir) of [a-z'’]+(?:\s[a-z'’]+){0,3}?))(?=\s*(?:[,.;:()”]|\sand\s|\sor\s|\swith\s|\sthat\s|\sin\s|$))/gi;
const NOMAG = /\b(di|d'|del|della|dell'|of) ?(ferro|legno|cuoio|lana|seta|rame|bronzo|ottone|argento|oro|pelle|pelo|pietra|farina|grano|fiori|erbe|carte|acqua|famiglia|fidanzamento|nozze|matrimonio|sangue|vetro|cera|stoffa|sego|lanterne|lampada|guaritore|catalogazione|viaggio|monete|gemme|iron|wood|silver|gold|leather)\b/;

export const ricava = (B, corpo, T, luoghi, persone) => {
  const peso = {}; for (const b of B) if (b.h <= corpo * 1.1) for (const r of b.run) peso[r.f] = (peso[r.f] || 0) + r.t.length; const base = (Object.entries(peso).sort((a, b) => b[1] - a[1])[0] || [])[0];
  const Mi = [], Te = [], Og = [], citta = luoghi.filter(l => l.imp).map(l => [pl(l.nome), l.nome]), qualeCitta = t => { const k = pl(t); const c = citta.find(([q]) => k === q || k.startsWith(q + ' ') || k.startsWith(q + ',')); return c ? c[1] : ''; }, cittaIn = t => { const k = ' ' + pl(t) + ' ', c = citta.find(([q]) => new RegExp('[^a-z]' + q.replace(/[^a-z0-9]+/g, '[^a-z0-9]+') + '[^a-z]').test(k)); return c ? c[1] : ''; };
  const voc = new Set(); let ci = 0, ce = 0; for (const b of B) for (const w of b.t.match(/[A-Za-zà-ù]+/g) || []) { if (/^[a-zà-ù]/.test(w)) voc.add(w); if (/^(di|il|che|per|non|una|del)$/.test(w)) ci++; if (/^(of|the|and|is|with|that)$/.test(w)) ce++; } const en = ce > ci;
  // capolettera staccato: «L» + «a Festa» = «La Festa», «A» + «mezza giornata» = «A mezza giornata»
  B.forEach((b, i) => { const a = B[i - 1]; if (a && /^[A-ZÀ-Ù]$/.test(a.t) && a.h > b.h * 1.5 && !b.capo) { const w = (b.t.match(/^[a-zà-ù]+/) || [''])[0]; b.capo = a.t + (!w || /[AEÈOI]/.test(a.t) && w.length > 2 && voc.has(w) ? ' ' : '') + b.t; } });
  const testoB = b => { if (b.capo || !/^[a-zà-ù]/.test(b.t)) return b.capo || b.t; const a = B.find(a => a.p === b.p && /^[A-ZÀ-Ù]$/.test(a.t) && a.h > b.h * 1.5 && a.x0 < b.x0 + 4 && Math.abs(a.y - b.y) < a.h * 1.5), w = b.t.match(/^[a-zà-ù]+/)[0]; return a ? a.t + (/[AEÈOI]/.test(a.t) && w.length > 2 && voc.has(w) ? ' ' : '') + b.t : b.t[0].toUpperCase() + b.t.slice(1); }, sottile = b => b.L.length < 3 && b.run.length === 1 && b.run[0].f !== base && b.t.length > 4 && b.t.length < 90 && /^["“«]?[A-ZÀ-Ù]/.test(b.t) && !/[.:;,]$/.test(b.t) && !/^da leggere/i.test(b.t) && !b.riga;
  // albero dei titoli: per ogni titolo, i titoli che lo contengono
  const pila = [], I = B.map((b, i) => { if (T.has(b) && b.t.length > 1 && !/^da leggere/i.test(b.t) || sottile(b) && pila.some(s => MIS.test(pl(s.t)))) { while (pila.length && pila[pila.length - 1].h <= b.h * 1.04) pila.pop(); const sopra = [...pila]; pila.push(b); return {b, i, tit: 1, sopra}; } return {b, i, sopra: [...pila]}; });
  const corpoDi = i => { const o = []; for (let j = i + 1; j < I.length && !(I[j].tit && I[j].b.h >= I[i].b.h * .96); j++) if (!I[j].tit) o.push(I[j]); return o; };
  // un blocco può contenere più voci di elenco attaccate: ogni riga che comincia in evidenza dopo un punto ne apre una
  const voci = b => { const o = []; let c = null; b.L.forEach((l, i) => { const p = b.L[i - 1]; if (!c || l.r[0].f !== base && /^[•▪◦‣\s]*["“«]?[A-ZÀ-Ù]/.test(l.t) && /[.»”!?)]\s*$/.test(p.t)) o.push(c = []); l.r.forEach((r, k) => { const t = (k ? (r.sp ? ' ' : '') : c.length ? ' ' : '') + r.t, u = c[c.length - 1]; if (u && !k && /[a-zà-ù][-‐­]$/.test(u.t) && /^\s[a-zà-ù]/.test(t)) { u.t = u.t.replace(/[-‐­]$/, ''); if (u.f === r.f) u.t += t.trim(); else c.push({f: r.f, t: t.trim()}); } else if (u && u.f === r.f) u.t += t; else c.push({f: r.f, t}); }); }); return o.map(r => ({run: r, t: pul(r.map(x => x.t).join(''))})); };
  const capDi = x => x.sopra[0] ? x.sopra[0].t : '', parDi = x => x.sopra.length ? x.sopra[x.sopra.length - 1].t : '';

  // ---- missioni ----
  const presi = new Set();
  for (const x of I) if (x.tit && x.sopra.some(s => MIS.test(pl(s.t))) && !MIS.test(pl(x.b.t)) && !OGG.test(pl(x.b.t)) && !TES.test(pl(x.b.t))) {
    if (x.sopra.some(s => presi.has(s))) continue;
    const C = corpoDi(x.i), V = C.flatMap(c => voci(c.b).map(v => v.t)), tutto = V.join(' '); if (tutto.length < 60 || !/\b(LI|CR|GS) ?\d|livell|ricompensa|affida|reward|level/i.test(tutto + x.b.t)) continue;
    presi.add(x.b); const prendi = re => { const i = V.findIndex(t => re.test(t)); return i < 0 ? '' : V[i].replace(re, '').trim(); };
    const chi = prendi(/^chi (la|lo) affida\s*:\s*|^(quest )?giver\s*:\s*/i), ric = prendi(/^(da leggere ai giocatori\s*)?(ricompensa|rewards?)\s*[.:]\s*/i), chiede = prendi(/^(che )?cosa chiede\s*[.:]\s*|^obiettivo\s*[.:]\s*|^(goal|objective)\s*[.:]\s*/i);
    const breve = V[0] && V[0].length < 130 && !chi ? V[0] : '', sp = x.sopra.map(s => qualeCitta(s.t)).find(Boolean) || cittaIn(breve), li = (x.b.t.match(/\((LI|CR|GS)[^)]*\)/i) || [''])[0];
    Mi.push({nome: x.b.t.replace(/\s*\((LI|CR|GS)[^)]*\)/i, ''), ruolo: [chi && 'Affidata da: ' + chi.replace(/\s*\(n\. ?\d+\)/g, '').replace(/[.]$/, ''), breve.replace(/[.]$/, ''), li.replace(/[()]/g, '')].filter(Boolean).join(' · '), testo: [taglia(chiede || V.find(t => t !== breve && t.length > 60) || '', 520), ric && 'Ricompensa: ' + taglia(ric, 360)].filter(Boolean).join(' '), citta: sp, dove: sp, p: x.b.p});
  }
  // i capitoli dell'avventura sono la trama principale
  for (const x of I) if (x.tit && /\((livell[oi]|level)[^)]*\)|^(parte|capitolo|atto|chapter|part) (\d+|[ivx]+)\b/i.test(x.b.t) && !TES.test(pl(x.b.t)) && !x.sopra.some(s => TES.test(pl(s.t)) || /\(livell/i.test(s.t))) {
    const C = corpoDi(x.i), V = C.slice(0, 14).map(c => testoB(c.b)).filter(t => t.length > 70 && !/^da leggere/i.test(t)); if (!V.length) continue; if (Mi.some(y => y.imp && pl(y.nome) === pl(x.b.t))) continue; const m = x.b.t.match(/\(([^)]*)\)\s*$/);
    Mi.push({nome: x.b.t.replace(/\s*\((livell|level)[^)]*\)\s*$/i, ''), ruolo: m ? maiu(m[1]) : '', testo: taglia(V[0], 600), citta: '', dove: '', p: x.b.p, imp: 1}); }

  // ---- tesori ----
  const stat = b => STAT.test(b.t), inStat = x => x.sopra.some(s => /^(statistiche|bestiario|png|bestiary)/.test(pl(s.t)));
  let sotto = ''; const seg = []; // pezzi di testo in cui cercare gli oggetti
  for (const x of I) {
    const ct = x.sopra.some(s => TES.test(pl(s.t))), co = x.sopra.length && OGG.test(pl(parDi(x)));
    if (x.tit) { sotto = ''; continue; } if (stat(x.b) || inStat(x)) continue;
    const par = parDi(x), luogo = () => sotto || (TES.test(pl(par)) ? '' : par);
    if (ct && x.b.L.length === 1 && x.b.run.length === 1 && x.b.run[0].f !== base && x.b.t.length < 70 && !/[.:]$/.test(x.b.t)) { sotto = x.b.t; continue; }
    for (const v of voci(x.b)) {
      const r0 = v.run[0], nm = r0 && v.run.length > 1 && r0.f !== base ? pul(r0.t).replace(/^[•▪◦‣]\s*/, '').replace(/[:.]+$/, '') : '';
      const m = v.t.replace(/^[•▪◦‣]\s*/, '').match(/^(?:tesor[oi]|bottino|treasure)\s*[.:]\s*(.{8,})/i);
      if (co && nm && nm.length > 3 && nm.length < 70 && v.t.length > nm.length + 20) { const resto = pul(v.run.slice(1).map(r => r.t).join('')).replace(/^[.:]\s*/, ''), q = resto.match(/^\(([^)]*)\)\s*:?\s*/); Og.push({nome: nm, ruolo: q ? q[1] : '', testo: taglia(q ? resto.slice(q[0].length) : resto, 700), citta: '', dove: '', p: x.b.p, imp: 1}); }
      else if (m) { const n = par || capDi(x) || 'Pagina ' + x.b.p; Te.push({nome: n, ruolo: '', testo: taglia(m[1], 700), citta: capDi(x) === n ? '' : capDi(x), dove: capDi(x) === n ? '' : capDi(x), p: x.b.p}); seg.push({t: m[1], d: n, g: capDi(x), p: x.b.p, ok: 1}); }
      else if (ct && nm && nm.length < 90 && (SOLDI.test(v.t) || /\b(pozion|pergamen|bacchett|anell|gemm|gioiell|arma|spad|oggett|potion|scroll|ring|gem)/i.test(v.t))) { const resto = pul(v.run.slice(1).map(r => r.t).join('')).replace(/^[.:]\s*/, ''); Te.push({nome: nm, ruolo: '', testo: taglia(maiu(resto), 700), citta: luogo(), dove: luogo(), p: x.b.p}); seg.push({t: resto, d: nm, g: luogo(), p: x.b.p, ok: 1}); }
      else if (!co && !VIA.test(pl(par)) && !VIA.test(pl(capDi(x)))) seg.push({t: v.t, d: par || capDi(x), g: capDi(x), p: x.b.p, ok: ct});
    }
  }
  if (Te.length < 3) for (const s of seg) if (!s.ok) for (const f of s.t.match(/[^.!?]+[.!?]?/g) || []) if ((SOLDI.test(f) || /\b(gemme|gioielli|gems|jewels)\b/i.test(f)) && /\b(trov\w+|conten\w+|contien\w+|nascond\w+|nascost\w+|custod\w+|forzier\w+|scrign\w+|cass[ae]|tesoro|bottino|chest|hoard|find|contains?|hidden|treasure)\b/i.test(f) && Te.length < 60) Te.push({nome: s.d || 'Pagina ' + s.p, ruolo: '', testo: taglia(f, 400), citta: s.g === s.d ? '' : s.g, dove: s.g === s.d ? '' : s.g, p: s.p});
  // senza una sezione di missioni: chi chiede o promette qualcosa agli eroi
  if (Mi.filter(m => !m.imp).length < 1) for (const s of seg) for (const f of s.t.match(/[^.!?]+[.!?]?/g) || []) if (/\b(chied\w+|offr\w+|promett\w+|incaric\w+|ingagg\w+|assold\w+|implor\w+|supplic\w+|asks?|offers?|hires?|begs?|promises?)\b/i.test(f) && (/\b(eroi|personaggi|pg|avventurieri|gruppo|loro|characters|adventurers|party|heroes|them)\b/i.test(f) || /\b(offre|promette|paga|offers|pays)\b/i.test(f) && SOLDI.test(f)) && (SOLDI.test(f) || /\b(di (aiutar|trovar|recuperar|salvar|scoprir|portar|uccider|eliminar|scortar|liberar|indagar)\w*|ricompensa|to (find|rescue|help|kill|recover|bring|escort|save|investigate)|reward|in cambio|in exchange)\b/i.test(f)) && Mi.length < 40) { const i = s.t.indexOf(f), trova = t => { const k = pl(t); let u = -1, n = ''; for (const p of persone) { const q = k.lastIndexOf(pl(p.nome.split(' ').length > 1 ? p.nome : p.nome)); if (q > u) { u = q; n = p.nome; } } return n; }, chi = trova(f) || trova(s.t.slice(0, i));
    if (Mi.some(m => !m.imp && m.testo.includes(f.trim().slice(0, 60)))) continue; Mi.push({nome: chi ? 'La richiesta di ' + chi : 'Richiesta a pagina ' + s.p, ruolo: chi ? 'Affidata da: ' + chi : '', testo: taglia(s.t.slice(Math.max(0, s.t.lastIndexOf('. ', i - 3) + 1)), 420), citta: s.d, dove: s.d, p: s.p}); }

  // ---- oggetti magici, con prezzo e posto ----
  for (const s of seg) for (const [R, piu] of en ? [[RE, 0]] : [[RA, 1], [RC, 0]]) { R.lastIndex = 0; let m; const basso = s.t.replace(/(^|[.!?:»“"(]\s*)([A-ZÀ-Ù])/g, (x, a, b) => a + b.toLowerCase()); while ((m = R.exec(en ? s.t : basso))) {
    let n = pul(m[2]).replace(/\s+(che|con|e|o|di|del|della|nel|nella|per|da|ma|and|or|of|the|in)$/i, ''); const dopo = s.t.slice(m.index + m[0].length, m.index + m[0].length + 90), va = dopo.match(/^[^.;,(]{0,40}\(([^)]{0,50}?\d[\d.]*\s*(?:mo|gp)[^)]{0,30})\)/i); R.lastIndex = m.index + m[0].length;
    if (piu && !s.ok && !va && !/magic/i.test(s.t)) continue; if (!s.ok && !va && !/\+\d/.test(n) && /^(un[oa]? |il |la |l'|lo |i |le |gli |\d+ )?(pietr|polver|gemm|specchi|sacc|fasci|bors|tom[oi]|manual|candel|corn[oi]|vest[ei]|tunic|perl[ae]|mazz|scop|tappet|sfer|mantell|collan|spill|olio|medaglion)/.test(pl(n)) && !/magic/i.test(s.t)) continue; if (NOMAG.test(pl(n)) || n.length < 8 || /\+\d/.test(n) !== !!piu && R === RC) continue;
    const pulito = maiu(n.replace(/^(uno?|una|il|lo|la|i|gli|le|an?|the)\s+(?=[a-zà-ù+])/i, '').replace(/^(un|l)['’]\s?/i, ''));
    if (Og.some(o => !o.imp && pl(o.nome) === pl(pulito) && o.dove === s.d) || Og.some(o => o.imp && pl(pulito).includes(pl(o.nome)))) continue;
    const i0 = Math.max(s.t.lastIndexOf('. ', m.index) + 1, 0), f = s.t.slice(i0).match(/^.*?[.!?](?=\s|$)/); Og.push({nome: pulito, ruolo: va ? va[1].trim() : '', testo: taglia((f ? f[0] : s.t.slice(i0)).trim(), 420), citta: s.g || '', dove: s.d || '', p: s.p}); } }
  const esci = l => l.filter(x => x.nome && /[a-zà-ù]{2}/i.test(x.nome)).slice(0, 400).map(x => ({nome: pul(x.nome), ruolo: pul(x.ruolo || ''), testo: x.testo || '', dove: [x.dove, x.citta].filter((s, i, a) => s && a.indexOf(s) === i).join(', '), citta: x.citta || '', imp: x.imp ? 1 : 0, p: x.p, comp: []}));
  return {missioni: esci(Mi), oggetti: esci(Og), tesori: esci(Te)};
};
