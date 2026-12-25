import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const ignored = new Set(['.git', '.github', 'node_modules', 'supabase']);
const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
    if (ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);
const errors = [];
for (const file of htmlFiles) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  if (!/<title>\s*[^<]{5,}<\/title>/i.test(text)) errors.push(rel + ': missing descriptive title');
  if (!/<meta\s+name=["']description["']\s+content=["'][^"']{40,}/i.test(text)) errors.push(rel + ': missing/short meta description');
  if (!/<html\s+lang=["'](en|hi)["']/i.test(text)) errors.push(rel + ': missing supported html lang');
  const refs = [...text.matchAll(/(?:href|src)=["']([^"'#]+)["']/gi)].map(m => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(ref)) continue;
    const clean = decodeURIComponent(ref.split('?')[0]);
    // Root-relative paths resolve from the deployed site root, not the runner's filesystem root.
    const target = ref.startsWith('/') ? path.resolve(root, '.' + clean) : path.resolve(path.dirname(file), clean);
    // Cloudflare Pages serves extensionless routes from the matching .html source file.
    const candidates = [target, path.join(target, 'index.html'), target + '.html'];
    if (!candidates.some(candidate => candidate.startsWith(root + path.sep) && fs.existsSync(candidate))) {
      errors.push(rel + ': missing local asset/link ' + ref);
    }
  }
}
// Public pages must be indexable on the official Ahirwar Sangam domain.
const publicPages = [
  'index.html', 'hi/index.html', 'about.html', 'hi/about.html',
  'matrimony.html', 'hi/matrimony.html', 'directory.html', 'hi/directory.html',
  'events.html', 'hi/events.html', 'membership.html', 'hi/membership.html',
  'faq.html', 'hi/faq.html', 'contact.html', 'hi/contact.html',
  'blog/index.html', 'hi/blog/index.html', 'ai-integrations.html',
  'hi/ai-integrations.html', 'profiles/index.html', 'hi/profiles/index.html', 'privacy.html', 'hi/privacy.html',
  'terms.html', 'hi/terms.html', 'refund.html', 'hi/refund.html'
];
for (const rel of publicPages) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(source)) errors.push(rel + ': public page must not contain noindex');
}
for (const rel of ['auth.html', 'hi/auth.html', 'dashboard.html', 'hi/dashboard.html', 'admin.html', 'hi/admin.html', 'search.html', 'hi/search.html']) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(source)) errors.push(rel + ': private page must remain noindex');
}
const robots = fs.readFileSync(path.resolve(root, 'robots.txt'), 'utf8');
if (!robots.includes('Sitemap: https://ahirwarsangam.com/sitemap.xml')) errors.push('robots.txt: sitemap must use ahirwarsangam.com');


// Sitemap must contain only official-domain URLs and remain valid XML.
const sitemap = fs.readFileSync(path.resolve(root, 'sitemap.xml'), 'utf8');
if (sitemap.includes('ahirwarsamaj.com')) errors.push('sitemap.xml: legacy domain reference found');
if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) errors.push('sitemap.xml: invalid urlset wrapper');
const sitemapUrls = sitemap.split('<loc>').slice(1).map(part => part.split('</loc>')[0]).filter(Boolean);
if (sitemapUrls.length === 0) errors.push('sitemap.xml: no URLs found');
for (const url of sitemapUrls) {
  if (!url.startsWith('https://ahirwarsangam.com/')) errors.push('sitemap.xml: non-canonical URL ' + url);
}
if (new Set(sitemapUrls).size !== sitemapUrls.length) errors.push('sitemap.xml: duplicate URLs found');

const canonicalRouteSlugs = ["ahirwar-samaj","matrimony","about","directory","events","membership","faq","contact","ai-integrations"];
for (const slug of canonicalRouteSlugs) {
  const englishUrl = 'https://ahirwarsangam.com/' + slug;
  const hindiUrl = 'https://ahirwarsangam.com/hi/' + slug;
  const expectedAlternates = [
    '<link rel="alternate" hreflang="en" href="' + englishUrl + '">',
    '<link rel="alternate" hreflang="hi" href="' + hindiUrl + '">',
    '<link rel="alternate" hreflang="x-default" href="' + englishUrl + '">'
  ];
  const pages = [
    { file: slug + '.html', canonical: englishUrl },
    { file: 'hi/' + slug + '.html', canonical: hindiUrl }
  ];
  for (const page of pages) {
    const source = fs.readFileSync(path.resolve(root, page.file), 'utf8');
    if (!source.includes('<link rel="canonical" href="' + page.canonical + '">')) {
      errors.push(page.file + ': canonical must use the final extensionless URL');
    }
    for (const alternate of expectedAlternates) {
      if (!source.includes(alternate)) errors.push(page.file + ': missing reciprocal hreflang ' + alternate);
    }
  }
  for (const legacyUrl of [englishUrl + '.html', hindiUrl + '.html']) {
    if (sitemapUrls.includes(legacyUrl)) errors.push('sitemap.xml: redirected .html URL listed: ' + legacyUrl);
  }
  if (!sitemapUrls.includes(englishUrl) || !sitemapUrls.includes(hindiUrl)) {
    errors.push('sitemap.xml: canonical language URL missing for ' + slug);
  }
}


// Homepage copy must reflect the limited public directories that are already live.
const homeEnglish = fs.readFileSync(path.resolve(root, 'index.html'), 'utf8');
const homeHindi = fs.readFileSync(path.resolve(root, 'hi/index.html'), 'utf8');
if (homeEnglish.includes('Real member profiles will only appear after the platform launches.')) {
  errors.push('index.html: stale launch-status text contradicts live public profile directories');
}
if (homeEnglish.includes('No member data is displayed on this preview.')) {
  errors.push('index.html: stale preview disclaimer contradicts live public profile directories');
}
if (!homeEnglish.includes('eight limited listings based on 2023 source biodata') ||
    !homeEnglish.includes('href="profiles/"') ||
    !homeEnglish.includes('href="hi/profiles/"')) {
  errors.push('index.html: English homepage must explain and link to the eight limited public profile listings');
}
if (!homeHindi.includes('फोटो सहित आठ सीमित सार्वजनिक विवाह परिचय उपलब्ध हैं') ||
    !homeHindi.includes('2023 के स्रोत बायोडाटा') ||
    !homeHindi.includes('href="profiles/"')) {
  errors.push('hi/index.html: Hindi homepage must explain and link to the limited 2023 public profile listings');
}


if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated ' + htmlFiles.length + ' HTML pages: titles, descriptions, language tags and local links.');
