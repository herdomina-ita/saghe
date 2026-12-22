/* Chiedi all'avventura: trova nel PDF e nelle schede i brani che servono alla domanda e li fa leggere a Gemini (Firebase AI Logic).
   Il PDF intero non parte mai: solo una ventina di brani scelti qui. */

// codice del sito reCAPTCHA Enterprise per App Check (pubblico per natura: protegge l'accesso, non è una password)
export const RECAPTCHA = '6Le1RUsuAAAAAEJEnpdBEXzEcwGajc0LNmt8dgpT';
const MODELLI = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

const piatto = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").toLowerCase();
const VUOTE = new Set(('il lo la i gli le un uno una di a da in con su per tra fra e o ma se che chi cosa cos come dove quando quale quali quanto quanti perche non piu del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle mi ti si ci vi ne me te lui lei noi voi loro sono sei e ha hanno ho hai era erano essere avere fa fanno questo questa questi queste quello quella quelli quelle mio mia tuo tua suo sua nostro vostro tutto tutti tutte anche gia poi cioe c dimmi spiegami parlami descrivi raccontami dici sai puoi vorrei voglio sapere qualcosa ecc dell all nell sull dall cosi molto poco ogni altro altri altra ' +
  'the a an of to in on at by for with from and or but is are was were be been who what where when which why how this that these those it its his her their they them he she we you do does did tell me about').split(' '));
export const parole = s => (piatto(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !VUOTE.has(w));
const radice = w => w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2));

/* Indice delle pagine: per ogni pagina le radici delle parole. pagine: [{v, n, p, t}] (v = id del PDF, n = numero del libro, p = pagina, t = testo) */
export const indice = pagine => { const df = new Map(); const P = pagine.map(x => { const W = parole(x.t), C = new Map(); for (const w of W) { const r = radice(w); C.set(r, (C.get(r) || 0) + 1); } for (const r of C.keys()) df.set(r, (df.get(r) || 0) + 1); return {...x, C, l: W.length}; }); return {P, df, N: P.length}; };

// il pezzo della pagina dove le parole cercate stanno più vicine
const brano = (t, R, L = 1500) => {
  if (t.length <= L) return t.trim(); const f = piatto(t), pos = [];
  for (const r of R) { let i = f.indexOf(r); while (i >= 0 && pos.length < 400) { pos.push(i); i = f.indexOf(r, i + r.length); } }
  pos.sort((a, b) => a - b); let best = 0, bi = 0; for (let i = 0, j = 0; i < pos.length; i++) { while (pos[i] - pos[j] > L * .7) j++; if (i - j + 1 > best) { best = i - j + 1; bi = j; } }
  let a = Math.max(0, (pos[bi] || 0) - 250), b = Math.min(t.length, a + L); a = Math.max(0, b - L);
  const pa = t.lastIndexOf('. ', a + 120); if (pa > a - 200 && pa > 0) a = pa + 2;
  return (a ? '…' : '') + t.slice(a, b).trim() + (b < t.length ? '…' : '');
};

/* Sceglie cosa far leggere: schede che nominano le parole della domanda e le pagine più pertinenti. */
export const scegli = (I, schede, domanda, prima = '') => {
  const W = [...new Set([...parole(domanda), ...parole(prima).slice(0, 6)])], R = [...new Set(W.map(radice))];
  const S = [], viste = new Set();
  for (const [tipo, L] of Object.entries(schede)) for (const x of L || []) {
    const n = parole(x.nome).map(radice); if (!n.length) continue; const hit = n.filter(r => R.some(q => q.startsWith(r) || r.startsWith(q))).length;
    if (hit && hit >= Math.min(n.length, 2) - (n.length > 2 ? 1 : 0)) { const k = tipo + piatto(x.nome); if (!viste.has(k)) { viste.add(k); S.push({tipo, x, forza: hit / n.length + (x.imp ? .3 : 0)}); } }
  }
  S.sort((a, b) => b.forza - a.forza); const Sc = S.slice(0, 8);
  const extra = new Map(); for (const {x} of Sc) for (const c of [{p: x.p, v: x.v}, ...(x.comp || [])].slice(0, 4)) if (c.p) extra.set((c.v || '') + '|' + c.p, 1.5);
  const pun = I.P.map(pg => { let s = 0; for (const r of R) { let tf = 0; for (const [k, c] of pg.C) if (k.startsWith(r) || (r.length > 5 && r.startsWith(k) && k.length > 4)) tf += c; if (tf) s += Math.log(1 + I.N / ((I.df.get(r) || 1))) * (1 + Math.log(tf)); } s /= Math.sqrt(1 + pg.l / 600); s += (extra.get(pg.v + '|' + pg.p) || extra.get('|' + pg.p) || 0) * (s > 0 ? 1 : .6); return {pg, s}; }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  const B = []; let tot = 0; for (const {pg, s} of pun) { if (B.length >= 10 || tot > 15000 || s < pun[0].s * .18) break; const t = brano(pg.t, R); B.push({v: pg.v, n: pg.n, p: pg.p, t}); tot += t.length; }
  B.sort((a, b) => a.n - b.n || a.p - b.p);
  return {schede: Sc.map(z => z.x && {tipo: z.tipo, ...z.x}), brani: B, parole: W};
};

const TIPI = {personaggi: 'Personaggio', luoghi: 'Luogo', missioni: 'Missione', oggetti: 'Oggetto magico', tesori: 'Tesoro', scontri: 'Creatura'};
export const contesto = (titolo, pref, sc, libri) => {
  const molti = libri.length > 1, rif = (n, p) => molti ? `L${n} p. ${p}` : `p. ${p}`;
  return [`AVVENTURA: «${titolo}»` + (molti ? '\nLIBRI: ' + libri.map((t, i) => `L${i + 1} = «${t}»`).join('; ') : ''), pref ? 'DI COSA PARLA: ' + pref.slice(0, 700) : '',
    sc.schede.length ? 'SCHEDE DEL DIARIO:\n' + sc.schede.map(x => `- ${TIPI[x.tipo] || x.tipo}: ${x.nome}${x.ruolo ? ' — ' + x.ruolo : ''}${x.dove ? '; si trova: ' + x.dove : ''}${x.testo ? '; ' + String(x.testo).slice(0, 400) : ''}${x.p ? ` [${rif(x.n || 1, x.p)}]` : ''}`).join('\n') : '',
    sc.brani.length ? 'ESTRATTI DEL PDF:\n' + sc.brani.map(b => `[${rif(b.n, b.p)}]\n${b.t}`).join('\n\n') : 'ESTRATTI DEL PDF: nessun passo contiene queste parole.'].filter(Boolean).join('\n\n');
};
export const ISTRUZIONI = `Sei l'assistente del Master di un gioco di ruolo. Rispondi in italiano alle domande sull'avventura usando SOLO le schede e gli estratti che ricevi con ogni domanda.
- Vai dritto al punto: chi è o cos'è, cosa vuole, dove si trova o si incontra, con chi è legato, cosa succede. Usa elenchi brevi quando aiutano.
- Dopo ogni informazione indica la pagina tra parentesi quadre, esattamente come negli estratti: [p. 12] (oppure [L2 p. 12] se ci sono più libri).
- Se gli estratti non bastano, dillo con chiarezza e suggerisci quale parola cercare. Non inventare nomi, fatti o statistiche.
- È il Master che chiede: puoi rivelare segreti e colpi di scena.`;

/* testo della risposta → html sicuro, con le pagine cliccabili */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const html = (t, vol) => {
  const riga = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/\[((?:L\d+\s*)?p\.?\s*\d+(?:\s*[-–]\s*\d+)?(?:\s*[,;]\s*(?:L\d+\s*)?(?:p\.?\s*)?\d+(?:\s*[-–]\s*\d+)?)*)\]/g, (m, x) => { let L = 1; return x.split(/\s*[,;]\s*/).map(y => { const q = y.match(/(?:L(\d+)\s*)?(?:p\.?\s*)?(\d+)/); if (!q) return ''; if (q[1]) L = +q[1]; const v = vol(L); return v ? `<a class="pag" href="#/leggi/${v}/${q[2]}">p. ${q[2]}</a>` : `p. ${q[2]}`; }).join(' '); });
  const out = []; let lista = null;
  for (const r of String(t).split('\n')) { const s = r.trim(), li = s.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/), h = s.match(/^#{1,4}\s+(.*)$/);
    if (li) { const tipo = /^\d/.test(s) ? 'ol' : 'ul'; if (!lista || lista.t !== tipo) { if (lista) out.push(`</${lista.t}>`); lista = {t: tipo}; out.push(`<${tipo}>`); } out.push(`<li>${riga(li[1])}</li>`); continue; }
    if (lista) { out.push(`</${lista.t}>`); lista = null; } if (!s) continue; out.push(h ? `<h4>${riga(h[1])}</h4>` : `<p>${riga(s)}</p>`); }
  if (lista) out.push(`</${lista.t}>`); return out.join('');
};

/* ---- rete ---- */
let M = null, mi = 0;
const modello = async (app, i) => { const F = await import('./lib/ai14.js'); if (RECAPTCHA && !modello.ac) { modello.ac = F.initializeAppCheck(app, {provider: new F.ReCaptchaEnterpriseProvider(RECAPTCHA), isTokenAutoRefreshEnabled: true}); } const ai = F.getAI(app, {backend: new F.GoogleAIBackend()}); return F.getGenerativeModel(ai, {model: MODELLI[i], systemInstruction: ISTRUZIONI, generationConfig: {temperature: .3, maxOutputTokens: 1400}}); };
export const errore = e => { const m = String(e && (e.message + ' ' + (e.code || '') + ' ' + JSON.stringify(e.customErrorData || '')) || e);
  if (navigator.onLine === false || /failed to fetch|networkerror|load failed/i.test(m)) return 'Manca la rete: l\'assistente funziona solo in linea.';
  if (/api-not-enabled|has not been used|is disabled|SERVICE_DISABLED|firebasevertexai|AI Logic/i.test(m) && !/app.?check/i.test(m)) return 'L\'assistente non è ancora attivato: in Firebase manca «AI Logic».';
  if (/app.?check|attestation|recaptcha/i.test(m)) return 'Firebase chiede la verifica App Check: manca il codice reCAPTCHA nell\'app.';
  if (/429|quota|RESOURCE_EXHAUSTED|rate/i.test(m)) return 'Troppe domande in poco tempo: il limite gratuito di Google è finito. Riprova fra qualche minuto, o domani.';
  if (/SAFETY|blocked/i.test(m)) return 'Gemini non ha voluto rispondere a questa domanda. Prova a riformularla.';
  return 'L\'assistente non ha risposto. Riprova fra poco.'; };
/* storia: [{r:'user'|'model', t}], ultima domanda già con il contesto. Chiama scrivi(testo finora) mentre arriva. */
export const chiedi = async (app, storia, scrivi) => {
  for (;;) { try { M ||= await modello(app, mi); const r = await M.generateContentStream({contents: storia.map(x => ({role: x.r, parts: [{text: x.t}]}))}); let t = '';
      for await (const c of r.stream) { let x = ''; try { x = c.text(); } catch { /* pezzo senza testo */ } if (x) { t += x; scrivi(t); } }
      if (!t) { const f = await r.response; t = f.text(); scrivi(t); } return t;
    } catch (e) { if (mi < MODELLI.length - 1 && /not.?found|404|is not supported|unknown model|no longer available/i.test(String(e && e.message))) { mi++; M = null; continue; } throw e; } }
};
