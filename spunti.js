/* «Come reagiscono gli eroi?»: spunti pronti, costruiti con i personaggi, i luoghi e le missioni dell'avventura.
   Non è un'intelligenza artificiale: riconosce il tipo di situazione dalle parole e riempie idee da Master. */
const pl = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
const CASI = [
  ['uccidono', 'Hanno eliminato qualcuno che serviva', /\b(uccid|uccis|ammazz|assassin|fatto fuori|mort[oa]|decapit|giustizi)\w*/],
  ['rifiutano', 'Non vogliono saperne della missione', /\b(rifiut|ignor|non vogliono|non gli interess|non accett|lasciano perdere|se ne fregano|abbandon|rinunci|non ci vanno|annoi)\w*/],
  ['nemico', 'Vogliono trattare col nemico', /\b(allean|allear|si allea|patto|passano dalla parte|tradisc|tradir|unirsi a|si uniscono|accordo con|trattano con|trattare con|negozi)\w*/],
  ['bloccati', 'Sono fermi: non trovano la strada', /\b(bloccat|non capisc|non trovano|non sanno|persi|fermi|non hanno capito|indizi|confus|impantan)\w*/],
  ['divisi', 'Il gruppo si è diviso', /\b(si divid|si separ|divisi|separati|da solo|da sola|per conto suo|litigan|litigat)\w*/],
  ['prigione', 'Sono nei guai con la legge', /\b(arrest|prigion|cattur|guardie|galera|processo|ricercat|imprigion)\w*/],
  ['rubano', 'Pensano al bottino', /\b(rub|furto|derub|borsegg|scassin|saccheggi|rapin|tesoro|soldi)\w*/],
  ['attaccano', 'Passano subito alle armi', /\b(attacc|assalt|combatt|aggred|picchia|minacci|incendi|bruci|distrugg)\w*/],
  ['vanno', 'Se ne vanno da un\'altra parte', /\b(vanno|partono|si allontan|scappan|fuggon|tornano|viaggi|altrove|un'altra|direzione|lascian|escono|salpano)\w*/],
  ['diffidano', 'Non si fidano di nessuno', /\b(sospett|diffid|non si fid|non credono|interrog|spian|pedinan)\w*/],
  ['riposano', 'Se la prendono comoda', /\b(ripos|dorm|locanda|bevono|shopping|compr|perdono tempo|festeggi|tavern|giocano)\w*/],
  ['corrono', 'Hanno saltato un pezzo', /\b(saltat|saltano|subito al|direttamente|gia scopert|hanno capito tutto|troppo presto|anticip)\w*/]
];
// {p} un personaggio del capitolo, {q} un altro, {l} un luogo, {c} il capitolo, {m} una missione secondaria, {o} un oggetto, {x} chi hanno nominato loro
const TORNA = {
  uccidono: ['Addosso a {x} trovano una lettera non spedita, indirizzata a {p}: dice la metà di quello che dovevano sapere. L\'altra metà ce l\'ha {p}.', '{p} arriva cercando {x} e trova gli eroi. Non grida: vuole sapere perché, e per capire deve raccontare che cosa {x} stava per fare.', 'Qualcun altro sapeva le stesse cose di {x}: {p}. Ora però ha paura degli eroi, e parlerà solo dopo un gesto di buona fede.', 'Il nemico crede che gli eroi lavorino per lui e manda un messaggero a ringraziarli. Il messaggero si lascia sfuggire dove andare.'],
  rifiutano: ['Il problema viene da loro: mentre fanno altro, le conseguenze di «{c}» colpiscono proprio il posto in cui si trovano.', '{p} non insiste e parte da solo. Il giorno dopo torna soltanto la sua borsa.', 'Qualcuno accetta al posto loro: un gruppo rivale, rumoroso e incapace. Se gli eroi non intervengono, farà peggiorare tutto.', 'Cambia la paga, non la missione: {p} offre quello che uno degli eroi desidera davvero, un nome, una risposta, un favore.'],
  nemico: ['Lasciali trattare. Il nemico accetta, ma come prova di lealtà chiede una cosa che passa da «{c}»: ci arrivano lo stesso, dall\'altra parte.', 'Durante l\'incontro vedono {p} prigioniero, o peggio, già al servizio del nemico. Ora sanno che cosa succede a chi firma patti.', 'Il patto regge finché serve: una clausola li obbliga a tradire {p}. Decidere è la scena.'],
  bloccati: ['L\'indizio si muove: {p} arriva con la stessa informazione, ma la racconta male, e tocca a loro unire i pezzi.', 'Dai un indizio sicuro, senza tiro di dado. Il dado decide solo quanto costa: tempo, denaro o rumore.', 'Il nemico fa la prossima mossa e lascia una traccia fresca che porta a {l}.', 'Fai riassumere la storia a un personaggio: {p} chiede agli eroi di spiegargli che cosa sanno. Parlandone, di solito ci arrivano.'],
  divisi: ['I due gruppi trovano ognuno mezzo indizio: serve l\'altra metà per capire dove andare. Cambia scena ogni cinque minuti, sempre sul più bello.', '{p} trova quelli rimasti soli e consegna un messaggio urgente: c\'è un\'ora per riunirsi a {l}.', 'Chi si è allontanato vede il nemico preparare qualcosa contro gli altri. Può solo correre ad avvisarli.'],
  prigione: ['Nella cella accanto c\'è {p}, o qualcuno che lo conosce bene. Sa come uscire, e ha bisogno di loro per «{c}».', 'Chi comanda offre la grazia in cambio di un lavoro sporco, che guarda caso è «{c}».', 'Il nemico paga la cauzione. È una trappola, ma li porta dritti nel posto giusto.'],
  rubano: ['In mezzo al bottino c\'è un oggetto che scotta: {o}. Il proprietario legittimo è legato a «{c}» e verrà a riprenderselo.', 'Il ricettatore sbianca: ha già visto quel simbolo, al collo di {p}. Non compra, ma parla.', 'Il tesoro grosso è un altro: una mappa strappata lo indica proprio a {l}.'],
  attaccano: ['Il nemico battuto non era il nemico vero: prima di cadere nomina {p}, oppure «{c}».', 'Lo scontro attira gente. {p} li nasconde per un pelo, e adesso gli devono un favore.', 'Chi scappa lascia una pista fin troppo chiara verso {l}. Se la seguono, sono di nuovo in strada.'],
  vanno: ['Non fermarli: sposta la storia. Anche dove vanno adesso trovano {p}, per un motivo suo, con la stessa notizia.', 'Per strada incrociano chi scappa da {l}: un carro, tre famiglie, una storia che riguarda «{c}».', 'La strada è chiusa: un ponte caduto, una frana, dogane. La deviazione passa vicino a {l}.', 'Arriva una lettera che li cercava da giorni. La firma è di {p}, la calligrafia no.'],
  diffidano: ['Dai loro ragione a metà: {p} nasconde davvero qualcosa, ma per proteggerli. Scoprirlo li riporta su «{c}».', 'Lasciali indagare: ogni pista falsa contiene un dettaglio vero, e tutti i dettagli veri portano a {l}.', '{p} consegna spontaneamente una prova contro sé stesso. Chi mente non lo farebbe.'],
  riposano: ['Il tempo passa anche per gli altri: al mattino {p} non c\'è più, e la stanza è in disordine.', 'Al tavolo accanto qualcuno racconta «{c}» come se fosse già successo, e gli eroi ne escono malissimo.', 'L\'oste presenta il conto, salato. Ma conosce {p}, e {p} ha un lavoro che paga bene.'],
  corrono: ['Bravi loro: premiali, e fai pagare il pezzo saltato. {p}, che avrebbero dovuto incontrare, ora è dalla parte sbagliata.', 'Arrivano prima del nemico. La scena è a metà: possono preparare loro la trappola.', 'Manca una chiave: un nome, un oggetto, una parola. Ce l\'ha {p}, rimasto indietro.'],
  altro: ['{p} ha visto tutto e vuole dire la sua: li appoggia, ma in cambio chiede aiuto con «{c}».', 'Quello che hanno fatto arriva all\'orecchio di chi non doveva. La risposta parte da {l}.', 'Fai succedere qualcosa a {l}: fumo all\'orizzonte, una campana, gente che corre. Non devono andarci, ma lo vorranno.', 'Una conseguenza piccola e immediata: un bambino li imita, un mercante alza i prezzi, {p} cambia tono. Poi la domanda: «E adesso?»']
};
const GIRA = ['{m}È una missione già pronta: la ricompensa, o chi li ringrazia, può nominare {p} e riportarli su «{c}».', 'Un vecchio debito: qualcuno del passato di un eroe è a {l}. Risolta la faccenda, consegna un oggetto che appartiene a {p}.', 'Un posto non segnato: rovine, una barca arenata, una casa vuota. Dentro, {o} e un diario fermo al giorno prima di «{c}».', 'Una gara, una festa, un funerale: una serata leggera in cui {p} è fra gli invitati e finisce per dire troppo.', 'Un mostro solitario che scappa, non che caccia. Seguendo al contrario le sue tracce si arriva a {l}.', 'Qualcuno si spaccia per gli eroi e sta rovinando la loro fama. Il falso gruppo è pagato da chi sta dietro a «{c}».', 'Una richiesta innocua: portare un pacco a {q}. Chi lo consegna si ritrova in mezzo alla storia.'];
const pesca = (l, n) => { const c = [...l], o = []; while (c.length && o.length < n) o.push(c.splice(Math.floor(Math.random() * c.length), 1)[0]); return o; };

export const spunti = (testo, {capitolo, persone, luoghi, missioni, oggetti}) => {
  const k = ' ' + pl(testo) + ' ', caso = CASI.filter(c => c[2].test(k)).slice(0, 2), ha = n => { const w = pl(n).split(/[^a-z]+/).filter(x => x.length > 3); return w.length && (k.includes(' ' + pl(n)) || w.some(x => new RegExp('[^a-z]' + x + '[^a-z]').test(k) && !/^(della|dello|delle|degli|torre|citta|villaggio|locanda|capitano|padre|madre|maestro|castello|foresta)$/.test(x))); };
  const citati = persone.filter(p => ha(p.nome)), posti = luoghi.filter(l => ha(l.nome)), morti = caso.some(c => c[0] === 'uccidono');
  const qui = p => p.comp && p.comp.some(c => c.t.includes(capitolo.nome) || capitolo.nome.includes(c.t)), liberi = persone.filter(p => !(morti && citati.includes(p))), vicini = liberi.filter(qui), imp = liberi.filter(p => p.imp);
  const gente = () => { const l = vicini.length > 1 ? vicini : imp.length > 1 ? imp : liberi; const [a, b] = pesca(l, 2); return [a ? a.nome : 'un vecchio conoscente', b ? b.nome : 'una persona fidata']; };
  const lq = luoghi.filter(l => l.imp && !posti.includes(l) && pl(capitolo.testo || '').includes(pl(l.nome))), ll = () => { const l = pesca(lq.length ? lq : luoghi.filter(x => x.imp && !posti.includes(x)), 1)[0] || luoghi[0]; return l ? '«' + l.nome + '»' : 'il prossimo villaggio'; };
  const riempi = t => { const [p, q] = gente(), m = pesca(missioni.filter(m => !m.fatto && !m.imp), 1)[0], o = pesca(oggetti.filter(o => !o.fatto), 1)[0]; return {t: t.replace(/\{m\}/g, m ? `Proponi «${m.nome}»${m.dove ? ' (' + m.dove + ')' : ''}. ` : 'Proponi un piccolo incarico del posto. ').replace(/\{o\}/g, o ? '«' + o.nome + '»' : 'un oggetto inciso').replace(/\{x\}/g, citati[0] ? citati[0].nome : 'la vittima').replace(/\{p\}/g, p).replace(/\{q\}/g, q).replace(/\{l\}/g, ll()).replace(/\{c\}/g, capitolo.nome).replace(/(^|[.!?] )([a-zà-ù])/g, (x, a, b) => a + b.toUpperCase()), m: /\{m\}/.test(t) ? m : null}; };
  const T = caso.length ? caso.flatMap(c => TORNA[c[0]]) : TORNA.altro;
  return {casi: caso.map(c => c[1]), citati: [...citati, ...posti].map(x => x.nome), torna: pesca(T, 3).map(riempi), gira: pesca(GIRA, 2).map(riempi)};
};

/* la stessa situazione, raccontata per bene a Claude */
export const domanda = (testo, titolo, edizione, {capitolo, dopo, persone, missioni}) => {
  const r = (t, n) => (t || '').length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t || '', qui = persone.filter(p => p.comp && p.comp.some(c => c.t.includes(capitolo.nome))), k = pl(testo), cit = persone.filter(p => pl(p.nome).split(/[^a-z]+/).some(w => w.length > 3 && k.includes(w))), G = [...new Set([...cit, ...qui.filter(p => p.imp), ...persone.filter(p => p.imp)])].slice(0, 8);
  return `Sono il Master di «${titolo}»${edizione ? ' (' + edizione + ')' : ''}. Siamo in sessione e i giocatori hanno fatto qualcosa che non avevo previsto.

Dove siamo: ${capitolo.nome}. ${r(capitolo.testo, 500)}${dopo ? `\nDove la storia deve arrivare dopo: ${dopo.nome}. ${r(dopo.testo, 250)}` : ''}

Personaggi utili:
${G.map(p => `- ${p.nome}${p.ruolo ? ' (' + r(p.ruolo, 70) + ')' : ''}: ${r(p.testo, 230)}`).join('\n')}${missioni.length ? `\n\nMissioni secondarie ancora libere: ${missioni.filter(m => !m.imp && !m.fatto).slice(0, 5).map(m => m.nome).join('; ')}.` : ''}

Che cosa hanno fatto gli eroi: ${testo}

Dammi 3 modi per riportarli sulla storia principale senza forzarli e 2 deviazioni divertenti che poi ci tornano. Per ognuno: la scena in due o tre frasi, una battuta di un personaggio e come si ricollega. Rispetta segreti e motivazioni dei personaggi. Rispondi in italiano, breve: sto giocando adesso.`;
};
