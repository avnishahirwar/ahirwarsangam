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
    if (/^(https?:|mailto:|tel:|data:|javascript:|upi:|\/\/)/i.test(ref)) continue;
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
if (!fs.existsSync(path.resolve(root, '404.html'))) errors.push('404.html: missing Cloudflare Pages not-found document');

// Public pages must be indexable on the official Ahirwar Sangam domain.
const publicPages = [
  'index.html', 'hi/index.html', 'about.html', 'hi/about.html', 'editorial-standards.html', 'hi/editorial-standards.html',
  'matrimony.html', 'hi/matrimony.html', 'directory.html', 'hi/directory.html',
  'events.html', 'hi/events.html', 'membership.html', 'hi/membership.html',
  'faq.html', 'hi/faq.html', 'contact.html', 'hi/contact.html',
  'blog/index.html', 'hi/blog/index.html',
  'blog/ahirwar-matrimonial-biodata-guide.html', 'hi/blog/ahirwar-matrimonial-biodata-guide.html',
  'blog/online-matrimony-safety-guide.html', 'hi/blog/online-matrimony-safety-guide.html',
  'blog/questions-before-a-match.html', 'hi/blog/questions-before-a-match.html', 'ai-integrations.html',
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
const privateNoindexRoutes = [
  'auth.html', 'dashboard.html', 'admin.html', 'search.html',
  'hi/auth.html', 'hi/dashboard.html', 'hi/admin.html', 'hi/search.html'
];
const robotsLines = robots.split('\n').map(line => line.trim());
for (const route of privateNoindexRoutes) {
  if (!robotsLines.includes('Allow: /' + route)) {
    errors.push('robots.txt: allow crawling so Google can read noindex for /' + route);
  }
}


// Sitemap must contain only official-domain URLs and remain valid XML.
const sitemap = fs.readFileSync(path.resolve(root, 'sitemap.xml'), 'utf8');
if (sitemap.includes('ahirwarsamaj.com')) errors.push('sitemap.xml: legacy domain reference found');
if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) errors.push('sitemap.xml: invalid urlset wrapper');
const sitemapUrls = sitemap.split('<loc>').slice(1).map(part => part.split('</loc>')[0]).filter(Boolean);

// Keep every published bilingual editorial guide discoverable from both the sitemap and llms.txt.
const llms = fs.readFileSync(path.resolve(root, 'llms.txt'), 'utf8');
const editorialGuideUrls = [
  'https://ahirwarsangam.com/blog/ahirwar-matrimonial-biodata-guide',
  'https://ahirwarsangam.com/hi/blog/ahirwar-matrimonial-biodata-guide',
  'https://ahirwarsangam.com/blog/online-matrimony-safety-guide',
  'https://ahirwarsangam.com/hi/blog/online-matrimony-safety-guide',
  'https://ahirwarsangam.com/blog/questions-before-a-match',
  'https://ahirwarsangam.com/hi/blog/questions-before-a-match',
  'https://ahirwarsangam.com/editorial-standards',
  'https://ahirwarsangam.com/hi/editorial-standards'
];
for (const url of editorialGuideUrls) {
  if (!sitemapUrls.includes(url)) errors.push('sitemap.xml: editorial guide missing ' + url);
  if (!llms.includes('(' + url + ')')) errors.push('llms.txt: editorial guide missing ' + url);
}
if (sitemapUrls.length === 0) errors.push('sitemap.xml: no URLs found');
for (const url of sitemapUrls) {
  if (!url.startsWith('https://ahirwarsangam.com/')) errors.push('sitemap.xml: non-canonical URL ' + url);
}
for (const route of privateNoindexRoutes) {
  if (sitemapUrls.includes('https://ahirwarsangam.com/' + route)) {
    errors.push('sitemap.xml: private noindex route must not be submitted: /' + route);
  }
}
if (new Set(sitemapUrls).size !== sitemapUrls.length) errors.push('sitemap.xml: duplicate URLs found');

const canonicalRouteSlugs = ["ahirwar-samaj","matrimony","about","directory","events","membership","faq","contact","ai-integrations","editorial-standards"];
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


// Keep the preview notice consistent with the public directory and gated account features.
const homeEnglishPreviewNotice = fs.readFileSync(path.resolve(root, 'index.html'), 'utf8');
if (homeEnglishPreviewNotice.includes('database profiles and payment processing are not connected yet')) {
  errors.push('index.html: preview notice incorrectly implies that public database-backed listings are unavailable');
}
if (!homeEnglishPreviewNotice.includes('limited public directory can be browsed separately') ||
    !homeEnglishPreviewNotice.includes('Payment checkout is disabled')) {
  errors.push('index.html: preview notice must distinguish public browsing from account registration and payments');
}

 
// Keep named editorial responsibility and review dates visible on every bilingual guide.
const editorialGuideFiles = [
  'blog/ahirwar-matrimonial-biodata-guide.html',
  'hi/blog/ahirwar-matrimonial-biodata-guide.html',
  'blog/online-matrimony-safety-guide.html',
  'hi/blog/online-matrimony-safety-guide.html',
  'blog/questions-before-a-match.html',
  'hi/blog/questions-before-a-match.html'
];
for (const rel of editorialGuideFiles) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!source.includes('editorial-standards')) errors.push(rel + ': missing editorial standards link');
  if (!source.includes('Avnish Ahirwar') && !source.includes('अवनीश अहिरवार')) errors.push(rel + ': missing named editorial responsibility');
  if (!source.includes('Last reviewed:</strong> 1 January 2027') && !source.includes('अंतिम समीक्षा:</strong> 1 जनवरी 2027')) {
    errors.push(rel + ': missing current substantive review date');
  }
}

for (const rel of editorialGuideFiles) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!source.includes('Commercial disclosure:</strong> This guide contains no affiliate links or paid sponsored placements') &&
      !source.includes('व्यावसायिक खुलासा:</strong> इस मार्गदर्शिका में कोई affiliate link या भुगतान-आधारित sponsored placement नहीं है')) {
    errors.push(rel + ': missing current affiliate and sponsorship disclosure');
  }
}

for (const rel of ['index.html', 'hi/index.html']) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!source.includes('id="quick-faq"')) errors.push(rel + ': missing visible homepage FAQ');
  if (!source.includes('FAQPage')) errors.push(rel + ': missing FAQ structured data');
}
if (!fs.existsSync(path.resolve(root, 'ahirwar-sangam-mark.svg'))) errors.push('ahirwar-sangam-mark.svg: missing organisation logo asset');

for (const rel of editorialGuideFiles) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!source.includes('id="guide-faq"')) errors.push(rel + ': missing visible reader FAQ');
  if (!source.includes('"@type":"FAQPage"')) errors.push(rel + ': missing FAQ structured data');
  if (!source.includes('property="og:image"')) errors.push(rel + ': missing Open Graph image');
  if (!source.includes('name="twitter:card" content="summary_large_image"')) errors.push(rel + ': missing large social card');
}
for (const rel of ['editorial-standards.html', 'hi/editorial-standards.html']) {
  const source = fs.readFileSync(path.resolve(root, rel), 'utf8');
  if (!source.includes('"@type":"Article"')) errors.push(rel + ': missing Article structured data');
  if (!source.includes('"@type":"FAQPage"')) errors.push(rel + ': missing FAQ structured data');
  if (!source.includes('property="og:image"')) errors.push(rel + ': missing Open Graph image');
  if (!source.includes('name="twitter:card" content="summary_large_image"')) errors.push(rel + ': missing large social card');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated ' + htmlFiles.length + ' HTML pages: titles, descriptions, language tags and local links.');
