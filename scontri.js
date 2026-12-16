/* Scontri dell'avventura: le creature che hanno la scheda nel PDF e quelle nominate nel testo, con la scheda del bestiario del Tavolo. */
const pl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
const pul = s => s.replace(/\\~/g, '~').replace(/\s+/g, ' ').replace(/\s+([,.;:!?)])/g, '$1').trim();
const S35 = /\bDV\s*:?\s*\d+(?:d\d+|\/)|\bDadi Vita\b|\bHit Dice\b/, S5 = /\b(Classe Armatura|Armor Class|CA)\s*:?\s*\d+[\s\S]{0,120}\b(Punti Ferita|Hit Points|PF)\s*:?\s*\d+/i;
const ETI = /^(?:•\s*)?(DV|Dadi Vita|Iniz|Iniziativa|Vel|Velocità|CA|Classe Armatura|BAB\/Lotta|Attacco completo|Attacco|Attacchi speciali|Qualità speciali|TS|Car|Abilità|Talenti|GS|Punti Ferita|Tiri Salvezza|Sensi|Linguaggi|Sfida|Azioni|Reazioni|Equipaggiamento|Incantesimi[^:.]{0,30}|Tattica|Tesoro)\b/i;

/* dal PDF: schede con i numeri, e l'elenco dei titoli per sapere dove si incontrano le altre creature */
export const schedeMostri = (B, T) => {
  const out = [], tit = [], inc = []; let sopra = [];
  B.forEach((b, i) => {
    // incontro scritto in grassetto all'inizio di un paragrafo
    const gr = !T.has(b) && pul(b.t).match(/^((?:Incontro|Scontro|Encounter)\s*\d+\s*[—–:-]\s*[^.()]{3,70}?)\s*\((?:LI|GS|EL|CR)\s*([^)]{1,40})\)\s*\.?\s*(.*)$/);
    if (gr) { let x = gr[3] + '\n'; for (let j = i + 1; j < B.length && x.length < 1400 && !T.has(B[j]) && !/^(Incontro|Scontro|Encounter)\s*\d/.test(B[j].t); j++) x += pul(B[j].t) + '\n'; inc.push({nome: gr[1], li: gr[2], p: b.p, dove: sopra.length ? sopra[0].nome || sopra[0].t : '', testo: x.slice(0, 1600)}); }
    if (!T.has(b) || b.t.length < 3) return; while (sopra.length && sopra[sopra.length - 1].h <= b.h * 1.04) sopra.pop(); const su = sopra.map(x => x.nome || x.t); sopra.push(b); if (tit.length < 900) tit.push([b.p, b.t, su[su.length - 1] || '']);
    const ni = b.t.match(/^(?:Incontro|Scontro|Combattimento|Battaglia|Encounter|Fight)\b(?:\s*\d+)?\s*[—–:.-]?\s*(.*)$/i);
    if (ni && (/^\S+\s*\d/.test(b.t) || /\((?:LI|GS|EL|CR|liv)/i.test(b.t))) { let x = ''; for (let j = i + 1; j < B.length && x.length < 2600 && !(T.has(B[j]) && B[j].h >= b.h * .97 && B[j].t.length > 2); j++) x += pul(B[j].t) + '\n'; inc.push({nome: pul(b.t).replace(/\s*\(\s*(?:LI|EL)[^)]*\)\s*$/i, ''), li: (b.t.match(/\((?:LI|EL|GS|CR)\s*([^)]*)\)/i) || [])[1] || '', p: b.p, dove: su[0] || '', testo: x.slice(0, 2600)}); }
    const C = []; for (let j = i + 1; j < B.length && !(T.has(B[j]) && B[j].t.length > 2) && C.length < 40; j++) C.push(B[j]); const testa = C.slice(0, 7).map(c => c.t).join('\n'), e35 = S35.test(testa), e5 = S5.test(testa); if (!e35 && !e5 || ni || /^(come |gli strumenti|regole|cambi )/i.test(b.t) || e35 && !e5 && !(/\bDV\s*:?\s*\d|Dadi Vita|Hit Dice/.test(testa) && /\b(CA|AC|Classe Armatura|Armor Class)\s*:?\s*\d/.test(testa))) return;
    const righe = []; for (const c of C) { const t = pul(c.t).replace(/^[•▪◦‣]\s*/, ''); if (t.length < 2) continue; righe.push(t); if (righe.join('').length > 6000) break; }
    const tutto = righe.join(' '), gs = (tutto.match(/\bGS\s*:?\s*(\d+(?:\/\d+)?)/) || tutto.match(/\b(?:Sfida|Challenge)\s*:?\s*(\d+(?:\/\d+)?)/) || [])[1] || '', lv = righe.slice(0, 3).map(t => (t.match(/^((?:uman|elf|nan|halfling|gnom|mezz|orc|goblin|tiefling)[a-zà-ù]*(?: [a-zà-ù]+){1,3} \d+)/i) || [])[1]).find(Boolean) || '';
    out.push({nome: b.nome || b.t, ruolo: [lv || (righe[0] && righe[0].length < 90 && !/\d/.test(righe[0]) ? righe[0].replace(/[.]$/, '') : ''), gs && 'GS ' + gs].filter(Boolean).join(' · '), testo: '', righe, gs, dove: su[0] || '', citta: su[0] || '', p: b.p, imp: 1, comp: []});
  });
  // stessa scheda scritta due volte: resta la più completa
  const M = new Map(); for (const x of out) { const k = /aggiornat/i.test(x.nome) ? x.nome + x.p : pl(x.nome), g = M.get(k); if (!g || g.righe.join('').length < x.righe.join('').length) M.set(k, x); }
  return {scontri: [...M.values()], incontri: inc, titoli: tit};
};

// nomi che sono anche parole comuni: valgono solo con un numero davanti o in mezzo a un combattimento
const COMUNI = new Set('ombra guardia spettro lupo orso gatto topo ratto cane cavallo corvo bruto nobile popolano mago spia veterano sacerdote accolito bandito cultista cavaliere druido gladiatore assassino alce capra cervo mulo pony falco gufo aquila granchio rana lucertola donnola ragno serpente leone tigre elefante mammut cammello babbuino medusa vespa scorpione pipistrello polpo squalo iena cinghiale rinoceronte avvoltoio tasso gorilla scimmia coccodrillo pantera puma ghiottone asino bisonte pirata berserker comandante guerriero fata angelo shadow guard wolf bear cat rat dog horse raven thug noble commoner mage spy veteran priest acolyte bandit cultist knight druid gladiator assassin elk goat deer mule hawk owl eagle crab frog lizard weasel spider snake lion tiger elephant bat shark hyena boar vulture badger ape crocodile panther scorpion'.split(' '));
const NUM = {un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, dodici: 12, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10};
const LOTTA = /\b(attacc\w+|combatt\w+|aggred\w+|iniziativa|ostil\w+|round|agguato|imboscata|scontro|incontro|difend\w+|nemic\w+|GS|LI|schede?|statistiche|attacks?|fights?|hostile|initiative|ambush|stat block|encounter)\b/i;
const flex = w => w.length < 4 ? w : /[aeio]$/.test(w) ? w.replace(/(ca|ga|co|go|io|[aeio])$/, m => m.length === 2 ? (m === 'io' ? 'i?o?i?' : m[0] + 'h?[aeio]') : '[aeio]{1,2}') : /man$/.test(w) ? w.slice(0, -2) + '[ae]n' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + '(?:y|ies)' : /f$/.test(w) ? w.slice(0, -1) + '(?:f|ves|fs)' : w + '(?:s|es)?';
const rx = n => pl(n).replace(/\(.*?\)/g, '').trim().split(/[^a-z0-9]+/).filter(Boolean).map(w => /^(di|del|della|dei|delle|dal|dalla|of|the|a|d)$/.test(w) ? w : flex(w)).join("[^a-z0-9]{1,3}");

/* pagine: testo di ogni pagina; titoli: [pagina, titolo, capitolo] */
export const trovaMostri = (pagine, titoli, bestie, gia) => {
  const T = pagine.map(p => pl(p)), conta = t => (t.match(/\b(the|and|of|with|is)\b/g) || []).length - (t.match(/\b(il|di|che|per|una)\b/g) || []).length, en = T.slice(0, 60).reduce((a, t) => a + conta(t), 0) > 0, out = [];
  const capo = (p, z) => { let a = null, da = 0; for (const t of titoli) { if (t[0] > p) break; if (t[0] === p) { const i = T[p - 1].indexOf(pl(t[1]).replace(/\s+/g, ' ').slice(0, 40), da); if (i > z) break; if (i >= 0) da = i; } a = t; } return a; };
  const voci = bestie.flatMap((b, i) => (en && b[1] ? [b[1]] : b[5] ? [b[0], b[5]] : [b[0]]).map(n => ({b, i, n}))).filter(v => v.n && v.n.length > 2), W = voci.map(v => ({...v, r: rx(v.n), w: pl(v.n).split(/[^a-z]+/).filter(Boolean)})).sort((a, b) => b.w.length - a.w.length || b.r.length - a.r.length);
  const num = '(?:(\\d{1,2}|' + Object.keys(NUM).join('|') + ')\\s+(?:[a-z]+\\s+)?)?', occ = T.map(() => []), tutto = T.join('\n');
  for (const v of W) { const lungo = v.w.reduce((a, b) => b.length > a.length ? b : a, ''); if (!tutto.includes(lungo.slice(0, Math.max(3, lungo.length - 3)))) continue; const R = new RegExp('(?:^|[^a-z0-9])' + num + '(' + v.r + ')(?![a-z])', 'g'), com = v.w.length === 1 && COMUNI.has(v.w[0]) || v.w.length === 1 && /^(animale|bestia)$/i.test(v.b[3]), pos = []; let tot = 0;
    T.forEach((t, p) => { R.lastIndex = 0; let m, ok = 0, q = 0, z0 = 1e9; while ((m = R.exec(t))) { const a = m.index + m[0].length - m[2].length, z = a + m[2].length; if (occ[p].some(([x, y]) => a < y && z > x)) continue; const n = m[1] ? NUM[m[1]] || +m[1] : 0, giro = pagine[p].slice(Math.max(0, a - 170), z + 170); if (com && !((n > 1 || /^\s*\((vedi|gs|see)/i.test(t.slice(z, z + 12))) && LOTTA.test(giro))) continue; if (!com && v.w.length === 1 && !n && !LOTTA.test(giro)) { ok += .4; } else ok += 1; occ[p].push([a, z]); z0 = Math.min(z0, a); q = Math.max(q, n < 13 ? n : 0); }
      if (ok >= 1) { pos.push({p: p + 1, q, z: z0}); tot += ok; } });
    if (pos.length) out.push({v, pos, tot}); }
  const J = gia.map(x => pl(x).replace(/\(.*?\)/g, '').split(/[^a-z]+/).filter(Boolean)), doppio = o => { const w = pl(o.v.b[0]).replace(/\(.*?\)/g, '').split(/[^a-z]+/).filter(Boolean), g = J.find(j => w.every(x => j.includes(x))); return g && (g.length === w.length || !o.pos.some(x => x.q > 1 && x.q < 9)); };
  return out.filter(o => !doppio(o)).sort((a, b) => a.pos[0].p - b.pos[0].p).map(({v, pos}) => { const b = v.b, C = new Map(); for (const x of pos) { const c = capo(x.p, x.z), k = c ? c[1] : 'Pagina ' + x.p; if (!C.has(k)) C.set(k, {t: k, s: x.q > 1 ? 'fino a ' + x.q : '', p: x.p, n: 1}); }
    return {nome: b[0], ruolo: [b[3], 'GS ' + frazione(b[2])].join(' · '), testo: '', stat: b[4], gs: b[2], dove: '', citta: 'Dal bestiario', p: pos[0].p, imp: 0, comp: [...C.values()], quanti: Math.max(...pos.map(x => x.q))}; });
};
export const frazione = g => ({0.125: '1/8', 0.25: '1/4', 0.3333: '1/3', 0.3: '1/3', 0.5: '1/2', 0.1667: '1/6'})[g] || String(g).replace(/\.0$/, '');

/* ---- la scheda completa ---- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const riga = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
const car6 = (N, V) => `<ol class="car6">${N.map((n, i) => `<li><span>${n}</span><b>${esc(V[i][0])}</b><i>${esc(V[i][1] || '')}</i></li>`).join('')}</ol>`;
const mod = v => { const n = parseInt(v); return isNaN(n) ? '' : (n >= 10 ? '+' : '−') + Math.abs(Math.floor((n - 10) / 2)); };
const F = ['For', 'Des', 'Cos', 'Int', 'Sag', 'Car'];
const blocco = (t, L) => L && L.length ? `<h4>${t}</h4>${L.map(x => { const m = String(x).match(/^([^.]{2,70})\.\s+([\s\S]+)$/); return `<p>${m ? `<b>${esc(m[1])}.</b> ${esc(m[2])}` : esc(x)}</p>`; }).join('')}` : '';
export const schedaHtml = x => {
  const s = x.stat;
  if (s && s.dv) { const c = F.map(f => (String(s.car).match(new RegExp(f + '\\s*([\\d—–-]+)')) || [])[1]); return `<div class="stat"><dl>${riga('Taglia e tipo', s.taglia + ' · ' + x.ruolo.split(' · ')[0])}${riga('Dadi Vita', s.dv)}${riga('Iniziativa', s.ini)}${riga('Velocità', s.vel)}${riga('Classe Armatura', s.ca)}${riga('Attacco base e lotta', s.bab)}${riga('Attacco completo', s.att)}${riga('Spazio e portata', s.spazio)}</dl>${c.every(Boolean) ? car6(F, c.map(v => [v, mod(v)])) : `<p>${esc(s.car)}</p>`}<dl>${riga('Attacchi e qualità speciali', s.sp)}${riga('Tiri salvezza', s.ts)}${riga('Abilità', s.abil)}${riga('Talenti', s.tal)}${riga('Ambiente', s.amb)}${riga('Organizzazione', s.org)}${riga('Tesoro', s.tes)}${riga('Allineamento', s.al)}${riga('Avanzamento', s.av)}</dl></div>`; }
  if (s) return `<div class="stat"><p><i>${esc(x.ruolo.split(' · ')[0])} ${esc(String(s.taglia || '').toLowerCase())}, ${esc(s.al)}</i></p><dl>${riga('Classe Armatura', s.ca)}${riga('Punti Ferita', s.pf)}${riga('Velocità', s.vel)}${riga('Iniziativa', s.ini)}</dl>${s.car ? car6(F, s.car) : ''}<dl>${riga('Tiri salvezza', s.ts)}${riga('Abilità', s.abil)}${riga('Vulnerabilità', s.vuln)}${riga('Resistenze', s.res)}${riga('Immunità ai danni', s.imm)}${riga('Immunità alle condizioni', s.cimm)}${riga('Equipaggiamento', s.attr)}${riga('Sensi', s.sensi)}${riga('Lingue', s.lingue)}${riga('Sfida', s.gsr)}</dl>${blocco('Tratti', s.tratti)}${blocco('Azioni', s.azioni)}${blocco('Azioni bonus', s.bonus)}${blocco('Reazioni', s.reazioni)}${blocco('Azioni leggendarie', s.legg)}</div>`;
  if (x.righe) { const t = x.righe.join(' '), c = F.map(f => (t.match(new RegExp('\\b' + f + '\\s*:?\\s*(\\d+|—|–)')) || [])[1]), E = /(^|[.;)]\s+)((?:DV|Iniz|Vel|CA|BAB\/Lotta|BAB|Attacco completo|Attacco|Attacchi speciali|Qualità speciali|TS|Car|Abilità|Talenti|GS|Equipaggiamento|Punti Ferita|Classe Armatura|Velocità|Tiri [Ss]alvezza|Sensi|Linguaggi|Sfida|Incantesimi[^:.]{0,40})\b:?)/g; const E5 = /\s*((?:Classe Armatura|Armor Class|Punti Ferita|Hit Points|Velocità|Speed)(?= \d)|(?:Tiri Salvezza|Saving Throws|Resistenze? a[il] dann[io]|Resistenza ai danni|Immunità a[il][a-z]* [a-z]+|Vulnerabilità a[il] dann[io]|Damage \w+|Condition Immunities|Skills|Sensi|Senses|Linguaggi|Languages|Sfida|Challenge|Azioni bonus|Azioni leggendarie|Azioni|Reazioni|Bonus Actions|Legendary Actions|Actions|Reactions)(?= [A-ZÀ-Ù0-9+—-]))/g;
    if (/\b(Punti Ferita|Hit Points)\s*\d/.test(t)) return `<div class="stat">${c.every(Boolean) ? car6(F, c.map(v => [v, mod(v)])) : ''}${x.righe.map(r => `<p>${esc(r).replace(E5, '<br><b>$1</b>').replace(/^<br>/, '')}</p>`).join('')}</div>`;
    return `<div class="stat">${c.every(Boolean) ? car6(F, c.map(v => [v, mod(v)])) : ''}${x.righe.map(r => `<p>${esc(r).replace(E, '$1<b>$2</b>')}</p>`).join('')}</div>`; }
  return '';
};

/* chi c'è dentro un incontro: M = tutte le schede; delle schede aggiornate vale la prima che viene dopo */
export const chiCe = (inc, M) => {
  const o = inc.nome + '\n' + inc.testo, t = pl(o), G = new Map(), pres = [], out = [];
  for (const x of M) { const n = x.nome.replace(/\(.*?\)/g, '').split(',')[0].trim(), k = pl(n); if (!G.has(k)) G.set(k, {n, l: []}); G.get(k).l.push(x); const al = (x.nome.match(/\((?:e|o|and|or) ([^)]+)\)/) || [])[1]; if (al) G.set(pl(al), {n: al, l: [x]}); }
  for (const {n, l} of [...G.values()].sort((a, b) => b.n.length - a.n.length)) {
    const pers = !/^(GS|.* · GS \d)/.test(l[0].ruolo) && /\d/.test(l[0].ruolo), una = !/\s/.test(n), R = new RegExp('(?:^|[^a-z0-9])(?:(\\d{1,2}|' + Object.keys(NUM).join('|') + ')\\s+(?:[a-z]+\\s+)?)?(' + rx(n) + ')(?![a-z])', 'g'); let m, q = 0, si = 0, dove = 1e9;
    while ((m = R.exec(t))) { const z = m.index + m[0].length, a = z - m[2].length; if (pres.some(([x, y]) => a < y && z > x)) continue; if (una && l[0].righe && pers && !m[1] && !/[A-ZÀ-Ù]/.test(o[a])) continue; pres.push([a, z]); si = 1; dove = Math.min(dove, a); const v = m[1] ? NUM[m[1]] || +m[1] : 0; if (v < 41) q = Math.max(q, v); }
    if (si) { const x = l.find(x => x.p >= inc.p) || l[l.length - 1]; if (!out.some(o => o.x === x)) out.push({x, q, dove}); }
  }
  return out.sort((a, b) => a.dove - b.dove);
};
