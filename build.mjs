// Framework'süz statik site üretici: content/*.md + site/ -> dist/
// Kullanım: node build.mjs           (derle)
//           node build.mjs --serve   (derle + http://localhost:4321 + değişince yeniden derle)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import markedKatex from 'marked-katex-extension';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const SITE_URL = 'https://kaanilker.github.io';
// Proje sitesi: https://kaanilker.github.io/kaanilker.r/  (kökte yayın için SITE_BASE= boş ver)
const BASE = (process.env.SITE_BASE ?? '/kaanilker.r').replace(/\/$/, '');
const SITE = { name: 'Kaan İlker Nacar', github: 'https://github.com/kaanilker', instagram: 'https://www.instagram.com/kaanilker.r', linkedin: 'https://www.linkedin.com/in/kaanilker', email: 'kaanilkernacar2010@gmail.com' };
const LANGS = ['tr', 'en'];
const NAV = [['home', '', 'blue'], ['about', 'about/', 'coral'], ['research', 'research/', 'violet'], ['projects', 'projects/', 'green'], ['achievements', 'achievements/', 'yellow'], ['writing', 'writing/', 'pink'], ['contact', 'contact/', 'cyan']];
const HUES = ['blue', 'coral', 'violet', 'green', 'yellow', 'pink', 'cyan'];

const T = {
  tr: {
    nav: { home: 'Ana sayfa', about: 'Hakkımda', research: 'Araştırma', projects: 'Projeler', achievements: 'Başarılar', writing: 'Yazılar', contact: 'İletişim' },
    skip: 'İçeriğe geç', theme: 'Temayı değiştir', menu: 'Menü', langName: 'English', placeholder: 'örnek içerik',
    status: { ongoing: 'devam ediyor', done: 'tamamlandı', idea: 'fikir' },
    types: { olympiad: 'Olimpiyatlar', competition: 'Yarışmalar', event: 'Katıldığım etkinlikler' },
    latest: 'Son yazılar', projectsLede: 'Yapay zekâdan uzay hava durumuna, erişilebilirlikten kutup risklerine kadar tek başıma ve takımla geliştirdiğim projeler.', achievementsLede: 'Olimpiyat ve yarışma dereceleri, katıldığım etkinlikler.', writingLede: 'Öğrendiklerimi anlatmaya çalıştığım yazılar: matematik, fizik ve yazılım.', researchLede: 'Teorik yapay zekâ, bilgi teorisi ve ağlar üzerine araştırmalarım ve yayımlarım.', myResearch: 'Araştırmalarım', myPubs: 'Yayımlarım', book: 'Kitap', source: 'Yayın sayfası', groups: { individual: 'Bireysel projeler', team: 'Takım projeleri' }, latestWork: 'Son çalışmam', pdf: 'PDF', site: 'Siteyi aç', viewPdf: 'Raporu sayfada göster', viewSite: 'Siteyi sayfada göster', embedNote: 'Site gömmeye izin vermiyorsa yukarıdaki “Siteyi aç” bağlantısını kullan.', allWriting: 'Tüm yazılar', noWriting: 'Henüz yazı yok. content/writing klasörüne bir .md dosyası ekle.', noItems: 'Henüz kayıt yok.',
    otherLang: 'Diğer dilde yazılar', readMin: 'dk okuma', tag: 'Etiket', allTags: 'Tümü', back: 'Tüm yazılar',
 notFound: 'Sayfa bulunamadı', notFoundText: 'Aradığın sayfa yok ya da taşınmış.',
    tileCount: { research: (n) => `${n} çalışma`, projects: (n) => `${n} proje`, achievements: (n) => `${n} kayıt`, writing: (n) => `${n} yazı` },
  },
  en: {
    nav: { home: 'Home', about: 'About', research: 'Research', projects: 'Projects', achievements: 'Achievements', writing: 'Writing', contact: 'Contact' },
    skip: 'Skip to content', theme: 'Toggle theme', menu: 'Menu', langName: 'Türkçe', placeholder: 'sample content',
    status: { ongoing: 'ongoing', done: 'done', idea: 'idea' },
    types: { olympiad: 'Olympiads', competition: 'Competitions', event: 'Events I attended' },
    latest: 'Latest writing', projectsLede: 'Projects I built alone and with a team, from artificial intelligence to space weather, accessibility and polar risk.', achievementsLede: 'Olympiad and competition results, and events I attended.', writingLede: 'Posts where I try to explain what I learn: mathematics, physics and software.', researchLede: 'My research and publications on theoretical AI, information theory and networks.', myResearch: 'My research', myPubs: 'My publications', book: 'Book', source: 'Publisher page', groups: { individual: 'Individual projects', team: 'Team projects' }, latestWork: 'Latest work', pdf: 'PDF', site: 'Open site', viewPdf: 'Show report on this page', viewSite: 'Show site on this page', embedNote: 'If the site refuses to be embedded, use the “Open site” link above.', allWriting: 'All writing', noWriting: 'No posts yet. Add a .md file to content/writing.', noItems: 'No entries yet.',
    otherLang: 'Posts in the other language', readMin: 'min read', tag: 'Tag', allTags: 'All', back: 'All writing',
 notFound: 'Page not found', notFoundText: 'This page does not exist or has moved.',
    tileCount: { research: (n) => `${n} studies`, projects: (n) => `${n} projects`, achievements: (n) => `${n} entries`, writing: (n) => `${n} posts` },
  },
};

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (lang, tr, en) => (lang === 'en' ? en ?? tr : tr ?? en) ?? '';
const url = (lang, rest = '') => `/${lang}/${rest}`;
const fmtDate = (d, lang) => d.toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

// ---- içerik okuma --------------------------------------------------------
function parseValue(raw, file, key) {
  const v = raw.trim();
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + 'T00:00:00Z');
  if (v.startsWith('"')) { try { return JSON.parse(v); } catch { throw new Error(`${file}: '${key}' tırnaklı metni geçersiz`); } }
  if (v.startsWith('[')) {
    if (!v.endsWith(']')) throw new Error(`${file}: '${key}' listesi ']' ile bitmeli`);
    const inner = v.slice(1, -1);
    return [...inner.matchAll(/\s*("(?:[^"\\]|\\.)*"|[^,]+)\s*(?:,|$)/g)].map((m) => m[1].trim()).filter(Boolean).map((x) => (x.startsWith('"') ? JSON.parse(x) : x));
  }
  return v;
}
function parseMd(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: dosya '---' ile başlayan front matter içermeli`);
  const data = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 0) throw new Error(`${file}: geçersiz satır: ${line}`);
    const key = line.slice(0, i).trim();
    data[key] = parseValue(line.slice(i + 1).replace(/\s+#.*$/, (c) => (/"/.test(line.slice(i + 1)) ? c : '')), file, key);
  }
  return { data, body: m[2] };
}
function check(file, d, schema) {
  for (const [k, kind] of Object.entries(schema)) {
    const req = !kind.endsWith('?');
    const ty = kind.replace('?', '');
    const v = d[k];
    if (v === undefined) { if (req) throw new Error(`${file}: zorunlu '${k}' alanı eksik`); continue; }
    const ok = ty === 'string' ? typeof v === 'string' : ty === 'number' ? typeof v === 'number' : ty === 'boolean' ? typeof v === 'boolean' : ty === 'date' ? v instanceof Date && !isNaN(v) : ty === 'list' ? Array.isArray(v) : ty.startsWith('enum:') ? ty.slice(5).split('|').includes(v) : true;
    if (!ok) throw new Error(`${file}: '${k}' alanı geçersiz (${ty} bekleniyor): ${v}`);
  }
}
function load(name, schema) {
  const dir = path.join(ROOT, 'content', name);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => {
    const file = path.join(dir, f);
    const { data, body } = parseMd(file);
    check(path.relative(ROOT, file), data, schema);
    return { id: f.replace(/\.md$/, ''), data, body };
  });
}
const bilingual = { title: 'string', titleEn: 'string?', summary: 'string?', summaryEn: 'string?', link: 'string?', placeholder: 'boolean?' };
const readMin = (b) => Math.max(1, Math.round(b.split(/\s+/).filter(Boolean).length / 200));

// ---- şablonlar -------------------------------------------------------------
function layout({ lang, title, desc = '', page, hue, altPath, body, wide = true }) {
  const L = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  const nav = NAV.map(([k, p, h]) => {
    const cur = page === p || (p && page.startsWith(p));
    return `<a class="h-${h}" href="${url(lang, p)}"${cur ? ' aria-current="page"' : ''}>${esc(L.nav[k])}</a>`;
  }).join('');
  const full = page === '' ? SITE.name : `${title} · ${SITE.name}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600;6..72,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
${page.startsWith('writing/') && page !== 'writing/' ? '<link rel="stylesheet" href="/katex/katex.min.css">' : ''}
<script>(function(){var s=localStorage.getItem('theme');var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light';})();</script>
</head>
<body class="h-${hue}">
<a class="skip" href="#main">${esc(L.skip)}</a>
<header class="site-header"><div class="wrap bar">
<a class="brand" href="${url(lang)}"><span class="logo h-blue" aria-hidden="true">K</span>${esc(SITE.name)}</a>
<nav class="nav" id="nav" aria-label="${lang === 'tr' ? 'Ana gezinme' : 'Main'}">${nav}</nav>
<div class="tools">
<a class="btn" href="${url(other, altPath ?? page)}" hreflang="${other}" lang="${other}">${esc(L.langName)}</a>
<button class="btn" id="theme" type="button" aria-label="${esc(L.theme)}">◐</button>
<button class="btn menu-btn" id="menu" type="button" aria-expanded="false" aria-controls="nav">${esc(L.menu)}</button>
</div></div></header>
<main id="main">${body}</main>
<script type="module" src="/js/app.js"></script>
${page === '' ? '<script type="module" src="/js/figure.js"></script>' : ''}
</body></html>`;
}
const band = (title, lede = '') => `<div class="band"><div class="wrap"><h1>${esc(title)}</h1>${lede ? `<p class="lede">${esc(lede)}</p>` : ''}</div></div>`;
const wrap = (inner, cls = 'pad') => `<div class="wrap ${cls}">${inner}</div>`;

// ---- derleme ---------------------------------------------------------------
function build() {
  const t0 = Date.now();
  // Önce geçici klasöre derle, bitince dist ile değiştir: sunucu yarım dist görmez, eşzamanlı derlemeler çakışmaz.
  const OUT = `${DIST}.tmp-${process.pid}`;
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.cpSync(path.join(ROOT, 'site'), OUT, { recursive: true });
  const katexDist = path.join(ROOT, 'node_modules/katex/dist');
  fs.mkdirSync(path.join(OUT, 'katex'), { recursive: true });
  fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(OUT, 'katex/katex.min.css'));
  fs.cpSync(path.join(katexDist, 'fonts'), path.join(OUT, 'katex/fonts'), { recursive: true });

  const marked = new Marked();
  marked.use(markedKatex({ throwOnError: false }));

  const posts = load('writing', { title: 'string', date: 'date', lang: 'enum:tr|en?', tags: 'list?', summary: 'string?', draft: 'boolean?' })
    .filter((p) => !p.data.draft).map((p) => ({ ...p, data: { lang: 'tr', tags: [], ...p.data } }))
    .sort((a, b) => b.data.date - a.data.date);
  const research = load('research', { ...bilingual, year: 'number', date: 'date?', status: 'enum:ongoing|done|idea?', venue: 'string?', venueEn: 'string?', pdf: 'string?', embed: 'string?', repo: 'string?', latest: 'boolean?', emoji: 'string?' }).sort((a, b) => (b.data.date ?? new Date(Date.UTC(b.data.year, 0))) - (a.data.date ?? new Date(Date.UTC(a.data.year, 0))));
  const pubs = fs.existsSync(path.join(ROOT, 'content/publications')) ? load('publications', { ...bilingual, year: 'number', date: 'date?', venue: 'string?', venueEn: 'string?', pdf: 'string?', emoji: 'string?' }).sort((a, b) => (b.data.date ?? 0) - (a.data.date ?? 0)) : [];
  const latestWork = research.find((r) => r.data.latest);
  const monthYear = (d, lang) => d.toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { year: 'numeric', month: 'long', timeZone: 'UTC' });
  const researchMeta = (lang, d) => [d.date ? monthYear(d.date, lang) : d.year, pick(lang, d.venue, d.venueEn)].filter(Boolean).join(' · ');
  const researchLinks = (L, d) => `${d.pdf ? `<a class="btn" href="${esc(d.pdf)}" target="_blank" rel="noopener">${esc(L.pdf)}</a>` : ''}${d.embed ? `<a class="btn" href="${esc(d.embed)}" target="_blank" rel="noopener">${esc(L.site)}</a>` : ''}${d.repo ? `<a class="btn" href="${esc(d.repo)}" target="_blank" rel="noopener">GitHub</a>` : ''}`;
  const researchEmbeds = (L, d) => `${d.pdf ? `<details class="embed"><summary>${esc(L.viewPdf)}</summary><iframe src="${esc(d.pdf)}" title="PDF" loading="lazy"></iframe></details>` : ''}${d.embed ? `<details class="embed"><summary>${esc(L.viewSite)}</summary><iframe src="${esc(d.embed)}" title="${esc(d.embed)}" loading="lazy"></iframe><p class="meta">${esc(L.embedNote)}</p></details>` : ''}`;
  const projects = load('projects', { ...bilingual, year: 'number?', order: 'number?', stack: 'list?', group: 'enum:individual|team', emoji: 'string?', pdf: 'string?', embed: 'string?', repo: 'string?' }).sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99) || a.data.title.localeCompare(b.data.title));
  const achievements = load('achievements', { ...bilingual, type: 'enum:olympiad|competition|event', year: 'number?', emoji: 'string?', result: 'string?', resultEn: 'string?' }).sort((a, b) => (b.data.year ?? 0) - (a.data.year ?? 0));

  const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, f.endsWith('.html') ? html.replace(/(\s(?:href|src)=")\/(?!\/)/g, `$1${BASE}/`) : html); };
  const ph = (L, d) => (d.placeholder ? `<span class="badge">${esc(L.placeholder)}</span>` : '');
  const titleLink = (lang, d) => { const tt = esc(pick(lang, d.title, d.titleEn)); return d.link ? `<a class="title" href="${esc(d.link)}">${tt}</a>` : tt; };
  const tagChips = (tags) => tags.map((g) => `<span class="tag h-${HUES[[...g].reduce((s, c) => s + c.charCodeAt(0), 0) % HUES.length]}">${esc(g)}</span>`).join('');

  // ana sayfa metni
  const HOME = {
    tr: { lede: 'Evreni ve evrenin dili olan matematiği bilim yoluyla anlamaya çalışıyorum.', body: 'Evrenin kendisini ve onun çalışma prensiplerini, yeri geldiğinde teorik, yeri geldiğinde pratik ve yazılımla simüle ederek anlamaya, keşfetmeye ve öğrenmeye çalışıyorum; bir yandan da bildiklerimi öğretmeye çalışıyorum. Temel gayem bilim yapmak.', projects: 'Projeleri gör', about: 'Hakkımda', cap: 'Sağdaki ağ tarayıcında gerçekten eğitiliyor: ileri yayılım, geri yayılım, ağırlık güncellemesi. Görünen örneğe ek olarak arka planda hızlandırılmış adımlar atılır.', reset: 'Yeniden başlat', data: 'XOR → daire', aria: 'Küçük bir sinir ağının canlı eğitimi' },
    en: { lede: 'I try to understand the universe and mathematics, its language, through science.', body: 'I try to understand the universe itself and the principles by which it works, sometimes theoretically, sometimes practically and by simulating it in software, while exploring and learning, and teaching what I know along the way. My main aim is to do science.', projects: 'See projects', about: 'About me', cap: 'The network on the right is really training in your browser: forward pass, backward pass, weight update. Besides the visible sample, extra fast steps run in the background.', reset: 'Restart', data: 'XOR → circle', aria: 'Live training of a small neural network' },
  };
  const ABOUT = {
    tr: { focus: { title: 'Şu an odağımda', text: 'Güncel olarak teorik yapay zekâ ve bilgi teorisi gibi konularda uzmanlaşmaya çalışıyorum.' }, title: 'Hakkımda', lede: 'Bilim yapmayı ve öğrenmeyi seviyorum.', p: ['16 yaşında, 11. sınıfa giden birisiyim. Küçüklüğümden beri olan merakım ve bir şeyleri keşfetme isteğimle matematik, fizik ve yazılım başta olmak üzere çeşitli dallarda bireysel veya ekip olarak çalışmalar yapıyorum. Bunları yaparken bir yandan öğrendiğim şeyleri başkalarına öğretmeye çalışıyorum.', 'Doğruyu bulmanın, onun ötesinde doğruyu anlamanın ve bunu yaparken bilimin yöntemini kullanmanın çok önemli olduğuna inanıyorum.'], interests: 'İlgi alanlarım', groups: [{ title: 'Matematik', hue: 'violet', items: ['Graf teorisi', 'Sayı teorisi', 'Kalkülüs (analiz)', 'Bilgi teorisi'] }, { title: 'Fizik', hue: 'coral', items: ['Klasik mekanik', 'Kuantum mekaniği', 'Genel görelilik'] }, { title: 'Yazılım ve yapay zekâ', hue: 'green', items: ['Teorik derin öğrenme', 'Doğal dil işleme', 'C', 'Python', 'Web geliştiriciliği'] }], edu: 'Akademik geçmiş', school: [{ period: '2017 – günümüz', name: 'Şahinbey Belediyesi Bilim ve Sanat Merkezi' }, { period: '2025 – günümüz', name: 'Vehbi Dinçerler Fen Lisesi' }] },
    en: { focus: { title: 'Current focus', text: 'Right now I am trying to specialize in topics such as theoretical artificial intelligence and information theory.' }, title: 'About', lede: 'I love doing science and learning.', p: ['I am 16 and in 11th grade. Driven by a curiosity I have had since childhood and a wish to discover things, I work, alone or in teams, in several fields, mainly mathematics, physics and software. Along the way I try to teach what I learn to others.', 'I believe it matters to find what is true, and beyond that to understand why it is true, using the method of science while doing so.'], interests: 'Interests', groups: [{ title: 'Mathematics', hue: 'violet', items: ['Graph theory', 'Number theory', 'Calculus (analysis)', 'Information theory'] }, { title: 'Physics', hue: 'coral', items: ['Classical mechanics', 'Quantum mechanics', 'General relativity'] }, { title: 'Software and AI', hue: 'green', items: ['Theoretical deep learning', 'Natural language processing', 'C', 'Python', 'Web development'] }], edu: 'Academic background', school: [{ period: '2017 – present', name: 'Şahinbey Municipality Science and Art Center' }, { period: '2025 – present', name: 'Vehbi Dinçerler Science High School' }] },
  };

  for (const lang of LANGS) {
    const L = T[lang], H = HOME[lang], A = ABOUT[lang];
    const mine = posts.filter((p) => p.data.lang === lang);
    const others = posts.filter((p) => p.data.lang !== lang);

    const postRows = (list, withLang) => list.map((p) => `<li class="row"><div><time datetime="${p.data.date.toISOString()}">${fmtDate(p.data.date, lang)}</time><div class="meta">${readMin(p.body)} ${esc(L.readMin)}</div></div><div class="card h-pink"><h3><a class="title" href="${url(p.data.lang, `writing/${p.id}/`)}"${withLang ? ` hreflang="${p.data.lang}"` : ''}>${esc(p.data.title)}</a></h3>${p.data.summary ? `<p>${esc(p.data.summary)}</p>` : ''}${p.data.tags.length ? `<div class="stack">${tagChips(p.data.tags)}</div>` : ''}</div></li>`).join('');

    // Ana sayfa
    const tiles = [['research', 'violet', research.length], ['projects', 'green', projects.length], ['achievements', 'yellow', achievements.length], ['writing', 'pink', mine.length]]
      .map(([k, h, n]) => `<li><a class="tile h-${h}" href="${url(lang, k + '/')}"><strong>${esc(L.nav[k])}</strong><span>${esc(L.tileCount[k](n))}</span></a></li>`).join('');
    const topWrite = mine.slice(0, 3);
    write(`${lang}/index.html`, layout({
      lang, title: SITE.name, desc: H.lede, page: '', hue: 'blue',
      body: `<div class="wrap">
<section class="hero"><div>
<h1><span>${esc(SITE.name)}</span></h1>
<p class="lede">${esc(H.lede)}</p><p>${esc(H.body)}</p>
<div class="links"><a class="btn solid h-blue" href="${url(lang, 'projects/')}">${esc(H.projects)}</a><a class="btn h-coral" href="${url(lang, 'about/')}">${esc(H.about)}</a><a class="btn h-violet" href="${SITE.github}" rel="me">GitHub</a></div>
</div>
<figure class="card nn h-blue" data-nn><canvas role="img" aria-label="${esc(H.aria)}"></canvas>
<figcaption><span>${esc(H.cap)}</span><span class="stats" data-stats></span><span class="ctl"><button class="btn" type="button" data-reset>${esc(H.reset)}</button><button class="btn" type="button" data-data>${esc(H.data)}</button></span></figcaption></figure>
</section>
<ul class="tiles">${tiles}</ul>
${latestWork ? `<section class="section h-violet"><h2>${esc(L.latestWork)}</h2><div class="card"><h3>${latestWork.data.emoji ? `<span aria-hidden="true">${esc(latestWork.data.emoji)}</span> ` : ''}${esc(pick(lang, latestWork.data.title, latestWork.data.titleEn))}</h3><p class="meta">${esc(researchMeta(lang, latestWork.data))}</p><p>${esc(pick(lang, latestWork.data.summary, latestWork.data.summaryEn))}</p><div class="stack">${researchLinks(L, latestWork.data)}<a class="btn" href="${url(lang, 'research/')}">${esc(L.nav.research)}</a></div></div></section>` : ''}
<section class="section h-pink"><h2>${esc(L.latest)}</h2>${topWrite.length ? `<ul class="list">${postRows(topWrite)}</ul>` : `<p class="empty">${esc(L.noWriting)}</p>`}<p style="margin-top:1rem"><a href="${url(lang, 'writing/')}">${esc(L.allWriting)}</a></p></section>
</div>`,
    }));

    // Hakkımda
    write(`${lang}/about/index.html`, layout({
      lang, title: A.title, desc: A.lede, page: 'about/', hue: 'coral',
      body: band(A.title, A.lede) + wrap(`<div class="about-top"><div class="prose">${A.p.map((x) => `<p>${esc(x)}</p>`).join('')}</div><aside class="card focus h-violet" aria-labelledby="focus-t"><h2 id="focus-t">${esc(A.focus.title)}</h2><p>${esc(A.focus.text)}</p></aside></div>
<section class="section h-violet"><h2>${esc(A.interests)}</h2><div class="groups">${A.groups.map((g) => `<article class="card h-${g.hue}"><h3>${esc(g.title)}</h3><ul class="chips">${g.items.map((x) => `<li class="tag">${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div></section>
<section class="section h-green"><h2>${esc(A.edu)}</h2><ul class="list">${A.school.map((s) => `<li class="row"><span class="meta">${esc(s.period)}</span><div class="card h-green"><h3>${esc(s.name)}</h3></div></li>`).join('')}</ul></section>`),
    }));

    // Araştırma
    write(`${lang}/research/index.html`, layout({
      lang, title: L.nav.research, page: 'research/', hue: 'violet',
      body: band(L.nav.research, L.researchLede) + wrap(`<section class="section h-violet" id="research"><h2>${esc(L.myResearch)}</h2>` + (research.length ? `<ul class="rcards">${research.map((r, i) => { const hh = ['coral', 'blue', 'green', 'pink'][i % 4]; return `<li><article class="card rc h-${hh}"><div class="rc-top"><span class="chip">${r.data.emoji ? `<span aria-hidden="true">${esc(r.data.emoji)}</span> ` : ''}${esc(pick(lang, r.data.venue, r.data.venueEn) || String(r.data.year))}</span><time>${esc(r.data.date ? monthYear(r.data.date, lang) : String(r.data.year))}</time></div><h3>${titleLink(lang, r.data)}${ph(L, r.data)}</h3><p>${esc(pick(lang, r.data.summary, r.data.summaryEn))}</p>${researchLinks(L, r.data) ? `<div class="stack">${researchLinks(L, r.data)}</div>` : ''}${researchEmbeds(L, r.data)}</article></li>`; }).join('')}</ul>` : `<p class="empty">${esc(L.noItems)}</p>`) + `</section>` + (pubs.length ? `<section class="section h-coral" id="publications"><h2>${esc(L.myPubs)}</h2><ul class="rcards">${pubs.map((r) => `<li><article class="card rc h-pink"><div class="rc-top"><span class="chip">${r.data.emoji ? `<span aria-hidden="true">${esc(r.data.emoji)}</span> ` : ''}${esc(L.book)}</span><time>${esc(r.data.date ? monthYear(r.data.date, lang) : String(r.data.year))}</time></div><h3>${titleLink(lang, r.data)}</h3><p class="meta">${esc(pick(lang, r.data.venue, r.data.venueEn))}</p><p>${esc(pick(lang, r.data.summary, r.data.summaryEn))}</p><div class="stack">${r.data.pdf ? `<a class="btn" href="${esc(r.data.pdf)}" target="_blank" rel="noopener">${esc(L.pdf)}</a>` : ''}${r.data.link ? `<a class="btn" href="${esc(r.data.link)}" target="_blank" rel="noopener">${esc(L.source)}</a>` : ''}</div>${r.data.pdf ? `<details class="embed"><summary>${esc(L.viewPdf)}</summary><iframe src="${esc(r.data.pdf)}" title="PDF" loading="lazy"></iframe></details>` : ''}</article></li>`).join('')}</ul></section>` : '')),
    }));

    // Projeler
    write(`${lang}/projects/index.html`, layout({
      lang, title: L.nav.projects, page: 'projects/', hue: 'green',
      body: band(L.nav.projects, L.projectsLede) + wrap(projects.length ? ['individual', 'team'].map((g, gi) => { const items = projects.filter((p) => p.data.group === g); return items.length ? `<section class="section h-${gi ? 'coral' : 'blue'}" id="${g}"><h2>${esc(L.groups[g])}</h2><ul class="pgrid">${items.map((p, i) => `<li><article class="card pc h-${HUES[(i + gi * 3) % 7]}"><div class="pc-top"><span class="pc-emoji" aria-hidden="true">${esc(p.data.emoji ?? '✦')}</span><h3>${titleLink(lang, p.data)}${ph(L, p.data)}</h3></div><p>${esc(pick(lang, p.data.summary, p.data.summaryEn))}</p>${(p.data.stack ?? []).length ? `<div class="stack">${tagChips(p.data.stack)}</div>` : ''}${researchLinks(L, p.data) ? `<div class="stack">${researchLinks(L, p.data)}</div>` : ''}</article></li>`).join('')}</ul></section>` : ''; }).join('') : `<p class="empty">${esc(L.noItems)}</p>`),
    }));

    // Başarılar
    const typeHue = { olympiad: 'yellow', competition: 'coral', event: 'blue' };
    write(`${lang}/achievements/index.html`, layout({
      lang, title: L.nav.achievements, page: 'achievements/', hue: 'yellow',
      body: band(L.nav.achievements, L.achievementsLede) + wrap(['olympiad', 'competition', 'event'].map((k) => {
        const items = achievements.filter((a) => a.data.type === k);
        return `<section class="section h-${typeHue[k]}" id="${k}"><h2>${esc(L.types[k])}</h2>${items.length ? `<ul class="acards">${items.map((a, n) => `<li><article class="card rc h-${HUES[(n + (k === 'olympiad' ? 4 : k === 'competition' ? 1 : 0)) % 7]}"><div class="rc-top"><span class="ac-emoji" aria-hidden="true">${esc(a.data.emoji ?? '🏅')}</span>${a.data.year ? `<time>${a.data.year}</time>` : ''}</div><h3>${titleLink(lang, a.data)}</h3>${a.data.result || a.data.resultEn ? `<p class="result">${esc(pick(lang, a.data.result, a.data.resultEn))}</p>` : ''}</article></li>`).join('')}</ul>` : `<p class="empty">${esc(L.noItems)}</p>`}</section>`;
      }).join('')),
    }));

    // Yazılar
    const tags = [...new Set(mine.flatMap((p) => p.data.tags))].sort();
    write(`${lang}/writing/index.html`, layout({
      lang, title: L.nav.writing, page: 'writing/', hue: 'pink',
      body: band(L.nav.writing, L.writingLede) + wrap(`${tags.length ? `<div class="filters" role="group" aria-label="${esc(L.tag)}"><button class="chip" type="button" data-tag="" aria-pressed="true">${esc(L.allTags)}</button>${tags.map((g) => `<button class="chip" type="button" data-tag="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join('')}</div>` : ''}
${mine.length ? `<ul class="list" id="posts">${mine.map((p) => postRows([p]).replace('<li class="row">', `<li class="row" data-tags="${esc(p.data.tags.join('|'))}">`)).join('')}</ul>` : `<p class="empty">${esc(L.noWriting)}</p>`}
`),
    }));

    // Yazı sayfaları (yalnız kendi dilinin altında)
    for (const p of mine) {
      write(`${lang}/writing/${p.id}/index.html`, layout({
        lang, title: p.data.title, desc: p.data.summary, page: `writing/${p.id}/`, altPath: 'writing/', hue: 'pink',
        body: band(p.data.title, p.data.summary ?? '') + `<div class="wrap"><article class="post"><aside><div><time datetime="${p.data.date.toISOString()}">${fmtDate(p.data.date, lang)}</time></div><div class="meta">${readMin(p.body)} ${esc(L.readMin)}</div>${p.data.tags.length ? `<div class="tags">${tagChips(p.data.tags)}</div>` : ''}<div><a href="${url(lang, 'writing/')}">← ${esc(L.back)}</a></div></aside><div class="prose">${marked.parse(p.body)}</div></article></div>`,
      }));
    }

    // İletişim
    write(`${lang}/contact/index.html`, layout({
      lang, title: L.nav.contact, page: 'contact/', hue: 'cyan',
      body: band(L.nav.contact, lang === 'tr' ? 'Proje, işbirliği ya da sorular için e-posta en hızlı yol.' : 'For projects, collaboration or questions, email is the fastest way.') + wrap(`<div class="card contact-text h-yellow"><span class="ct-emoji" aria-hidden="true">👋</span><p>${esc(lang === 'tr' ? 'Merhaba! Birlikte çalışmak, fikir alışverişi yapmak, bir projeye ortak olmak ya da sadece sohbet etmek istersen bana aşağıdaki yerlerden ulaşabilirsin. Soru, öneri ve fikirlerin için kapım her zaman açık.' : 'Hello! If you would like to work together, exchange ideas, join a project or just have a chat, you can reach me through any of the places below. Questions, suggestions and ideas are always welcome.')}</p></div><ul class="list">${[['E-mail', 'cyan', `mailto:${SITE.email}`, SITE.email], ['GitHub', 'violet', SITE.github, 'github.com/kaanilker'], ['Instagram', 'pink', SITE.instagram, 'instagram.com/kaanilker.r'], ['LinkedIn', 'blue', SITE.linkedin, 'linkedin.com/in/kaanilker']].map(([n, h, href, txt]) => `<li class="row"><span class="meta">${n}</span><div class="card h-${h}"><a href="${href}"${n === 'E-mail' ? '' : ' rel="me noopener"'}>${txt}</a></div></li>`).join('')}</ul>`),
    }));
  }

  // kök yönlendirme + 404
  write('index.html', `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${SITE.name}</title><link rel="canonical" href="${SITE_URL}${BASE}/tr/"><meta http-equiv="refresh" content="0; url=${BASE}/tr/"><script>location.replace('${BASE}/'+((navigator.language||'tr').toLowerCase().indexOf('tr')===0?'tr':'en')+'/');</script></head><body><a href="/tr/">Türkçe</a> · <a href="/en/">English</a></body></html>`);
  write('404.html', layout({ lang: 'tr', title: '404', page: '404/', hue: 'coral', altPath: '', body: band(T.tr.notFound, T.tr.notFoundText) }));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

  const pages = (function count(d) { return fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : e.name.endsWith('.html') ? 1 : 0), 0); })(OUT);
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.renameSync(OUT, DIST);
  console.log(`[build] ${pages} sayfa, ${posts.length} yazı, ${projects.length} proje, ${Date.now() - t0} ms`);
}

// ---- çalıştır ----------------------------------------------------------------
const serve = process.argv.includes('--serve');
const run = () => { try { build(); } catch (e) { console.error('[build] HATA:', e.message); if (!serve) process.exit(1); } };
run();
if (serve) {
  const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
  http.createServer((req, res) => {
    try {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (BASE && (p === '/' || p === '')) { res.writeHead(302, { location: `${BASE}/tr/` }).end(); return; }
      if (BASE && (p === BASE || p.startsWith(BASE + '/'))) p = p.slice(BASE.length) || '/';
      let f = path.join(DIST, p);
      if (!f.startsWith(DIST)) { res.writeHead(403).end(); return; }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) {
        const nf = path.join(DIST, '404.html');
        res.writeHead(404, { 'content-type': MIME['.html'] }).end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Bulunamadı');
        return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(fs.readFileSync(f));
    } catch (e) {
      res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }).end('Yeniden derleniyor, sayfayı yenile.');
    }
  }).listen(4321, () => console.log(`http://localhost:4321${BASE}/tr/`));
  let timer;
  for (const d of ['content', 'site']) fs.watch(path.join(ROOT, d), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(run, 150); });
}
