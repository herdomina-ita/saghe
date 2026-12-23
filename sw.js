const C = 'saghe-v25', CONDIVISI = 'saghe-condivisi', OCR = 'saghe-ocr2'; // OCR: motore pesante, si scarica solo quando serve e resta
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'schede.js', 'racconto.js', 'tavolo.js', 'nomi.js', 'spunti.js', 'anima.js', 'scontri.js', 'prefazione.js', 'condividi.js', 'assistente.js', 'mappe.js', 'porta.js', 'pronte.js', 'bestie/tav.json', 'bestie/35.json', 'bestie/5.json', 'bestie/55.json', 'ocr.js', 'sincro.js', 'd20.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'img/archivio.jpg',
  'lib/pdf.min.js', 'lib/fb15.js', 'lib/fb-5UXETBJD.js', 'lib/pdf.worker.min.js', 'lib/font/asc700.woff2', 'lib/font/as400.woff2', 'lib/font/as500.woff2', 'lib/font/as700.woff2',
  ...['FoxitDingbats.pfb', 'FoxitFixed.pfb', 'FoxitFixedBold.pfb', 'FoxitFixedBoldItalic.pfb', 'FoxitFixedItalic.pfb', 'FoxitSerif.pfb', 'FoxitSerifBold.pfb', 'FoxitSerifBoldItalic.pfb', 'FoxitSerifItalic.pfb', 'FoxitSymbol.pfb', 'LiberationSans-Bold.ttf', 'LiberationSans-BoldItalic.ttf', 'LiberationSans-Italic.ttf', 'LiberationSans-Regular.ttf'].map(f => 'lib/standard_fonts/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
// tocca solo le proprie copie: sullo stesso indirizzo vivono anche il Tavolo e le altre app
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('saghe-') && x !== C && x !== CONDIVISI && x !== OCR).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// se un'altra app dello stesso indirizzo ha svuotato le copie, le rimette
self.addEventListener('message', e => { if (e.data === 'riempi') e.waitUntil(caches.open(C).then(async c => { for (const f of SHELL) if (!await c.match(f)) await c.add(f).catch(() => {}); })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/condividi')) { e.respondWith(ricevi(e.request)); return; }
  if (e.request.method !== 'GET') return;
  const salva = r => { if (r.ok) { const cp = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, cp))); } return r; };
  const copia = () => caches.open(C).then(c => c.match(e.request, {ignoreSearch: true}));
  if (u.pathname.includes('/pronte/')) return; // pacchi grandi: una volta importati vivono nel diario, qui non serve una seconda copia
  if (u.pathname.includes('/ocr/')) { e.respondWith(caches.open(OCR).then(c => c.match(u.href).then(r => r || fetch(u.href).then(r => { if (r.ok) e.waitUntil(c.put(u.href, r.clone())); return r; })))); return; }
  if (u.pathname.includes('/lib/')) { e.respondWith(copia().then(r => r || fetch(e.request).then(salva))); return; }
  // chiede sempre a GitHub se c'è una versione nuova, senza fidarsi della memoria del browser
  e.respondWith(fetch(u.href, {cache: 'no-cache'}).then(salva).catch(() => copia().then(r => r || (e.request.mode === 'navigate' ? caches.open(C).then(c => c.match('index.html')) : Response.error()))));
});
async function ricevi(req) {
  const f = (await req.formData()).getAll('pdf').filter(x => x && x.size), c = await caches.open(CONDIVISI);
  let i = 0; for (const x of f) await c.put('condiviso-' + Date.now() + '-' + i++, new Response(x, {headers: {'x-nome': encodeURIComponent(x.name || 'documento.pdf')}}));
  return Response.redirect('./#/condivisi', 303);
}
